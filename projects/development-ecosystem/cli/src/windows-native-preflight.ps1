# Experimental read-only bridge; default self-minted fixture, separate explicit pilot scope.
# No profiles, elevation, ACL changes, volume handles, mutation APIs or policy bypass.
param([ValidateSet('Fixture','Pilot')][string]$Scope='Fixture')
$ErrorActionPreference='Stop'
function Refuse([string]$Code) { throw $Code }
try {
    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) { Refuse 'PLATFORM_UNVERIFIED' }
    $buffer=New-Object char[] 65537
    $length=[Console]::In.ReadBlock($buffer,0,$buffer.Length)
    if ($length -gt 65536) { Refuse 'REQUEST_INVALID' }
    $raw=[string]::new($buffer,0,$length)
    $req=$raw | ConvertFrom-Json
    if ($req.version -ne 1 -or $req.nonce -cnotmatch '^[0-9a-f]{32}$' -or $req.root -isnot [string] -or
        $req.entries.Count -lt 1 -or $req.entries.Count -gt 64) { Refuse 'REQUEST_INVALID' }
    $root=$req.root
    $temp=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
    if ($root -cnotmatch '^[A-Za-z]:\\' -or $root.Contains('/') -or $root.Length -gt 1024 -or
        -not [string]::Equals([IO.Path]::GetFullPath($root),$root,[StringComparison]::Ordinal)) { Refuse 'REQUEST_INVALID' }
    if ($Scope -ceq 'Fixture') {
        if ([IO.Path]::GetFileName($root) -cnotmatch '^ud-win-candidate-[A-Za-z0-9]{6}$' -or
            -not [string]::Equals([IO.Path]::GetDirectoryName($root),$temp,[StringComparison]::OrdinalIgnoreCase)) { Refuse 'PATH_OUTSIDE_FIXTURE' }
    } elseif ([IO.Path]::GetFileName($root) -cnotmatch '^ud-win-pilot-[a-z0-9][a-z0-9-]{0,47}$') { Refuse 'PILOT_ROOT_REQUIRED' }
    $drive=[IO.Path]::GetPathRoot($root)
    Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class UdPreflight {
    [DllImport("kernel32.dll", EntryPoint="CreateFileW", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
    public static extern SafeFileHandle CreateFile(string name, uint access, uint share, IntPtr security, uint disposition, uint flags, IntPtr template);
    [DllImport("kernel32.dll", SetLastError=true, ExactSpelling=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool GetFileInformationByHandleEx(SafeFileHandle handle, int infoClass, [Out] byte[] info, uint size);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool GetVolumeInformationByHandleW(SafeFileHandle handle, StringBuilder volumeName, uint volumeNameSize, out uint serial, out uint maxComponent, out uint flags, StringBuilder filesystem, uint filesystemSize);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool GetVolumePathNameW(string path, StringBuilder mount, uint size);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, ExactSpelling=true)]
    public static extern uint GetDriveTypeW(string root);
}
'@
    $mount=[Text.StringBuilder]::new(32768)
    if ([UdPreflight]::GetDriveTypeW($drive) -ne 3 -or
        -not [UdPreflight]::GetVolumePathNameW($drive,$mount,[uint32]$mount.Capacity) -or
        -not [string]::Equals($drive,$mount.ToString(),[StringComparison]::OrdinalIgnoreCase) -or
        [UdPreflight]::GetDriveTypeW($mount.ToString()) -ne 3) { Refuse 'VOLUME_UNVERIFIED' }
    $seen=[Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    $rows=[Collections.Generic.List[object]]::new()
    $volume=$null
    foreach ($entry in $req.entries) {
        $p=$entry.path; $kind=$entry.kind
        if ($p -isnot [string] -or $p.Length -gt 1024 -or $p -cnotmatch '^[A-Za-z]:\\' -or $p.Contains('/') -or
            -not [string]::Equals([IO.Path]::GetFullPath($p),$p,[StringComparison]::Ordinal) -or
            ($kind -cne 'directory' -and $kind -cne 'file') -or $seen.ContainsKey($p)) { Refuse 'REQUEST_INVALID' }
        $below=$p.StartsWith($root+'\',[StringComparison]::Ordinal)
        $ancestor=$root.StartsWith($p.TrimEnd('\')+'\',[StringComparison]::Ordinal)
        if (-not ($below -or $p -ceq $root -or $ancestor)) { Refuse 'PATH_OUTSIDE_FIXTURE' }
        if ($kind -ceq 'file' -and -not $below) { Refuse 'PATH_OUTSIDE_FIXTURE' }
        # Reject normalization and alternate stream/reserved spellings before any handle access.
        foreach ($segment in $p.Substring(3).Split('\')) {
            if ($segment -match '[<>:"|?*\x00-\x1f]|[. ]$' -or
                $segment -match '^(con|prn|aux|nul|conin\$|conout\$|com[0-9\u00b9\u00b2\u00b3]|lpt[0-9\u00b9\u00b2\u00b3])(?:\.|$)') { Refuse 'REQUEST_INVALID' }
        }
        if ($p -cne $drive) {
            $parent=[IO.Path]::GetDirectoryName($p)
            if (-not $seen.ContainsKey($parent) -or $seen[$parent] -cne 'directory') { Refuse 'ANCESTOR_UNVERIFIED' }
        } elseif ($kind -cne 'directory' -or $rows.Count -ne 0) { Refuse 'REQUEST_INVALID' }
        # Attribute access only; deny reparse points rather than following leaf.
        $h=[UdPreflight]::CreateFile($p,128,7,[IntPtr]::Zero,3,35651584,[IntPtr]::Zero)
        try {
            if ($h.IsInvalid) { Refuse 'NATIVE_OPEN_REFUSED' }
            $tag=New-Object byte[] 8
            if (-not [UdPreflight]::GetFileInformationByHandleEx($h,9,$tag,8)) { Refuse 'REPARSE_UNVERIFIED' }
            $attrs=[BitConverter]::ToUInt32($tag,0)
            if (($attrs -band 1024) -ne 0 -or [BitConverter]::ToUInt32($tag,4) -ne 0) { Refuse 'REPARSE_UNVERIFIED' }
            $isDir=($attrs -band 16) -ne 0
            if ($isDir -ne ($kind -ceq 'directory')) { Refuse 'OBJECT_TYPE_UNVERIFIED' }
            $format=[Text.StringBuilder]::new(256)
            [uint32]$vs=0;[uint32]$max=0;[uint32]$flags=0
            if (-not [UdPreflight]::GetVolumeInformationByHandleW($h,$null,0,[ref]$vs,[ref]$max,[ref]$flags,$format,256) -or $format.ToString() -cne 'NTFS') { Refuse 'VOLUME_UNVERIFIED' }
            if ($isDir) {
                $case=New-Object byte[] 4
                if (-not [UdPreflight]::GetFileInformationByHandleEx($h,23,$case,4) -or [BitConverter]::ToUInt32($case,0) -ne 0) { Refuse 'CASE_MODE_UNVERIFIED' }
            }
            $id=New-Object byte[] 24
            if (-not [UdPreflight]::GetFileInformationByHandleEx($h,18,$id,24) -or [BitConverter]::ToUInt64($id,16) -ne 0 -or [BitConverter]::ToUInt64($id,8) -eq 0) { Refuse 'EXACT_ID_UNVERIFIED' }
            $serial=[BitConverter]::ToUInt64($id,0).ToString()
            if ($null -eq $volume) { $volume=$serial } elseif ($serial -cne $volume) { Refuse 'VOLUME_UNVERIFIED' }
            $rows.Add([ordered]@{index=$rows.Count; kind=$kind; ino=[BitConverter]::ToUInt64($id,8).ToString(); volume=$serial})
            $seen.Add($p,$kind)
        } finally { $h.Dispose() }
    }
    if (-not $seen.ContainsKey($root) -or $seen[$root] -cne 'directory') { Refuse 'PATH_OUTSIDE_FIXTURE' }
    [Console]::WriteLine(([ordered]@{version=1;nonce=$req.nonce;ok=$true;rows=$rows} | ConvertTo-Json -Depth 5 -Compress))
} catch {
    # Never emit paths, identifiers, native exception stacks or arbitrary text.
    $allowed=@('PLATFORM_UNVERIFIED','REQUEST_INVALID','PATH_OUTSIDE_FIXTURE','ANCESTOR_UNVERIFIED','VOLUME_UNVERIFIED','NATIVE_OPEN_REFUSED','REPARSE_UNVERIFIED','OBJECT_TYPE_UNVERIFIED','CASE_MODE_UNVERIFIED','EXACT_ID_UNVERIFIED','PILOT_ROOT_REQUIRED')
    $code=$_.Exception.Message
    if ($allowed -cnotcontains $code) { $code='BRIDGE_FAILED' }
    [Console]::WriteLine(([ordered]@{version=1;ok=$false;code=$code} | ConvertTo-Json -Compress))
    exit 1
}
