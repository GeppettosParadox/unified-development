import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,linkSync,symlinkSync,unlinkSync,openSync,closeSync,realpathSync,rmSync,mkdtempSync,lstatSync,renameSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {applyPlan,applyExport,makePlan,exportPlan,inspect,withWindowsWriterFixture} from '../src/workspace.ts';
import {canonical,hash} from '../src/core.ts';

const windows={skip:process.platform!=='win32'};
const read=(...args)=>readFileSync(join(...args),'utf8');
const fails=code=>e=>e.code===code;
const old={manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]};
const init=(f)=>{const o={command:'init',name:'workspace'};f.apply(o,f.plan(o).digest);return join(f.root,'workspace');};
const create=(f,ws,name='site',profile='static-web')=>{const o={command:'create',name,profile,workspace:ws};f.apply(o,f.plan(o).digest);return join(ws,'projects',name);};
function prepared(ws){
  const site=join(ws,'projects','existing');mkdirSync(site);
  writeFileSync(join(site,'project.json'),canonical({manifestVersion:1,projectId:'existing',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}));
  writeFileSync(join(site,'index.html'),'fixture html');return site;
}
const locked=(ws,stage)=>{assert.equal(inspect(ws,true).data.recoveryPending,true);assert.ok(existsSync(join(ws,'.ud-lock','operation.json')));assert.equal(existsSync(join(ws,'.ud-lock','workspace.next.json')),stage);};

