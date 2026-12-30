import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,realpathSync,rmSync,symlinkSync,unlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {applyPlan,applyExport,withWindowsWriterFixture,withWindowsWriterPilot,inspect} from '../src/workspace.ts';
import {nativePreflight,nativePilotPreflight,pilotRootName} from '../src/windows-native-preflight.ts';
import {PILOT_ACK} from '../src/windows-writer-fixture.ts';
import {canonical} from '../src/core.ts';

const windows={skip:process.platform!=='win32'};
const fails=code=>e=>e.code===code;
const read=(...parts)=>readFileSync(join(...parts),'utf8');
const withParent=fn=>{
 const parent=mkdtempSync(join(realpathSync(tmpdir()),'ud-pilot-lab-'));
 try{return fn(parent);}finally{rmSync(parent,{recursive:true,force:true});}
};
const selected=(parent,name='ud-win-pilot-owner-selected')=>{const root=join(parent,name);mkdirSync(root);return root;};
const init=p=>{const o={command:'init',name:'workspace'},plan=p.plan(o);assert.equal(plan.applySupported,false);assert.equal(p.apply(o,plan.digest).code,'APPLIED');return join(p.root,'workspace');};
const old={manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]};
const descriptor={manifestVersion:1,projectId:'existing',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]};

test('pilot name contract excludes ordinary, uppercase and malformed names; non-Windows refuses',()=>{
 assert.equal(pilotRootName('ud-win-pilot-owner-selected'),true);
 for(const name of ['ud-win-candidate-Abc123','workspace','UD-WIN-PILOT-a','ud-win-pilot-','ud-win-pilot-../a','ud-win-pilot-'+ 'a'.repeat(49)])assert.equal(pilotRootName(name),false);
 if(process.platform!=='win32')assert.throws(()=>withWindowsWriterPilot('irrelevant',PILOT_ACK,()=>assert.fail('unexpected scope')),fails('PLATFORM_UNVERIFIED'));
});

test('selected Windows pilot admits only explicit empty exact named local root and keeps fixture scope separate',windows,()=>withParent(parent=>{
 const root=selected(parent),nonempty=selected(parent,'ud-win-pilot-occupied'),ordinary=selected(parent,'existing-project');
 const never=()=>assert.fail('unexpected admission');
 writeFileSync(join(nonempty,'sentinel'),'prior');
 assert.throws(()=>withWindowsWriterPilot(root,'wrong',never),fails('PILOT_AUTHORIZATION_REQUIRED'));
 assert.throws(()=>withWindowsWriterPilot(ordinary,PILOT_ACK,never),fails('PILOT_ROOT_REQUIRED'));
 assert.throws(()=>withWindowsWriterPilot(nonempty,PILOT_ACK,never),fails('PILOT_ROOT_NOT_EMPTY'));
 assert.throws(()=>withWindowsWriterPilot(root.toUpperCase(),PILOT_ACK,never),fails('PILOT_ROOT_REQUIRED'));
 assert.throws(()=>withWindowsWriterPilot('ud-win-pilot-relative',PILOT_ACK,never),fails('PATH_UNSAFE'));
 assert.throws(()=>nativePreflight(root,[{path:root,kind:'directory'}]),fails('PATH_OUTSIDE_FIXTURE'));
 withWindowsWriterFixture(f=>assert.throws(()=>nativePilotPreflight(f.root,[{path:f.root,kind:'directory'}]),fails('PILOT_ROOT_REQUIRED')));
 const alias=join(parent,'ud-win-pilot-junction');symlinkSync(root,alias,'junction');
 try{assert.throws(()=>withWindowsWriterPilot(alias,PILOT_ACK,never),fails('REPARSE_UNVERIFIED'));}
 finally{unlinkSync(alias);}
 assert.equal(read(nonempty,'sentinel'),'prior');assert.deepEqual(readdirSync(root),[]);assert.deepEqual(readdirSync(ordinary),[]);
}));

test('selected Windows pilot helper missing fails admission before callback or mutation',windows,()=>withParent(parent=>{
 const root=selected(parent),previous=process.env.SystemRoot;
 try{process.env.SystemRoot=join(parent,'missing-system-root');assert.throws(()=>withWindowsWriterPilot(root,PILOT_ACK,()=>assert.fail('unexpected callback')),fails('BRIDGE_UNAVAILABLE'));}
 finally{if(previous===undefined)delete process.env.SystemRoot;else process.env.SystemRoot=previous;}
 assert.deepEqual(readdirSync(root),[]);
}));

