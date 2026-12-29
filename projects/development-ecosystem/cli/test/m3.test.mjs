import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, symlinkSync, linkSync, lstatSync, realpathSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const moduleURL=new URL('../src/workspace.ts',import.meta.url).href;
const run=(root,args)=>spawnSync(process.execPath,[cli,...args,'--json'],{cwd:root,encoding:'utf8',timeout:15000});
function response(root,args,exit=0,code='PLAN_ONLY'){
  const r=run(root,args);
  assert.equal(r.status,exit,r.error?.message||r.stderr||r.stdout);
  const x=JSON.parse(r.stdout);
  assert.equal(x.exit,exit);assert.equal(x.code,code);
  return x;
}
const withRoot=fn=>{const root=mkdtempSync(join(realpathSync(tmpdir()),'ud-m3-'));try{fn(root);}finally{rmSync(root,{recursive:true,force:true});}};
const descriptor=(projectId='site')=>({manifestVersion:1,projectId,profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]});
const workspace=(root)=>{
  const ws=join(root,'workspace');mkdirSync(ws);mkdirSync(join(ws,'projects'));
  writeFileSync(join(ws,'workspace.json'),JSON.stringify({manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]}));
  return ws;
};
const project=(parent,name='site',projectId='site')=>{
  const p=join(parent,name);mkdirSync(p);
  writeFileSync(join(p,'project.json'),JSON.stringify(descriptor(projectId)));
  writeFileSync(join(p,'index.html'),'<!doctype html><title>fixture</title>');
  return p;
};
// Snapshot actual names and bytes of disposable regular files, not timestamps.
function snapshot(dir){
  return Object.fromEntries(readdirSync(dir).sort().map(n=>{
    const p=join(dir,n),st=lstatSync(p);
    return [n,st.isDirectory()?snapshot(p):readFileSync(p).toString('base64')];
  }));
}
test('M3: all four read-only plans operate on manually authored fixtures',()=>withRoot(root=>{
  const ws=workspace(root),site=project(join(ws,'projects')),before=snapshot(root);
  const operations=[['init','other'],['create','new-site','--profile','react-ts','--workspace',ws],
    ['register','site','--workspace',ws],['export',site,'--to',join(root,'delivery')]];
  for(const args of operations){
    const p=response(root,[...args,'--plan']).data;
    assert.equal(p.writes,0);assert.equal(p.applySupported,process.platform==='linux');
    assert.match(p.digest,/^[0-9a-f]{64}$/);
    assert.deepEqual(response(root,[...args,'--plan']).data,p);
    if(process.platform!=='linux')response(root,[...args,'--apply','--digest',p.digest],1,'PLATFORM_UNVERIFIED');
    assert.deepEqual(snapshot(root),before);
  }
  response(root,['validate',site,'--check-files'],0,'FILES_VALID');
}));
test('M3: case-alias registration refuses noncanonical spelling, even on case-insensitive hosts',()=>withRoot(root=>{
  const ws=workspace(root);project(join(ws,'projects'),'Site');const before=snapshot(root);
  response(root,['register','site','--workspace',ws,'--plan'],1,'TARGET_COLLISION');
  response(root,['create','site','--profile','static-web','--workspace',ws,'--plan'],1,'TARGET_EXISTS');
  assert.deepEqual(snapshot(root),before);
}));
test('M3: portable descriptor path restrictions fail closed',()=>withRoot(root=>{
  const site=project(root),file=join(site,'project.json');
  for(const entry of ['CON.html','a/PRN.html','AUX.html','NUL.html','COM1.html','LPT9.html','dir./index.html','dir /index.html','index.html:stream','../index.html','a\\index.html']){
    writeFileSync(file,JSON.stringify({...descriptor(),roles:{entry}}));const before=snapshot(root);
    response(root,['validate',site,'--check-files'],1,'ROLE_PATH');
    assert.deepEqual(snapshot(root),before);
  }
}));
test('M3: directory junction/symlink ancestry is refused for plan and inspection',()=>withRoot(root=>{
  const ws=workspace(root),site=project(join(ws,'projects')),before=snapshot(root),alias=join(root,'alias');
  symlinkSync(ws,alias,process.platform==='win32'?'junction':'dir');
  response(root,['create','new-site','--profile','static-web','--workspace',alias,'--plan'],1,'PATH_UNSAFE');
  response(root,['validate',join(alias,'projects','site'),'--check-files'],1,'PATH_UNSAFE');
  response(root,['export',site,'--to',join(alias,'copy'),'--plan'],1,'PATH_UNSAFE');
  // Unlink only this test-created directory link, never its target.
  unlinkSync(alias);
  assert.deepEqual(snapshot(root),before);
}));
test('M3: hardlinked workspace descriptor is rejected without mutation',()=>withRoot(root=>{
  const ws=workspace(root);linkSync(join(ws,'workspace.json'),join(root,'hard.json'));const before=snapshot(root);
  response(root,['status',ws],1,'DESCRIPTOR_UNSAFE');
  response(root,['create','site','--profile','static-web','--workspace',ws,'--plan'],1,'DESCRIPTOR_UNSAFE');
  assert.deepEqual(snapshot(root),before);
}));
test('M3: export refuses source descendants with native path comparison',()=>withRoot(root=>{
  const site=project(root),before=snapshot(root);
  response(root,['export',site,'--to',join(site,'copy'),'--plan'],1,'EXPORT_SCOPE');
  if(process.platform==='win32'){
    // Explicitly use a case-variant existing source path on Windows.
    response(root,['export',site,'--to',join(root,'SITE','copy'),'--plan'],1,'EXPORT_SCOPE');
  }
  assert.deepEqual(snapshot(root),before);
}));
test('M3: locked workspace status warns without changing journal, staging or authoritative bytes',()=>withRoot(root=>{
  const ws=workspace(root);project(join(ws,'projects'));const lock=join(ws,'.ud-lock');mkdirSync(lock);
  writeFileSync(join(lock,'operation.json'),'synthetic interrupted operation');
  writeFileSync(join(lock,'workspace.next.json'),'synthetic staged bytes');
  const before=snapshot(root);
  const report=response(root,['status',ws,'--check-files'],0,'FILES_VALID');
  assert.equal(report.data.recoveryPending,true);assert.match(report.detail,/recover manually/);
  assert.deepEqual(report.data.descriptor.members,[]);assert.deepEqual(snapshot(root),before);
}));
for(const phase of ['membership-staged','membership-committed']){
  test('M3: abrupt child exit at '+phase+' preserves manual recovery evidence',{skip:process.platform!=='linux'},()=>withRoot(root=>{
    const ws=workspace(root),args=['create','site','--profile','static-web','--workspace',ws];
    const p=response(root,[...args,'--plan']).data;
    const code=`import { applyPlan } from ${JSON.stringify(moduleURL)};applyPlan(${JSON.stringify({command:'create',name:'site',profile:'static-web',workspace:ws})},${JSON.stringify(p.digest)},n=>{if(n===${JSON.stringify(phase)})process.exit(93)});`;
    const child=spawnSync(process.execPath,['--input-type=module','--eval',code],{cwd:root,encoding:'utf8',timeout:15000});
    assert.equal(child.status,93,child.stderr);
    const before=snapshot(root),report=response(root,['status',ws,'--check-files'],0,'FILES_VALID');
    assert.equal(report.data.recoveryPending,true);
    assert.equal(report.data.descriptor.members.length,phase==='membership-committed'?1:0);
    assert.ok(before.workspace['.ud-lock']['operation.json']);
    assert.equal(Object.hasOwn(before.workspace['.ud-lock'],'workspace.next.json'),phase==='membership-staged');
    // A different reviewed operation must still fail on the retained lock.
    const other=['create','other','--profile','static-web','--workspace',ws];
    const next=response(root,[...other,'--plan']).data;
    response(root,[...other,'--apply','--digest',next.digest],1,'WORKSPACE_LOCKED');
    assert.deepEqual(snapshot(root),before);
  }));
}
