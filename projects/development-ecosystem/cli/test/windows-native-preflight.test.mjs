import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync,mkdirSync,writeFileSync,symlinkSync,unlinkSync} from 'node:fs';
import {join,parse,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {withWindowsWriterFixture,applyPlan,inspect} from '../src/workspace.ts';
import {verifyNativePreflight,nativePreflight} from '../src/windows-native-preflight.ts';
import {canonical} from '../src/core.ts';

const request={version:1,nonce:'a'.repeat(32),root:'C:\\temp\\ud-win-candidate-Abc123',entries:[
  {path:'C:\\',kind:'directory',ino:'9007199254740993',dev:'7'},
  {path:'C:\\temp',kind:'directory',ino:'18446744073709551615',dev:'7'}
]};
const valid=()=>({version:1,nonce:request.nonce,ok:true,rows:[{index:0,kind:'directory',ino:request.entries[0].ino,volume:'9007199254740995'},{index:1,kind:'directory',ino:request.entries[1].ino,volume:'9007199254740995'}]});
const result=(value,status=0)=>({status,stdout:JSON.stringify(value),stderr:''});
const fails=code=>e=>e.code===code&&e.phase==='native-preflight';
test('native bridge verifies exact large decimal identities, not rounded numbers',()=>verifyNativePreflight(request,result(valid())));
for(const [name,alter,code] of [
 ['wrong version',v=>v.version=2,'BRIDGE_PROTOCOL'],
 ['wrong nonce',v=>v.nonce='b'.repeat(32),'BRIDGE_PROTOCOL'],
 ['missing row',v=>v.rows.pop(),'BRIDGE_PROTOCOL'],
 ['reordered rows',v=>v.rows.reverse(),'BRIDGE_PROTOCOL'],
 ['wrong object kind',v=>v.rows[0].kind='file','BRIDGE_PROTOCOL'],
 ['numeric identity',v=>v.rows[0].ino=9007199254740993,'BRIDGE_PROTOCOL'],
 ['noncanonical decimal',v=>v.rows[0].ino='09007199254740993','BRIDGE_PROTOCOL'],
 ['overflow identity',v=>v.rows[0].ino='18446744073709551616','BRIDGE_PROTOCOL'],
 ['zero identity',v=>v.rows[0].ino='0','BRIDGE_PROTOCOL'],
 ['identity changed by one',v=>v.rows[0].ino='9007199254740992','EXACT_ID_UNVERIFIED'],
 ['volume changed',v=>v.rows[1].volume='9007199254740994','VOLUME_UNVERIFIED'],
 ['unexpected row property',v=>v.rows[0].path='private','BRIDGE_PROTOCOL'],
 ['unexpected envelope property',v=>v.extra=true,'BRIDGE_PROTOCOL']
]){
 test('native bridge rejects '+name,()=>{const v=valid();alter(v);assert.throws(()=>verifyNativePreflight(request,result(v)),fails(code));});
}
test('native bridge rejects unavailable, timeout, truncated, duplicate-key or noisy subprocess',()=>{
 const good=result(valid());
 for(const [r,c] of [
  [{...good,status:null,error:{code:'ENOENT'}},'BRIDGE_UNAVAILABLE'],
  [{...good,status:null,error:{code:'ETIMEDOUT'}},'BRIDGE_TIMEOUT'],
  [{...good,stdout:'{'},'BRIDGE_PROTOCOL'],
  [{...good,stdout:good.stdout.replace('{"version":1','{"version":2,"version":1')},'BRIDGE_PROTOCOL'],
  [{...good,stderr:'unexpected'},'BRIDGE_PROTOCOL'],
  [{...good,stdout:' '.repeat(65537)},'BRIDGE_PROTOCOL'],
  [{...good,status:1},'BRIDGE_FAILED']
 ])assert.throws(()=>verifyNativePreflight(request,r),fails(c));
});
test('native bridge preserves bounded native refusal code without exposing raw errors',()=>{
 assert.throws(()=>verifyNativePreflight(request,result({version:1,ok:false,code:'CASE_MODE_UNVERIFIED'},1)),fails('CASE_MODE_UNVERIFIED'));
 assert.throws(()=>verifyNativePreflight(request,result({version:1,ok:false,code:'C:\\private\\file'},1)),e=>fails('BRIDGE_FAILED')(e)&&!e.message.includes('private'));
});
test('native bridge cannot run on non-Windows', {skip:process.platform==='win32'},()=>assert.throws(()=>nativePreflight('ignored',[]),fails('PLATFORM_UNVERIFIED')));

const windows={skip:process.platform!=='win32'};
const init=(f)=>{const o={command:'init',name:'workspace'};f.apply(o,f.plan(o).digest);return join(f.root,'workspace');};
const create=(f,ws,name='site')=>{const o={command:'create',name,profile:'static-web',workspace:ws};f.apply(o,f.plan(o).digest);return join(ws,'projects',name);};
const read=(...parts)=>readFileSync(join(...parts),'utf8');
const old={manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]};
function temporaryUnavailable(f,fn){
  // Only this Node process environment; no registry, machine, user env or
  // PowerShell policy change. Restore before returning, even on test failure.
  const previous=process.env.SystemRoot;
  try{process.env.SystemRoot=join(f.root,'nonexistent-system-root');return fn();}
  finally{if(previous===undefined)delete process.env.SystemRoot;else process.env.SystemRoot=previous;}
}
test('Windows opt-in preflight actual init/create/register/export; public guard unchanged',windows,()=>withWindowsWriterFixture(f=>{
 const o={command:'init',name:'workspace'},p=f.plan(o);assert.deepEqual(f.nativeStats(),{calls:0,checks:0,elapsedMs:0});
 assert.throws(()=>applyPlan(o,p.digest,()=>{},f.writer),e=>e.code==='PLATFORM_UNVERIFIED');
 const ws=init(f),site=create(f,ws);
 const existing=join(ws,'projects','existing');mkdirSync(existing);
 writeFileSync(join(existing,'project.json'),canonical({manifestVersion:1,projectId:'existing',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}));
 writeFileSync(join(existing,'index.html'),'fixture');
 const reg={command:'register',name:'existing',workspace:ws};assert.equal(f.apply(reg,f.plan(reg).digest).code,'APPLIED');
 const dest=join(f.root,'delivery'),ep=f.exportPlan(site,dest);assert.equal(f.export(site,dest,ep.digest).code,'EXPORTED');
 assert.equal(inspect(ws,true).code,'FILES_VALID');assert.equal(inspect(dest,true).code,'FILES_VALID');assert.equal(read(site,'index.html'),read(dest,'index.html'));
 assert.equal(existsSync(join(ws,'.ud-lock')),false);
 const stats=f.nativeStats();assert.equal(stats.calls,9);assert.ok(stats.checks>stats.calls);assert.ok(stats.elapsedMs>0);
 console.log('OBS native preflight aggregate '+JSON.stringify({calls:stats.calls,checks:stats.checks,elapsedMs:Math.round(stats.elapsedMs)}));
 assert.throws(()=>nativePreflight(f.root,[{path:join(f.root,'..','outside'),kind:'directory'}]),fails('PATH_OUTSIDE_FIXTURE'));
}, {nativePreflight:true}));
test('Windows missing native helper prevents any initial target creation',windows,()=>withWindowsWriterFixture(f=>{
 const o={command:'init',name:'workspace'},p=f.plan(o);
 temporaryUnavailable(f,()=>assert.throws(()=>f.apply(o,p.digest),e=>e.code==='FILESYSTEM_UNVERIFIED'&&/BRIDGE_UNAVAILABLE/.test(e.message)));
 assert.deepEqual(readdirSync(f.root),[]);assert.equal(f.nativeStats().calls,0);
},{nativePreflight:true}));
test('Windows direct read-only bridge refuses actual junction and incomplete ancestor chain',windows,()=>withWindowsWriterFixture(f=>{
 const ordinary=join(f.root,'ordinary'),junction=join(f.root,'junction');mkdirSync(ordinary);symlinkSync(ordinary,junction,'junction');
 const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const script=fileURLToPath(new URL('../src/windows-native-preflight.ps1',import.meta.url));
 const drive=parse(f.root).root,entries=[{path:drive,kind:'directory'}];let current=drive;
 for(const part of f.root.slice(drive.length).split(sep)){current=join(current,part);entries.push({path:current,kind:'directory'});}
 function deny(list,code){
  const input=JSON.stringify({version:1,nonce:request.nonce,root:f.root,entries:list}).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  const r=spawnSync(exe,['-NoLogo','-NoProfile','-NonInteractive','-File',script],{input,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:65536,shell:false});
  assert.equal(r.status,1,r.stderr||r.stdout);assert.deepEqual(JSON.parse(r.stdout),{version:1,ok:false,code});
  assert.equal(r.stderr.trim(),'');
 }
 try{
   deny([{path:f.root,kind:'directory'}],'ANCESTOR_UNVERIFIED');
   deny([...entries,{path:junction,kind:'directory'}],'REPARSE_UNVERIFIED');
   assert.deepEqual(readdirSync(ordinary),[]);
 }finally{unlinkSync(junction);}
}));
test('Windows native helper unavailable at stage retains old authority, journal and stage despite option mutation',windows,()=>{const options={nativePreflight:true};return withWindowsWriterFixture(f=>{
 const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=f.plan(o),previous=process.env.SystemRoot;
 try{
  assert.throws(()=>f.apply(o,p.digest,n=>{if(n==='membership-staged'){options.nativePreflight=false;process.env.SystemRoot=join(f.root,'nonexistent-system-root');}}),e=>e.code==='APPLY_INCOMPLETE'&&/BRIDGE_UNAVAILABLE/.test(e.message));
 }finally{if(previous===undefined)delete process.env.SystemRoot;else process.env.SystemRoot=previous;}
 assert.equal(read(ws,'workspace.json'),canonical(old));assert.equal(JSON.parse(read(ws,'.ud-lock','workspace.next.json')).members[0].projectId,'site');
 assert.equal(inspect(ws,true).data.recoveryPending,true);assert.ok(existsSync(join(ws,'.ud-lock','operation.json')));
},options);});