test('selected Windows pilot shares reviewed init/create/register/export; public guard and retained output',windows,()=>withParent(parent=>{
 const root=selected(parent),outside=join(parent,'outside');mkdirSync(outside);writeFileSync(join(outside,'sentinel'),'prior');
 const before=process.cwd();
 const retained=withWindowsWriterPilot(root,PILOT_ACK,p=>{
  assert.equal(p.root,root);assert.equal(Object.isFrozen(p),true);assert.equal('writer' in p,false);
  const o={command:'init',name:'workspace'},plan=p.plan(o);assert.equal(plan.version,3);assert.equal(plan.applySupported,false);
  assert.throws(()=>applyPlan(o,plan.digest),fails('PLATFORM_UNVERIFIED'));
  const ws=init(p);
  for(const [name,profile] of [['site','static-web'],['typed','react-ts']]){
   const o={command:'create',name,profile,workspace:ws},plan=p.plan(o);
   assert.equal(p.apply(o,plan.digest).code,'APPLIED');
  }
  const existing=join(ws,'projects','existing');mkdirSync(existing);
  writeFileSync(join(existing,'project.json'),canonical(descriptor));writeFileSync(join(existing,'index.html'),'prior');
  const reg={command:'register',name:'existing',workspace:ws};assert.equal(p.apply(reg,p.plan(reg).digest).code,'APPLIED');
  const source=join(ws,'projects','typed'),destination=join(root,'delivery'),ep=p.exportPlan(source,destination);
  assert.equal(ep.version,2);assert.equal(ep.applySupported,false);
  assert.throws(()=>applyExport(source,destination,ep.digest),fails('PLATFORM_UNVERIFIED'));
  assert.throws(()=>p.exportPlan(source,join(outside,'delivery')),fails('PATH_OUTSIDE_FIXTURE'));
  assert.throws(()=>p.plan({command:'create',name:'outside',profile:'static-web',workspace:outside}),fails('PATH_OUTSIDE_FIXTURE'));
  assert.equal(p.export(source,destination,ep.digest).code,'EXPORTED');
  for(const file of ep.files)assert.deepEqual(readFileSync(join(source,file.path)),readFileSync(join(destination,file.path)));
  assert.equal(inspect(ws,true).code,'FILES_VALID');assert.equal(inspect(destination,true).code,'FILES_VALID');
  assert.equal(read(existing,'index.html'),'prior');assert.equal(existsSync(join(ws,'.ud-lock')),false);
  assert.equal(p.nativeStats().calls,8);console.log('OBS selected-pilot '+JSON.stringify(p.nativeStats()));
  return p;
 });
 assert.equal(process.cwd(),before);assert.ok(existsSync(join(root,'workspace','workspace.json')));
 assert.equal(read(outside,'sentinel'),'prior');assert.deepEqual(readdirSync(outside),['sentinel']);
 assert.throws(()=>retained.plan({command:'init',name:'late'}),fails('FIXTURE_CLOSED'));
 assert.throws(()=>withWindowsWriterPilot(root,PILOT_ACK,()=>assert.fail('unexpected reopen')),fails('PILOT_ROOT_NOT_EMPTY'));
}));

test('selected Windows pilot stage interruption leaves journal, stage and prior authority; never auto-cleans',windows,()=>withParent(parent=>{
 const root=selected(parent,'ud-win-pilot-recovery');
 withWindowsWriterPilot(root,PILOT_ACK,p=>{
  const ws=init(p),o={command:'create',name:'site',profile:'static-web',workspace:ws},plan=p.plan(o);
  assert.throws(()=>p.apply(o,plan.digest,phase=>{if(phase==='membership-staged')throw Error('disposable interruption');}),fails('APPLY_INCOMPLETE'));
  assert.equal(inspect(ws,true).data.recoveryPending,true);
  assert.throws(()=>p.apply({command:'create',name:'second',profile:'static-web',workspace:ws},p.plan({command:'create',name:'second',profile:'static-web',workspace:ws}).digest),fails('WORKSPACE_LOCKED'));
 });
 const ws=join(root,'workspace'),lock=join(ws,'.ud-lock');
 assert.equal(read(ws,'workspace.json'),canonical(old));
 assert.equal(JSON.parse(read(lock,'workspace.next.json')).members[0].projectId,'site');
 assert.ok(existsSync(join(lock,'operation.json')));assert.ok(existsSync(join(ws,'projects','site','index.html')));
 assert.equal(existsSync(join(ws,'projects','second')),false);
 assert.throws(()=>withWindowsWriterPilot(root,PILOT_ACK,()=>assert.fail('unexpected reopen')),fails('PILOT_ROOT_NOT_EMPTY'));
}));

