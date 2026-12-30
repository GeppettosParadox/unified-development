// Explicit read-only inventory and fixture scope experiment. Excluded from
// *.test.mjs. Other volumes are queried only for root metadata, never listed,
// mounted, formatted or written to. No network access or elevation.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {parse,win32} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {withWindowsWriterFixture} from '../src/workspace.ts';
import {nativePreflight} from '../src/windows-native-preflight.ts';

if(process.platform!=='win32')throw Error('Native Windows required.');
if(process.argv[2]!=='--observe-existing-volumes')throw Error('Explicit opt-in to read-only volume observations required.');
const exe=win32.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
const bridge=fileURLToPath(new URL('../src/windows-native-preflight.ps1',import.meta.url));
const exec=(args,input)=>spawnSync(exe,args,{input,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:65536,shell:false});
const inventoryScript=`
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class UdVolumeRootObservation {
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true, ExactSpelling=true)]
 [return: MarshalAs(UnmanagedType.Bool)]
 public static extern bool GetVolumeNameForVolumeMountPointW(string mount, StringBuilder volume, uint size);
}
'@
$rows=@(foreach ($d in [IO.DriveInfo]::GetDrives()) {
  $kind=$d.DriveType.ToString()
  # Do not query readiness or format of non-fixed (including network) drives.
  if ($kind -ne 'Fixed') { [ordered]@{kind=$kind;ready=$false;format=$null;root=$null;guid=$null}; continue }
  try {
    $ready=$d.IsReady
    if (-not $ready) { [ordered]@{kind=$kind;ready=$false;format=$null;root=$null;guid=$null}; continue }
    $name=[Text.StringBuilder]::new(1024)
    $ok=[UdVolumeRootObservation]::GetVolumeNameForVolumeMountPointW($d.Name,$name,[uint32]$name.Capacity)
    [ordered]@{kind=$kind;ready=$true;format=$d.DriveFormat;root=$d.Name;guid=if($ok){$name.ToString()}else{$null}}
  } catch { [ordered]@{kind=$kind;ready=$false;format=$null;root=$null;guid=$null} }
})
[Console]::WriteLine((ConvertTo-Json -InputObject $rows -Depth 3 -Compress))
`;
function inventory(){
 const encoded=Buffer.from(inventoryScript,'utf16le').toString('base64');
 const r=exec(['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded]);
 assert.equal(r.status,0,'Volume inventory failed');assert.equal(r.stderr.trim().length,0,'Unexpected inventory diagnostic');
 let v;try{v=JSON.parse(r.stdout);}catch{throw Error('Inventory protocol invalid');}
 assert.ok(Array.isArray(v)&&v.length>0&&v.length<=64,'Inventory shape invalid');
 return v;
}
function direct(root,entries){
 const r=exec(['-NoLogo','-NoProfile','-NonInteractive','-File',bridge],JSON.stringify({version:1,nonce:'b'.repeat(32),root,entries}).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
 let v;try{v=JSON.parse(r.stdout);}catch{throw Error('Native bridge protocol invalid');}
 assert.equal(r.stderr.trim().length,0,'Unexpected native diagnostic');
 return {status:r.status,ok:v.ok,code:v.code};
}
const fails=code=>e=>e.code===code&&e.phase==='native-preflight';
function withFixture(fn){
 let root;
 try{return withWindowsWriterFixture(f=>{root=f.root;return fn(f);},{nativePreflight:'batched'});}
 finally{if(root!==undefined)assert.equal(existsSync(root),false,'Disposable fixture cleanup failed');}
}
const rows=inventory();
// Report only category counts; never root names, GUIDs, labels, or capacity.
const formatCounts={ntfs:0,other:0,unknown:0,nonFixedNotQueried:0};
for(const row of rows){
 if(row.kind!=='Fixed')formatCounts.nonFixedNotQueried++;
 else if(!row.ready||typeof row.format!=='string')formatCounts.unknown++;
 else if(row.format==='NTFS')formatCounts.ntfs++;
 else formatCounts.other++;
}
console.log('OBS inventory '+JSON.stringify(formatCounts));

test('same-volume fixture metadata admits; synthetic namespace and UNC inputs refuse without network access',()=>withFixture(f=>{
 const control=nativePreflight(f.root,[{path:f.root,kind:'directory'}]);assert.ok(control.checks>0);
 const root={path:parse(f.root).root,kind:'directory'};
 for(const unsafe of ['\\\\unreachable.invalid\\share','\\\\?\\C:\\','\\\\.\\example']){
  assert.throws(()=>nativePreflight(f.root,[{path:unsafe,kind:'directory'}]),fails('REQUEST_INVALID'));
  assert.deepEqual(direct(f.root,[root,{path:unsafe,kind:'directory'}]),{status:1,ok:false,code:'REQUEST_INVALID'});
 }
 console.log('OBS same-volume-native-pass; namespace-and-UNC-lexical-refusal');
}));

test('existing distinct fixed volumes refused by both fixture lexical boundaries',t=>withFixture(f=>{
 const drive=parse(f.root).root;
 const base=rows.find(x=>x.kind==='Fixed'&&x.ready===true&&typeof x.root==='string'&&x.root.toLowerCase()===drive.toLowerCase());
 // A native GUID corroborates distinct volumes despite drive aliases.
 if(!base||typeof base.guid!=='string'||!base.guid){t.skip('Temp volume GUID unavailable; no claim of distinct volume.');return;}
 assert.equal(base.format,'NTFS','Current fixture is not the tested fixed NTFS boundary');
 const foreign=rows.filter(x=>x.kind==='Fixed'&&x.ready===true&&typeof x.root==='string'&&/^[A-Za-z]:\\$/.test(x.root)&&typeof x.guid==='string'&&x.guid&&x.guid.toLowerCase()!==base.guid.toLowerCase());
 if(!foreign.length){t.skip('No distinct already available fixed volume.');return;}
 let ntfs=0,other=0;
 // Scope refusal only. No mutation, directory listing, or bridge handle
 // outside the minted fixture; do not treat this as in-scope format refusal.
 for(const item of foreign){
  assert.throws(()=>nativePreflight(f.root,[{path:item.root,kind:'directory'}]),fails('PATH_OUTSIDE_FIXTURE'));
  assert.deepEqual(direct(f.root,[{path:drive,kind:'directory'},{path:item.root,kind:'directory'}]),{status:1,ok:false,code:'PATH_OUTSIDE_FIXTURE'});
  if(item.format==='NTFS')ntfs++;else other++;
 }
 console.log('OBS distinct-fixed-root-scope-refusal '+JSON.stringify({ntfs,other}));
}));
