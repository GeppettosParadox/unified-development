import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,realpathSync,existsSync,symlinkSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {nativeWriter,observeDirectorySync,WriterFault} from '../src/writer-fs.ts';
import {applyPlan,makePlan,applyExport,exportPlan,inspect} from '../src/workspace.ts';
import {canonical} from '../src/core.ts';

const linux={skip:process.platform!=='linux'};
const withRoot=fn=>{const root=mkdtempSync(join(realpathSync(tmpdir()),'ud-adapter-'));const cwd=process.cwd();try{process.chdir(root);fn(root);}finally{process.chdir(cwd);rmSync(root,{recursive:true,force:true});}};
const old={manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]};
function workspace(root){const ws=join(root,'workspace');mkdirSync(ws);mkdirSync(join(ws,'projects'));writeFileSync(join(ws,'workspace.json'),canonical(old));return ws;}
function project(parent){const p=join(parent,'site');mkdirSync(p);writeFileSync(join(p,'project.json'),canonical({manifestVersion:1,projectId:'site',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}));writeFileSync(join(p,'index.html'),'fixture html');return p;}
const read=(...parts)=>readFileSync(join(...parts),'utf8');
const failure=(code,detail)=>e=>e.code===code&&(!detail||e.message.includes(detail));
const deny=(phase,code)=>{throw new WriterFault(phase,code);};
const locked=(ws,staged)=>{
  assert.equal(inspect(ws,true).data.recoveryPending,true);
  assert.ok(existsSync(join(ws,'.ud-lock','operation.json')));
  assert.equal(existsSync(join(ws,'.ud-lock','workspace.next.json')),staged);
};