test('candidate fixture entry refuses non-Windows; public writer remains independent',()=>{
  if(process.platform!=='win32')assert.throws(()=>withWindowsWriterFixture(()=>assert.fail('unexpected fixture')),fails('PLATFORM_UNVERIFIED'));
  else withWindowsWriterFixture(f=>{
    const o={command:'init',name:'workspace'},publicPlan=makePlan(o),p=f.plan(o);
    assert.equal(publicPlan.version,3);assert.equal(typeof publicPlan.parent.ino,'string');
    assert.equal(p.version,3);assert.equal(p.applySupported,false);
    assert.equal(p.parent.ino,lstatSync(f.root,{bigint:true}).ino.toString());
    assert.equal(p.parent.dev,lstatSync(f.root,{bigint:true}).dev.toString());
    assert.deepEqual(publicPlan,p);
    const {digest,...payload}=p,st=lstatSync(f.root);
    const retired=hash({...payload,version:2,parent:{path:p.parent.path,dev:st.dev,ino:st.ino}});
    assert.throws(()=>f.apply(o,retired),fails('PLAN_REGENERATION_REQUIRED'));
    assert.deepEqual(readdirSync(f.root),[]);
    assert.throws(()=>applyPlan(o,p.digest,()=>{},f.writer),fails('PLATFORM_UNVERIFIED'));
    const ws=init(f),site=create(f,ws),dst=join(f.root,'delivery');
    assert.throws(()=>applyExport(site,dst,exportPlan(site,dst).digest,f.writer),fails('PLATFORM_UNVERIFIED'));
    assert.equal(existsSync(dst),false);
  });
});
test('Windows candidate actual init, two profiles, registration and independent export',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),site=create(f,ws),typed=create(f,ws,'typed','react-ts');
  const existing=prepared(ws),prior=read(existing,'project.json');
  const reg={command:'register',name:'existing',workspace:ws};f.apply(reg,f.plan(reg).digest);
  assert.equal(read(existing,'project.json'),prior);assert.equal(inspect(ws,true).code,'FILES_VALID');
  assert.deepEqual(JSON.parse(read(ws,'workspace.json')).members.map(m=>m.projectId),['existing','site','typed']);
  const dest=join(f.root,'delivery'),p=f.exportPlan(typed,dest);assert.equal(p.applySupported,false);assert.equal(p.version,2);assert.equal(p.parent.ino,lstatSync(f.root,{bigint:true}).ino.toString());
  assert.deepEqual(exportPlan(typed,dest),p);
  const {digest,...payload}=p;const numeric=identity=>{const st=lstatSync(identity.path);return {path:identity.path,dev:st.dev,ino:st.ino};};
  assert.throws(()=>f.export(typed,dest,hash({...payload,version:1,source:numeric(p.source),parent:numeric(p.parent)})),fails('PLAN_REGENERATION_REQUIRED'));
  assert.equal(existsSync(dest),false);
  assert.equal(f.export(typed,dest,p.digest).code,'EXPORTED');assert.equal(inspect(dest,true).code,'FILES_VALID');
  for(const file of p.files)assert.deepEqual(readFileSync(join(typed,file.path)),readFileSync(join(dest,file.path)));
  assert.equal(existsSync(join(ws,'.ud-lock')),false);assert.ok(existsSync(join(site,'index.html')));
}));
test('Windows candidate rejects out-of-scope, namespace, ADS, reserved/trailing/alias paths',windows,()=>withWindowsWriterFixture(f=>{
  const external=mkdtempSync(join(realpathSync(tmpdir()),'ud-scope-control-'));
  try{
    const sentinel=join(external,'sentinel');writeFileSync(sentinel,'prior');
    assert.throws(()=>f.writer.writeExclusive(join(external,'new'),'x'),fails('PATH_OUTSIDE_FIXTURE'));
    assert.throws(()=>f.apply({command:'create',name:'site',profile:'static-web',workspace:external},'irrelevant'),fails('PATH_OUTSIDE_FIXTURE'));
    for(const bad of ['bad:stream','CON.txt','COM¹.txt','CONIN$','trailing.','trailing ','..\\escape','a/child']){
      assert.throws(()=>f.writer.writeExclusive(f.root+'\\'+bad,'x'),fails('PATH_UNSAFE'));
    }
    assert.throws(()=>f.writer.createDirectory('\\\\.\\example'),fails('PATH_UNSAFE'));
    f.writer.writeExclusive(join(f.root,'Original'),'prior');
    assert.throws(()=>f.writer.writeExclusive(join(f.root,'original'),'replacement'),fails('EEXIST'));
    assert.equal(read(f.root,'Original'),'prior');assert.deepEqual(readdirSync(external),['sentinel']);assert.equal(read(external,'sentinel'),'prior');
  }finally{rmSync(external,{recursive:true,force:true});}
}));
test('Windows fixture exact root spelling and foreign drive scope fail before writes',windows,()=>withWindowsWriterFixture(f=>{
  const alias=join(dirname(f.root),basename(f.root).toUpperCase());
  assert.notEqual(alias,f.root);
  // Even if the current filesystem folds case, an alias cannot be admitted.
  assert.throws(()=>f.writer.writeExclusive(join(alias,'new'),'x'),fails('PATH_OUTSIDE_FIXTURE'));
  const drive=f.root[0].toUpperCase()==='C'?'D':'C';
  assert.throws(()=>f.writer.writeExclusive(drive+f.root.slice(1)+'\\new','x'),fails('PATH_OUTSIDE_FIXTURE'));
  assert.deepEqual(readdirSync(f.root),[]);
}));
test('Windows candidate rejects junction ancestry without following and hardlinked mutation target',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),alias=join(f.root,'alias');symlinkSync(ws,alias,'junction');
  try{
    assert.throws(()=>f.writer.syncDirectory(alias),fails('PATH_UNSAFE'));
    assert.throws(()=>f.writer.writeExclusive(join(alias,'new'),'x'),fails('PATH_UNSAFE'));
    assert.equal(existsSync(join(ws,'new')),false);
  }finally{unlinkSync(alias);}
  const manifest=join(ws,'workspace.json'),hard=join(f.root,'hard.json');linkSync(manifest,hard);
  assert.throws(()=>f.writer.removeJournal(manifest),fails('PATH_UNSAFE'));
  assert.equal(read(ws,'workspace.json'),canonical(old));
}));
test('Windows candidate stale workspace plan and stale export fail before mutation',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=f.plan(o);
  writeFileSync(join(ws,'workspace.json'),canonical(old)+'\n');
  assert.throws(()=>f.apply(o,p.digest),fails('PLAN_CHANGED'));assert.equal(existsSync(join(ws,'.ud-lock')),false);
  const site=create(f,ws),dest=join(f.root,'delivery'),ep=f.exportPlan(site,dest);
  writeFileSync(join(site,'index.html'),'changed');
  assert.throws(()=>f.export(site,dest,ep.digest),fails('PLAN_CHANGED'));assert.equal(existsSync(dest),false);
}));
test('Windows candidate exact identity survives numeric precision limits and detects replaced parent',windows,()=>withWindowsWriterFixture(f=>{
  assert.equal(Number(9007199254740992n),Number(9007199254740993n));
  assert.notEqual(9007199254740992n.toString(),9007199254740993n.toString());
  const ws=init(f),parent=join(ws,'projects'),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=f.plan(o);
  const exact=lstatSync(parent,{bigint:true});
  assert.equal(p.parent.ino,exact.ino.toString());
  console.log('OBS exact-identity numericUnsafe='+(!Number.isSafeInteger(Number(exact.ino))));
  renameSync(parent,join(ws,'previous-projects'));mkdirSync(parent);
  assert.notEqual(f.plan(o).parent.ino,p.parent.ino);
  assert.throws(()=>f.apply(o,p.digest),fails('PLAN_CHANGED'));
  assert.equal(existsSync(join(ws,'.ud-lock')),false);assert.deepEqual(readdirSync(parent),[]);
}));
test('Windows candidate managed creation interrupted at stage retains journal and rejects retry',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=f.plan(o);
  assert.throws(()=>f.apply(o,p.digest,n=>{if(n==='membership-staged')throw Error('fixture interruption');}),fails('APPLY_INCOMPLETE'));
  locked(ws,true);assert.equal(read(ws,'workspace.json'),canonical(old));
  const other={...o,name:'other'};assert.throws(()=>f.apply(other,f.plan(other).digest),fails('WORKSPACE_LOCKED'));
  assert.equal(existsSync(join(ws,'projects','other')),false);
}));
test('Windows candidate actual held-open replacement denial preserves prior authority and stage',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=f.plan(o);let fd;
  try{
    assert.throws(()=>f.apply(o,p.digest,n=>{if(n==='membership-staged')fd=openSync(join(ws,'workspace.json'),'r');}),e=>e.code==='APPLY_INCOMPLETE'&&/manifest-replace, (EPERM|EACCES|EBUSY)/.test(e.message));
    locked(ws,true);assert.equal(read(ws,'workspace.json'),canonical(old));
    assert.equal(JSON.parse(read(ws,'.ud-lock','workspace.next.json')).members[0].projectId,'site');
  }finally{if(fd!==undefined)closeSync(fd);}
}));
test('Windows candidate external edit after staging is preserved, no blind overwrite',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws};
  const external=canonical(old)+'\n';
  assert.throws(()=>f.apply(o,f.plan(o).digest,n=>{if(n==='membership-staged')writeFileSync(join(ws,'workspace.json'),external);}),fails('PLAN_CHANGED'));
  locked(ws,true);assert.equal(read(ws,'workspace.json'),external);
}));
test('Windows changed stage cannot replace prior authority; archive and fresh registration recover complete project',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),o={command:'create',name:'site',profile:'static-web',workspace:ws},stage=join(ws,'.ud-lock','workspace.next.json');
  const altered=canonical({...old,workspaceId:'unexpected'});
  assert.throws(()=>f.apply(o,f.plan(o).digest,n=>{if(n==='membership-staged')writeFileSync(stage,altered);}),fails('PLAN_CHANGED'));
  locked(ws,true);assert.equal(read(ws,'workspace.json'),canonical(old));assert.equal(read(stage),altered);
  const site=join(ws,'projects','site'),descriptor=read(site,'project.json'),entry=read(site,'index.html');
  // Synchronous callback finished (no active writer); inspect and preserve,
  // then simulate documented manual archive action, not auto-unlock.
  assert.equal(inspect(site,true).code,'FILES_VALID');
  const journal=read(ws,'.ud-lock','operation.json'),archive=join(f.root,'recovery-archive');
  renameSync(join(ws,'.ud-lock'),archive);
  assert.equal(inspect(ws,true).data.recoveryPending,false);
  const reg={command:'register',name:'site',workspace:ws},p=f.plan(reg);
  assert.equal(f.apply(reg,p.digest).code,'APPLIED');
  assert.equal(read(site,'project.json'),descriptor);assert.equal(read(site,'index.html'),entry);
  assert.equal(read(archive,'operation.json'),journal);assert.equal(read(archive,'workspace.next.json'),altered);
  assert.deepEqual(JSON.parse(read(ws,'workspace.json')).members,[{projectId:'site',path:'projects/site'}]);
}));
test('Windows read-only manifest replacement denial retains authoritative bytes and stage',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),manifest=join(ws,'workspace.json'),o={command:'create',name:'site',profile:'static-web',workspace:ws};
  try{
    assert.throws(()=>f.apply(o,f.plan(o).digest,n=>{if(n==='membership-staged')chmodSync(manifest,0o444);}),e=>e.code==='APPLY_INCOMPLETE'&&/manifest-replace, (EPERM|EACCES|EBUSY)/.test(e.message));
    locked(ws,true);assert.equal(read(manifest),canonical(old));
  }finally{chmodSync(manifest,0o600);}
}));
test('Windows candidate registration committed then interrupted leaves correct membership and lock',windows,()=>withWindowsWriterFixture(f=>{
  const ws=init(f),site=prepared(ws),prior=read(site,'project.json'),o={command:'register',name:'existing',workspace:ws};
  assert.throws(()=>f.apply(o,f.plan(o).digest,n=>{if(n==='membership-committed')throw Error('fixture interruption');}),fails('APPLY_INCOMPLETE'));
  locked(ws,false);assert.equal(JSON.parse(read(ws,'workspace.json')).members[0].projectId,'existing');assert.equal(read(site,'project.json'),prior);
}));
test('Windows candidate partial init and export are preserved and never overwritten',windows,()=>withWindowsWriterFixture(f=>{
  const o={command:'init',name:'partial'};assert.throws(()=>f.apply(o,f.plan(o).digest,n=>{if(n==='directory-created')throw Error('fixture interruption');}),fails('APPLY_INCOMPLETE'));
  assert.deepEqual(readdirSync(join(f.root,'partial')),[]);assert.throws(()=>makePlan(o),fails('TARGET_EXISTS'));
  const ws=init(f),site=create(f,ws),dest=join(f.root,'delivery'),p=f.exportPlan(site,dest),before=read(site,'index.html');
  assert.throws(()=>f.export(site,dest,p.digest,n=>{if(n==='file:index.html')throw Error('fixture interruption');}),fails('APPLY_INCOMPLETE'));
  assert.equal(read(site,'index.html'),before);assert.equal(read(dest,'index.html'),before);assert.throws(()=>exportPlan(site,dest),fails('TARGET_EXISTS'));
}));
// Child exits abruptly without fixture finally. Parent only removes a verified
// direct, freshly minted fixture child under the canonical OS temp root.
for(const mode of [false,'batched'])for(const phase of ['membership-staged','membership-committed']){
  test('Windows actual writer abrupt process exit at '+phase+' ('+mode+')',windows,()=>{
    const moduleURL=new URL('../src/workspace.ts',import.meta.url).href;
    const code=`import { withWindowsWriterFixture,makePlan } from ${JSON.stringify(moduleURL)};import {writeSync} from 'node:fs';import {join} from 'node:path';withWindowsWriterFixture(f=>{writeSync(1,f.root+'\\n');const init={command:'init',name:'workspace'};f.apply(init,f.plan(init).digest);const o={command:'create',name:'site',profile:'static-web',workspace:join(f.root,'workspace')};f.apply(o,f.plan(o).digest,n=>{if(n===${JSON.stringify(phase)})process.exit(93)});},{nativePreflight:${JSON.stringify(mode)}});`;
    const child=spawnSync(process.execPath,['--input-type=module','--eval',code],{encoding:'utf8',timeout:30000});
    assert.ifError(child.error);
    const root=child.stdout.trim();
    assert.equal(dirname(root).toLowerCase(),realpathSync(tmpdir()).toLowerCase());assert.match(basename(root),/^ud-win-candidate-[A-Za-z0-9]{6}$/);
    try{
      assert.equal(child.status,93,child.stderr);
      const ws=join(root,'workspace');locked(ws,phase==='membership-staged');
      assert.equal(JSON.parse(read(ws,'workspace.json')).members.length,phase==='membership-committed'?1:0);
      assert.equal(existsSync(join(ws,'projects','site','index.html')),true);
    }finally{rmSync(root,{recursive:true,force:true});}
  });
}

test('Windows candidate fixture writer cannot be reused after callback returns',windows,()=>{
  const retained=withWindowsWriterFixture(f=>({writer:f.writer,root:f.root}));
  assert.equal(existsSync(retained.root),false);
  assert.throws(()=>retained.writer.createDirectory(join(retained.root,'late')),fails('FIXTURE_CLOSED'));
});
