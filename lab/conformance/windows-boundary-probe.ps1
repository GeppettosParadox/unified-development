# Independent native Windows boundary evidence. No public writer, external
# paths, elevation, ACL edits, case-setting changes, mounts, or volume handles.
$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) { throw 'Native Windows required.' }
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class UdBoundaryProbe {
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
$root = Join-Path ([IO.Path]::GetTempPath()) ('ud-boundary-' + [Guid]::NewGuid().ToString('N'))
$null = [IO.Directory]::CreateDirectory($root)
$ordinary = Join-Path $root 'ordinary'
$file = Join-Path $ordinary 'case-check.txt'
$junction = Join-Path $root 'junction'
function Native-Info([string]$Path, [bool]$Directory) {
    # FILE_READ_ATTRIBUTES, all share modes, OPEN_EXISTING,
    # FILE_FLAG_BACKUP_SEMANTICS | FILE_FLAG_OPEN_REPARSE_POINT.
    $h = [UdBoundaryProbe]::CreateFile($Path,128,7,[IntPtr]::Zero,3,35651584,[IntPtr]::Zero)
    $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    try {
        if ($h.IsInvalid) { throw ('Native attribute handle open failed: '+$err) }
        $tagInfo = New-Object byte[] 8
        $ok = [UdBoundaryProbe]::GetFileInformationByHandleEx($h,9,$tagInfo,8)
        $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
        if (-not $ok) { throw ('Native FileAttributeTagInfo failed: '+$err) }
        $attributes = [BitConverter]::ToUInt32($tagInfo,0)
        $tag = [BitConverter]::ToUInt32($tagInfo,4)
        $caseFlags = $null; $caseError = $null
        if ($Directory -and ($attributes -band 1024) -eq 0) {
            $caseInfo = New-Object byte[] 4
            $ok = [UdBoundaryProbe]::GetFileInformationByHandleEx($h,23,$caseInfo,4)
            $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
            if ($ok) { $caseFlags = [BitConverter]::ToUInt32($caseInfo,0); $caseError = 0 } else { $caseError = $err }
        }
        $identityInfo = New-Object byte[] 24
        $idOk = [UdBoundaryProbe]::GetFileInformationByHandleEx($h,18,$identityInfo,24)
        $idError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
        $idLow=$null; $idHighZero=$null; $volumeSerial=$null
        if ($idOk) {
            $idError = 0
            $volumeSerial = [BitConverter]::ToUInt64($identityInfo,0).ToString()
            $idLow = [BitConverter]::ToUInt64($identityInfo,8).ToString()
            $idHighZero = [BitConverter]::ToUInt64($identityInfo,16) -eq 0
        }
        # Volume properties by this ordinary file/directory handle, not a volume handle.
        $format = [Text.StringBuilder]::new(256)
        [uint32]$serial=0; [uint32]$max=0; [uint32]$flags=0
        $volumeOk = [UdBoundaryProbe]::GetVolumeInformationByHandleW($h,$null,0,[ref]$serial,[ref]$max,[ref]$flags,$format,256)
        $volumeError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
        if ($volumeOk) { $volumeError = 0 }
        return [ordered]@{reparse=($attributes -band 1024) -ne 0; directory=($attributes -band 16) -ne 0; tag=('0x{0:X8}' -f $tag);
            caseFlags=$caseFlags; caseError=$caseError; idError=$idError; idLow=$idLow; idHighZero=$idHighZero; volumeSerial=$volumeSerial;
            filesystem=$format.ToString(); volumeError=$volumeError; persistentAclCapability=($flags -band 8) -ne 0}
    } finally { $h.Dispose() }
}
try {
    $null = [IO.Directory]::CreateDirectory($ordinary)
    [IO.File]::WriteAllText($file,'fixture')
    $null = New-Item -ItemType Junction -Path $junction -Target $ordinary
    $native = [ordered]@{root=(Native-Info $root $true); ordinary=(Native-Info $ordinary $true); file=(Native-Info $file $false); junction=(Native-Info $junction $true)}
    if ($native.root.reparse -or $native.ordinary.reparse -or $native.file.reparse -or -not $native.junction.reparse -or $native.junction.tag -ne '0xA0000003') { throw 'Native control/junction attribute invariant failed.' }
    $mount = [Text.StringBuilder]::new(32768)
    $mountOk = [UdBoundaryProbe]::GetVolumePathNameW($root,$mount,[uint32]$mount.Capacity)
    $mountError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    $driveType = $null
    if ($mountOk) { $driveType = [UdBoundaryProbe]::GetDriveTypeW($mount.ToString()); $mountError = 0 }
    $raw = & node (Join-Path $PSScriptRoot 'windows-boundary-node-probe.cjs') $root
    if ($LASTEXITCODE -ne 0) { throw 'Node boundary control failed.' }
    $node = $raw | ConvertFrom-Json
    if (-not $node.root.directory -or -not $node.ordinary.directory -or -not $node.file.file -or -not $node.junction.symbolic -or -not $node.junctionFollowMatchesTarget) { throw 'Node control/junction invariant failed.' }
    $nativeSameVolume = $native.root.idError -eq 0 -and $native.ordinary.idError -eq 0 -and $native.file.idError -eq 0 -and $native.junction.idError -eq 0 -and
        $native.ordinary.volumeSerial -eq $native.root.volumeSerial -and $native.file.volumeSerial -eq $native.root.volumeSerial -and $native.junction.volumeSerial -eq $native.root.volumeSerial
    $idMatch = [ordered]@{}
    foreach ($key in @('root','ordinary','file','junction')) {
        $nodeKey = switch($key) { 'root' {'root'}; 'file' {'ordinary/case-check.txt'}; default {$key} }
        $nodeIdentity = $node.identities.PSObject.Properties[$nodeKey].Value
        $n = $native[$key]
        $idMatch[$key] = if ($n.idError -eq 0) { $n.idHighZero -and $nodeIdentity.ino -eq $n.idLow } else {$null}
        # Only compare internally; do not reveal serials or file IDs.
        $n.Remove('idLow'); $n.Remove('volumeSerial')
    }
    $node.PSObject.Properties.Remove('identities')
    $report = [ordered]@{platform='win32'; powershell=$PSVersionTable.PSVersion.ToString(); mountError=$mountError; driveType=$driveType;
        native=$native; node=$node; nativeSameVolume=[bool]$nativeSameVolume; exactIdMatchesNative=$idMatch;
        status='observations-only'; writerEnabled=$false}
    $decision = ($report | ConvertTo-Json -Depth 7) | & node (Join-Path $PSScriptRoot 'windows-boundary-evidence.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'Laboratory evidence classification failed.' }
    $report['gate'] = $decision | ConvertFrom-Json
    $report | ConvertTo-Json -Depth 8
} finally {
    # Explicitly remove only the link, then recursively remove the minted root.
    if ([IO.Directory]::Exists($junction)) { [IO.Directory]::Delete($junction) }
    [IO.Directory]::Delete($root,$true)
}
