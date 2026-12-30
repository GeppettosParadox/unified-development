import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readdirSync, readFileSync, symlinkSync, mkdirSync, existsSync, unlinkSync, rmdirSync, renameSync, linkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync, spawn } from 'node:child_process';
import { makePlan, applyPlan } from '../src/workspace.ts';
const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const run=(cwd,...args)=>spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:5000});
const j=(r,exit,code)=>{assert.equal(r.status,exit,r.stderr||r.stdout);const x=JSON.parse(r.stdout);assert.equal(x.code,code);return x.data;};
const temp=()=>mkdtempSync(join(tmpdir(),'ud-m1-'));
const withRoot=fn=>{const root=temp();try{fn(root);}finally{rmSync(root,{recursive:true,force:true});}};
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const plan=(root,args)=>j(run(root,...args,'--plan','--json'),0,'PLAN_ONLY');
const apply=(root,args,d)=>j(run(root,...args,'--apply','--digest',d,'--json'),0,'APPLIED');
const init=root=>{const a=['init','demo'];apply(root,a,plan(root,a).digest);return join(root,'demo');};
const managed=(ws,name='site')=>['create',name,'--profile','static-web','--workspace',ws];
const members=ws=>read(join(ws,'workspace.json')).members;
const linux={skip:process.platform!=='linux'};
test('init reviewed apply, fresh workspace and projects',linux,()=>withRoot(root=>{
  const p=plan(root,['init','demo']);assert.deepEqual(readdirSync(root),[]);
  assert.equal(p.target,join(root,'demo'));apply(root,['init','demo'],p.digest);
  assert.deepEqual(readdirSync(join(root,'demo')).sort(),['projects','workspace.json']);
  assert.deepEqual(members(join(root,'demo')),[]);
  j(run(root,'validate',join(root,'demo'),'--check-files','--json'),0,'FILES_VALID');
}));
test('standalone static generation and independent copy',linux,()=>withRoot(root=>{
  const args=['create','site','--profile','static-web'];apply(root,args,plan(root,args).digest);
  const site=join(root,'site');assert.equal(read(join(site,'project.json')).mode,'prototype');
  assert.match(readFileSync(join(site,'index.html'),'utf8'),/<!doctype html>/);
  renameSync(site,join(root,'relocated'));j(run(root,'validate',join(root,'relocated'),'--check-files','--json'),0,'FILES_VALID');
}));
test('managed create and explicit membership; draft mode',linux,()=>withRoot(root=>{
  const ws=init(root),a=[...managed(ws),'--mode','draft'];const p=plan(root,a);
  assert.deepEqual(members(ws),[]);assert.deepEqual(readdirSync(join(ws,'projects')),[]);
  assert.ok(p.memberUpdate.content.includes('projects/site'));
  apply(root,a,p.digest);assert.deepEqual(members(ws),[{projectId:'site',path:'projects/site'}]);
  assert.equal(read(join(ws,'projects/site/project.json')).mode,'draft');assert.ok(!existsSync(join(ws,'.ud-lock')));
  const b=managed(ws,'other');apply(root,b,plan(root,b).digest);
  assert.deepEqual(members(ws).map(m=>m.projectId),['other','site']);
  j(run(root,'validate',ws,'--check-files','--json'),0,'FILES_VALID');
}));
test('stale digest and wrong scope refuse',linux,()=>withRoot(root=>{
  const a=['init','demo'];const p=plan(root,a);
  j(run(root,'init','other','--apply','--digest',p.digest,'--json'),1,'PLAN_CHANGED');assert.deepEqual(readdirSync(root),[]);
  const second=join(root,'other-parent');mkdirSync(second);
  j(run(second,...a,'--apply','--digest',p.digest,'--json'),1,'PLAN_CHANGED');assert.deepEqual(readdirSync(second),[]);
}));
test('changed parent identity refuses reviewed plan',linux,()=>withRoot(root=>{
  const parent=join(root,'parent');mkdirSync(parent);const p=plan(parent,['init','demo']);
  renameSync(parent,join(root,'old-parent'));mkdirSync(parent);
  j(run(parent,'init','demo','--apply','--digest',p.digest,'--json'),1,'PLAN_CHANGED');assert.deepEqual(readdirSync(parent),[]);
}));
test('collision and case aliases preserved',linux,()=>withRoot(root=>{
  const a=['create','site','--profile','static-web'];const p=plan(root,a);mkdirSync(join(root,'Site'));writeFileSync(join(root,'Site','sentinel'),'keep');
  j(run(root,...a,'--apply','--digest',p.digest,'--json'),1,'TARGET_EXISTS');assert.equal(readFileSync(join(root,'Site','sentinel'),'utf8'),'keep');
}));
test('workspace drift denies stale managed plan',linux,()=>withRoot(root=>{
  const ws=init(root),a=managed(ws),p=plan(root,a);const f=join(ws,'workspace.json');writeFileSync(f,readFileSync(f,'utf8')+'\n');
  j(run(root,...a,'--apply','--digest',p.digest,'--json'),1,'PLAN_CHANGED');assert.deepEqual(readdirSync(join(ws,'projects')),[]);
}));
test('existing lock blocks apply and is reported',linux,()=>withRoot(root=>{
  const ws=init(root),a=managed(ws),p=plan(root,a);mkdirSync(join(ws,'.ud-lock'));
  j(run(root,...a,'--apply','--digest',p.digest,'--json'),1,'WORKSPACE_LOCKED');
  assert.equal(j(run(root,'status',ws,'--json'),0,'METADATA_VALID').recoveryPending,true);
  assert.deepEqual(members(ws),[]);
}));
test('workspace symlink ancestor rejected, external unchanged',linux,()=>withRoot(root=>{
  const ws=init(root),link=join(root,'alias');symlinkSync(ws,link);
  j(run(root,...managed(link),'--plan','--json'),1,'PATH_UNSAFE');assert.deepEqual(members(ws),[]);
}));
test('projects root symlink rejected',linux,()=>withRoot(root=>{
  const ws=init(root),outside=join(root,'outside');mkdirSync(outside);rmdirSync(join(ws,'projects'));symlinkSync(outside,join(ws,'projects'));
  j(run(root,...managed(ws),'--plan','--json'),1,'PATH_UNSAFE');assert.deepEqual(readdirSync(outside),[]);
}));
test('hardlinked descriptor rejected',linux,()=>withRoot(root=>{
  const ws=init(root);linkSync(join(ws,'workspace.json'),join(root,'alias.json'));
  j(run(root,...managed(ws),'--plan','--json'),1,'DESCRIPTOR_UNSAFE');assert.deepEqual(members(ws),[]);
}));
test('production creation rejected',()=>withRoot(root=>{j(run(root,'create','site','--profile','static-web','--mode','production','--plan','--json'),1,'MODE_UNSUPPORTED');assert.deepEqual(readdirSync(root),[]);}));
test('file validation catches missing entry and identity drift',linux,()=>withRoot(root=>{
  const ws=init(root),a=managed(ws);apply(root,a,plan(root,a).digest);const site=join(ws,'projects/site');
  unlinkSync(join(site,'index.html'));j(run(root,'validate',ws,'--check-files','--json'),1,'ROLE_MISSING');
  writeFileSync(join(site,'index.html'),'x');const p=join(site,'project.json');writeFileSync(p,JSON.stringify({...read(p),projectId:'wrong'}));
  j(run(root,'validate',ws,'--check-files','--json'),1,'MEMBER_ID_MISMATCH');
}));
test('injected failure before descriptor leaves partial not registered',linux,()=>withRoot(root=>{
 const ws=init(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=makePlan(o);
 assert.throws(()=>applyPlan(o,p.digest,n=>{if(n==='file:index.html')throw Error('injected');}),e=>e.code==='APPLY_INCOMPLETE');
 assert.deepEqual(members(ws),[]);assert.ok(existsSync(join(ws,'projects/site/index.html')));assert.ok(!existsSync(join(ws,'projects/site/project.json')));
 assert.ok(existsSync(join(ws,'.ud-lock/operation.json')));
 j(run(root,'register','site','--workspace',ws,'--plan','--json'),3,'IO_ERROR');
}));
test('injected failure after complete tree enables explicit registration',linux,()=>withRoot(root=>{
 const ws=init(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=makePlan(o);
 assert.throws(()=>applyPlan(o,p.digest,n=>{if(n==='project-ready')throw Error('injected');}),e=>e.code==='APPLY_INCOMPLETE');
 assert.deepEqual(members(ws),[]);const site=join(ws,'projects/site'),original=readFileSync(join(site,'index.html'));
 // Simulate documented operator action after verifying no writer is alive and inspecting journal.
 unlinkSync(join(ws,'.ud-lock/operation.json'));rmdirSync(join(ws,'.ud-lock'));
 const a=['register','site','--workspace',ws];apply(root,a,plan(root,a).digest);
 assert.deepEqual(members(ws),[{projectId:'site',path:'projects/site'}]);assert.deepEqual(readFileSync(join(site,'index.html')),original);
}));
test('injected failure at manifest stage preserves old authority',linux,()=>withRoot(root=>{
 const ws=init(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=makePlan(o);
 assert.throws(()=>applyPlan(o,p.digest,n=>{if(n==='membership-staged')throw Error('injected');}),e=>e.code==='APPLY_INCOMPLETE');
 assert.deepEqual(members(ws),[]);assert.ok(existsSync(join(ws,'.ud-lock/workspace.next.json')));
}));
test('changed staged bytes cannot replace prior authority and remain for manual recovery',linux,()=>withRoot(root=>{
 const ws=init(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=makePlan(o);
 const manifest=join(ws,'workspace.json'),stage=join(ws,'.ud-lock','workspace.next.json'),before=readFileSync(manifest);
 const altered='{"manifestVersion":1,"workspaceId":"different","projectsRoot":"projects","members":[]}';
 assert.throws(()=>applyPlan(o,p.digest,n=>{if(n==='membership-staged')writeFileSync(stage,altered);}),e=>e.code==='PLAN_CHANGED');
 assert.deepEqual(readFileSync(manifest),before);assert.equal(readFileSync(stage,'utf8'),altered);assert.ok(existsSync(join(ws,'.ud-lock','operation.json')));
}));
test('injected failure after commit preserves consistent membership',linux,()=>withRoot(root=>{
 const ws=init(root),o={command:'create',name:'site',profile:'static-web',workspace:ws},p=makePlan(o);
 assert.throws(()=>applyPlan(o,p.digest,n=>{if(n==='membership-committed')throw Error('injected');}),e=>e.code==='APPLY_INCOMPLETE');
 assert.equal(members(ws)[0].projectId,'site');assert.ok(existsSync(join(ws,'.ud-lock/operation.json')));
 j(run(root,'validate',ws,'--check-files','--json'),0,'FILES_VALID');
}));
test('register stale descriptor rejected without mutation',linux,()=>withRoot(root=>{
 const ws=init(root),parent=join(ws,'projects'),args=['create','site','--profile','static-web'];apply(parent,args,plan(parent,args).digest);
 const a=['register','site','--workspace',ws],p=plan(root,a),file=join(parent,'site/project.json');writeFileSync(file,readFileSync(file,'utf8')+'\n');
 j(run(root,...a,'--apply','--digest',p.digest,'--json'),1,'PLAN_CHANGED');assert.deepEqual(members(ws),[]);
}));
test('concurrent reviewed plans: only one commits',linux,async()=>{
 const root=temp();try{
 const ws=init(root),a=managed(ws,'one'),b=managed(ws,'two'),pa=plan(root,a),pb=plan(root,b);
 const execute=(args,d)=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,[cli,...args,'--apply','--digest',d,'--json'],{cwd:root});let out='';child.stdout.on('data',c=>out+=c);child.on('error',reject);child.on('close',status=>resolve({status,out}));});
 const results=await Promise.all([execute(a,pa.digest),execute(b,pb.digest)]);
 assert.equal(results.filter(r=>r.status===0).length,1);assert.equal(results.filter(r=>r.status===1).length,1);
 assert.equal(members(ws).length,1);assert.equal(readdirSync(join(ws,'projects')).length,1);assert.equal(existsSync(join(ws,'.ud-lock')),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
