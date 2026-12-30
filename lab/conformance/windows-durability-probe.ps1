# Disposable Windows-native primitive observations only. Not a CLI writer.
# No parameters, elevation, privilege changes, volume handles, or user paths.
$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'This laboratory probe requires native Windows.'
}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class UdDurabilityProbe {
    [DllImport("kernel32.dll", EntryPoint="CreateFileW", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
    public static extern SafeFileHandle CreateFile(string name, uint access, uint share, IntPtr security, uint disposition, uint flags, IntPtr template);
    [DllImport("kernel32.dll", SetLastError=true, ExactSpelling=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool FlushFileBuffers(SafeFileHandle handle);
    [DllImport("kernel32.dll", EntryPoint="MoveFileExW", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool MoveFileEx(string source, string destination, uint flags);
}
'@
# All handles refer only to files/directories created below this unique root.
$root = Join-Path ([IO.Path]::GetTempPath()) ('ud-durability-' + [Guid]::NewGuid().ToString('N'))
$null = [IO.Directory]::CreateDirectory($root)
$results = [System.Collections.Generic.List[object]]::new()
$read = [uint32]2147483648  # GENERIC_READ
$write = [uint32]1073741824 # GENERIC_WRITE
$rw = [uint32]3221225472
$dirFlags = [uint32]35651584 # BACKUP_SEMANTICS | OPEN_REPARSE_POINT
$dirThrough = [uint32]2183135232 # dirFlags | WRITE_THROUGH
function Observe-Flush([string]$Name, [string]$Target, [uint32]$Access, [uint32]$Flags) {
    # FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE; OPEN_EXISTING.
    $handle = [UdDurabilityProbe]::CreateFile($Target, $Access, 7, [IntPtr]::Zero, 3, $Flags, [IntPtr]::Zero)
    $openError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    try {
        if ($handle.IsInvalid) {
            $results.Add([ordered]@{name=$Name; phase='open'; succeeded=$false; win32=$openError})
        } else {
            $ok = [UdDurabilityProbe]::FlushFileBuffers($handle)
            $flushError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
            if ($ok) { $flushError = 0 }
            $results.Add([ordered]@{name=$Name; phase='flush'; succeeded=$ok; win32=$flushError})
        }
    } finally { $handle.Dispose() }
}
function Write-Fixture([string]$Target,[string]$Bytes) {
    $stream = [IO.FileStream]::new($Target,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try {
        $data = [Text.Encoding]::UTF8.GetBytes($Bytes)
        $stream.Write($data,0,$data.Length)
        $stream.Flush($true)
    } finally { $stream.Dispose() }
}
function Observe-Move([string]$Name,[uint32]$Flags,[bool]$Held,[bool]$MustRefuse) {
    $case = Join-Path $root $Name
    $null = [IO.Directory]::CreateDirectory($case)
    $old = Join-Path $case 'manifest.json'
    $stage = Join-Path $case 'next.json'
    Write-Fixture $old 'old'; Write-Fixture $stage 'new'
    $stream = $null
    try {
        if ($Held) {
            # Open without delete-sharing, a deterministic cooperative conflict.
            $stream = [IO.FileStream]::new($old,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::Read)
        }
        $ok = [UdDurabilityProbe]::MoveFileEx($stage,$old,$Flags)
        $moveError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
        if ($ok) { $moveError = 0 }
    } finally { if ($null -ne $stream) { $stream.Dispose() } }
    $oldBytes = [IO.File]::ReadAllText($old)
    $stageExists = [IO.File]::Exists($stage)
    $stagePreserved = $stageExists -and ([IO.File]::ReadAllText($stage) -eq 'new')
    $consistent = if ($ok) { ($oldBytes -eq 'new') -and (-not $stageExists) } else { ($oldBytes -eq 'old') -and $stagePreserved }
    $results.Add([ordered]@{name=$Name; phase='move'; succeeded=$ok; win32=$moveError; consistent=$consistent; stagePreserved=$stagePreserved})
    if (-not $consistent -or ($MustRefuse -and $ok)) { throw 'Move safety invariant failed.' }
}
try {
    $probeDir = Join-Path $root 'directory'
    $null = [IO.Directory]::CreateDirectory($probeDir)
    $file = Join-Path $probeDir 'control.txt'
    Write-Fixture $file 'fixture'
    Observe-Flush 'regular-file-write-control' $file $write 0
    if (-not $results[0].succeeded) { throw 'Regular file flush control failed; directory results would not be interpretable.' }
    Observe-Flush 'directory-read' $probeDir $read $dirFlags
    Observe-Flush 'directory-write' $probeDir $write $dirFlags
    Observe-Flush 'directory-read-write' $probeDir $rw $dirFlags
    Observe-Flush 'directory-write-through-write' $probeDir $write $dirThrough
    Observe-Flush 'directory-write-through-read-write' $probeDir $rw $dirThrough

    # MOVEFILE_WRITE_THROUGH = 8, REPLACE_EXISTING = 1; never COPY_ALLOWED.
    Observe-Move 'move-no-replace-existing' 8 $false $true
    Observe-Move 'move-replace-existing' 9 $false $false
    Observe-Move 'move-replace-held-open' 9 $true $true

    $drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($root))
    # Only publish platform/format, not disk names, paths, account or raw output.
    [ordered]@{
        platform='win32'; powershell=$PSVersionTable.PSVersion.ToString()
        filesystem=$drive.DriveFormat; driveType=$drive.DriveType.ToString()
        observations=$results; count=$results.Count
        status='observations-only'; writerEnabled=$false
    } | ConvertTo-Json -Depth 5
} finally {
    # The only recursive cleanup is the freshly allocated synthetic root.
    [IO.Directory]::Delete($root,$true)
}