test('adapter capability is explicit, native and no-write',()=>withRoot(root=>{
  const result=observeDirectorySync(root);
  console.log('OBS adapter-directory '+JSON.stringify(result));
  assert.equal(result.platform,process.platform);assert.equal(typeof result.requiredFlags,'boolean');
  assert.ok(['open','sync','close','complete'].includes(result.phase));
  assert.equal(result.usable,process.platform==='linux'&&result.requiredFlags&&result.phase==='complete'&&result.code===null);
  if(process.platform==='linux'){assert.equal(result.usable,true);nativeWriter.preflightDirectory(root);}
  else assert.throws(()=>nativeWriter.preflightDirectory(root),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.deepEqual(readdirSync(root),[]);
}));
test('adapter missing directory returns sanitized open failure, not support',()=>withRoot(root=>{
  const result=observeDirectorySync(join(root,'missing'));
  assert.equal(result.usable,false);assert.equal(result.phase,'open');assert.match(result.code,/^[A-Z][A-Z0-9_]*$/);
  assert.ok(!JSON.stringify(result).includes(root));assert.deepEqual(readdirSync(root),[]);
}));
test('adapter refuses mutation on non-Linux even with injected seam',()=>withRoot(root=>{
  if(process.platform==='linux'){assert.equal(Object.isFrozen(nativeWriter),true);return;}
  const ws=workspace(root),src=project(join(ws,'projects')),dest=join(root,'delivery');
  const writer=new Proxy({}, {get(){assert.fail('adapter must not be consulted before platform guard');}});
  const operations=[{command:'init',name:'fresh'},{command:'create',name:'new-site',profile:'static-web',workspace:ws},{command:'register',name:'site',workspace:ws}];
  for(const o of operations)assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('PLATFORM_UNVERIFIED'));
  assert.throws(()=>applyExport(src,dest,exportPlan(src,dest).digest,writer),failure('PLATFORM_UNVERIFIED'));
  assert.throws(()=>nativeWriter.createDirectory(dest),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.throws(()=>nativeWriter.writeExclusive(dest,'x'),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.throws(()=>nativeWriter.replaceManifest(join(ws,'workspace.json'),dest),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.throws(()=>nativeWriter.removeJournal(join(ws,'workspace.json')),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.throws(()=>nativeWriter.removeLock(src),e=>e.code==='PLATFORM_UNVERIFIED');
  assert.equal(read(ws,'workspace.json'),canonical(old));assert.equal(existsSync(dest),false);assert.equal(existsSync(join(ws,'.ud-lock')),false);
}));
test('strict native directory probe rejects symbolic link rather than following it',linux,()=>withRoot(root=>{
  const real=join(root,'real'),alias=join(root,'alias');mkdirSync(real);symlinkSync(real,alias,'dir');
  try{const result=observeDirectorySync(alias);assert.equal(result.usable,false);assert.equal(result.phase,'open');}
  finally{unlinkSync(alias);}
}));
test('unavailable preflight refuses init, create, register and export before any mutation',linux,()=>withRoot(root=>{
  const ws=workspace(root),src=project(join(ws,'projects')),dest=join(root,'delivery');
  let attempts=0;
  const writer={...nativeWriter,preflightDirectory(){attempts++;deny('directory-open','EPERM');}};
  const operations=[{command:'init',name:'fresh'},{command:'create',name:'new-site',profile:'static-web',workspace:ws},{command:'register',name:'site',workspace:ws}];
  for(const o of operations)assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('FILESYSTEM_UNVERIFIED','directory-open, EPERM'));
  assert.throws(()=>applyExport(src,dest,exportPlan(src,dest).digest,writer),failure('FILESYSTEM_UNVERIFIED'));
  assert.equal(attempts,4);assert.deepEqual(readdirSync(root),['workspace']);assert.deepEqual(readdirSync(join(ws,'projects')),['site']);
  assert.equal(read(ws,'workspace.json'),canonical(old));assert.equal(existsSync(join(ws,'.ud-lock')),false);
}));
test('managed admission checks workspace directory as well as projects parent before lock',linux,()=>withRoot(root=>{
  const ws=workspace(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},seen=[];
  const writer={...nativeWriter,preflightDirectory(path){seen.push(path);if(path===ws)deny('directory-sync','EIO');nativeWriter.preflightDirectory(path);}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('FILESYSTEM_UNVERIFIED'));
  assert.deepEqual(seen,[join(ws,'projects'),ws]);assert.deepEqual(readdirSync(join(ws,'projects')),[]);
  assert.equal(existsSync(join(ws,'.ud-lock')),false);
}));
test('late directory sync failure after lock creation retains lock, never starts target',linux,()=>withRoot(root=>{
  const ws=workspace(root),o={command:'create',name:'site',profile:'static-web',workspace:ws};
  const writer={...nativeWriter,syncDirectory(path){if(path===ws)deny('directory-sync','EIO');nativeWriter.syncDirectory(path);}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('APPLY_INCOMPLETE','directory-sync, EIO'));
  assert.equal(inspect(ws,true).data.recoveryPending,true);assert.equal(read(ws,'workspace.json'),canonical(old));
  assert.equal(existsSync(join(ws,'.ud-lock','operation.json')),false);assert.deepEqual(readdirSync(join(ws,'projects')),[]);
}));
test('actual managed writer retains old manifest, stage and journal on injected replacement EPERM',linux,()=>withRoot(root=>{
  const ws=workspace(root),o={command:'create',name:'site',profile:'static-web',workspace:ws};
  let replacements=0;
  const writer={...nativeWriter,replaceManifest(){replacements++;deny('manifest-replace','EPERM');}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('APPLY_INCOMPLETE','manifest-replace, EPERM'));
  assert.equal(replacements,1);locked(ws,true);assert.equal(read(ws,'workspace.json'),canonical(old));
  assert.equal(JSON.parse(read(ws,'.ud-lock','workspace.next.json')).members[0].projectId,'site');
  const other={...o,name:'other'};assert.throws(()=>applyPlan(other,makePlan(other).digest),failure('WORKSPACE_LOCKED'));
  assert.equal(existsSync(join(ws,'projects','other')),false);
}));
test('actual register writer preserves committed authority when post-replacement sync fails',linux,()=>withRoot(root=>{
  const ws=workspace(root),src=project(join(ws,'projects')),o={command:'register',name:'site',workspace:ws};
  const descriptor=read(src,'project.json');let replaced=false;
  const writer={...nativeWriter,replaceManifest(a,b){nativeWriter.replaceManifest(a,b);replaced=true;},syncDirectory(path){if(replaced&&path===ws)deny('directory-sync','EIO');nativeWriter.syncDirectory(path);}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('APPLY_INCOMPLETE','directory-sync, EIO'));
  locked(ws,false);assert.equal(JSON.parse(read(ws,'workspace.json')).members[0].projectId,'site');assert.equal(read(src,'project.json'),descriptor);
}));
test('actual export failure preserves source and partial target without overwrite retry',linux,()=>withRoot(root=>{
  const src=project(root),dest=join(root,'delivery'),original=read(src,'project.json');
  const writer={...nativeWriter,writeExclusive(path,content){nativeWriter.writeExclusive(path,content);deny('file-sync','EIO');}};
  const plan=exportPlan(src,dest);
  assert.throws(()=>applyExport(src,dest,plan.digest,writer),failure('APPLY_INCOMPLETE','file-sync, EIO'));
  assert.equal(read(src,'project.json'),original);assert.equal(read(src,'index.html'),'fixture html');assert.equal(readdirSync(dest).length,1);
  assert.throws(()=>applyExport(src,dest,plan.digest),failure('TARGET_EXISTS'));
}));
test('actual writer reports recovery uncertainty when committed lock cleanup refuses',linux,()=>withRoot(root=>{
  const ws=workspace(root),o={command:'create',name:'site',profile:'static-web',workspace:ws};
  const writer={...nativeWriter,removeJournal(){deny('journal-remove','EPERM');}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('RECOVERY_REQUIRED','journal-remove, EPERM'));
  locked(ws,false);assert.equal(JSON.parse(read(ws,'workspace.json')).members[0].projectId,'site');
}));

test('native exclusive file primitive preserves prior bytes and redacts path',linux,()=>withRoot(root=>{
  const target=join(root,'file');nativeWriter.writeExclusive(target,'prior');
  assert.throws(()=>nativeWriter.writeExclusive(target,'replacement'),e=>e.code==='EEXIST'&&e.phase==='file-open'&&!e.message.includes(root));
  assert.equal(read(root,'file'),'prior');
}));
test('final directory sync failure after lock removal reports uncertainty without inventing a retained lock',linux,()=>withRoot(root=>{
  const ws=workspace(root),o={command:'create',name:'site',profile:'static-web',workspace:ws};let removed=false;
  const writer={...nativeWriter,removeLock(path){nativeWriter.removeLock(path);removed=true;},syncDirectory(path){if(removed&&path===ws)deny('directory-sync','EIO');nativeWriter.syncDirectory(path);}};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('RECOVERY_REQUIRED','directory-sync, EIO'));
  assert.equal(inspect(ws,true).data.recoveryPending,false);assert.equal(JSON.parse(read(ws,'workspace.json')).members[0].projectId,'site');
}));

test('experimental admission receives workspace authority, registered role files and export closure before mutation',linux,()=>withRoot(root=>{
  const ws=workspace(root),site=project(join(ws,'projects')),dest=join(root,'delivery'),seen=[];
  const writer={...nativeWriter,preflightPaths(writable,readOnly){seen.push({writable,readOnly});deny('native-preflight','TEST_REFUSAL');}};
  const o={command:'register',name:'site',workspace:ws};
  assert.throws(()=>applyPlan(o,makePlan(o).digest,()=>{},writer),failure('FILESYSTEM_UNVERIFIED','TEST_REFUSAL'));
  assert.deepEqual(seen.shift(),{writable:[join(ws,'projects'),ws],readOnly:[
    {path:join(ws,'workspace.json'),kind:'file'},{path:site,kind:'directory'},
    {path:join(site,'project.json'),kind:'file'},{path:join(site,'index.html'),kind:'file'}
  ]});
  assert.throws(()=>applyExport(site,dest,exportPlan(site,dest).digest,writer),failure('FILESYSTEM_UNVERIFIED','TEST_REFUSAL'));
  assert.deepEqual(seen.shift(),{writable:[root],readOnly:[{path:site,kind:'directory'},
    {path:join(site,'index.html'),kind:'file'},{path:join(site,'project.json'),kind:'file'}
  ]});
  assert.equal(existsSync(join(ws,'.ud-lock')),false);assert.equal(existsSync(dest),false);
  assert.equal(read(ws,'workspace.json'),canonical(old));assert.equal(read(site,'index.html'),'fixture html');
}));