// Child never receives an arbitrary root: parent creates both disposable directories.
// process.exit skips callback cleanup and leaves the actual writer's journal on disk.
for(const phase of ['membership-staged','membership-committed']){
 test('selected Windows pilot abrupt exit at '+phase+'; preserve and recover into fresh root',windows,()=>withParent(parent=>{
  const root=selected(parent,'ud-win-pilot-interrupted'),fresh=selected(parent,'ud-win-pilot-restored');
  const moduleURL=new URL('../src/workspace.ts',import.meta.url).href;
  const code=`import {withWindowsWriterPilot} from ${JSON.stringify(moduleURL)};import {join} from 'node:path';withWindowsWriterPilot(${JSON.stringify(root)},${JSON.stringify(PILOT_ACK)},p=>{const i={command:'init',name:'workspace'};p.apply(i,p.plan(i).digest);const o={command:'create',name:'site',profile:'static-web',workspace:join(p.root,'workspace')};p.apply(o,p.plan(o).digest,n=>{if(n===${JSON.stringify(phase)})process.exit(93)});});`;
  const child=spawnSync(process.execPath,['--input-type=module','--eval',code],{encoding:'utf8',timeout:90000,windowsHide:true});
  assert.ifError(child.error);assert.equal(child.status,93,'child did not reach requested interruption checkpoint');
  const ws=join(root,'workspace'),lock=join(ws,'.ud-lock'),site=join(ws,'projects','site');
  const committed=phase==='membership-committed';
  const expected={...old,members:[{projectId:'site',path:'projects/site'}]};
  const authority=read(ws,'workspace.json'),journal=read(lock,'operation.json');
  assert.equal(authority,canonical(committed?expected:old));
  assert.equal(inspect(ws,true).data.recoveryPending,true);
  assert.equal(inspect(site,true).code,'FILES_VALID');
  assert.equal(existsSync(join(lock,'workspace.next.json')),!committed);
  if(!committed)assert.equal(read(lock,'workspace.next.json'),canonical(expected));
  const stage=committed?undefined:read(lock,'workspace.next.json');
  assert.throws(()=>withWindowsWriterPilot(root,PILOT_ACK,()=>assert.fail('unexpected reopen')),fails('PILOT_ROOT_NOT_EMPTY'));
  // Explicit manual salvage (not an automatic recovery command). Copy only
  // the complete reviewed static profile's known files, not the lock/manifest.
  const names=['index.html','project.json'];
  assert.deepEqual(readdirSync(site).sort(),names);
  const bytes=names.map(name=>readFileSync(join(site,name)));
  withWindowsWriterPilot(fresh,PILOT_ACK,p=>{
   const newWs=init(p),destination=join(newWs,'projects','site');
   mkdirSync(destination);
   for(let i=0;i<names.length;i++)writeFileSync(join(destination,names[i]),bytes[i],{flag:'wx'});
   assert.equal(inspect(destination,true).code,'FILES_VALID');
   const o={command:'register',name:'site',workspace:newWs},plan=p.plan(o);
   assert.equal(plan.version,3);assert.equal(p.apply(o,plan.digest).code,'APPLIED');
   assert.equal(read(newWs,'workspace.json'),canonical(expected));
   assert.equal(inspect(newWs,true).data.recoveryPending,false);
   for(let i=0;i<names.length;i++)assert.deepEqual(readFileSync(join(destination,names[i])),bytes[i]);
  });
  // The original root is the retained archive, including its authoritative
  // membership decision and interruption evidence; no manual unlock or replay.
  assert.equal(read(ws,'workspace.json'),authority);assert.equal(read(lock,'operation.json'),journal);
  assert.equal(existsSync(join(lock,'workspace.next.json')),!committed);
  if(!committed)assert.equal(read(lock,'workspace.next.json'),stage);
  for(let i=0;i<names.length;i++)assert.deepEqual(readFileSync(join(site,names[i])),bytes[i]);
 }));
}
