import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,realpathSync,rmSync,readdirSync,readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {checkReviewedPlan,checkPlanVersion} from '../src/plan-versions.ts';

const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const withRoot=fn=>{const r=mkdtempSync(join(realpathSync(tmpdir()),'ud-plan-version-'));try{fn(r);}finally{rmSync(r,{recursive:true,force:true});}};
const run=(r,args)=>spawnSync(process.execPath,[cli,...args,'--json'],{cwd:r,encoding:'utf8',timeout:15000});
function result(r,args,exit,code){
  const child=run(r,args);assert.equal(child.status,exit,child.stderr||child.stdout||child.error?.message);
  const x=JSON.parse(child.stdout);assert.equal(x.code,code);assert.equal(x.exit,exit);return x;
}
const hash=payload=>createHash('sha256').update(JSON.stringify(payload,null,2)+'\n').digest('hex');
const snapshot=r=>Object.fromEntries(readdirSync(r).sort().map(n=>{const p=join(r,n);return [n,lstatSync(p).isDirectory()?snapshot(p):readFileSync(p).toString('base64')];}));
function setup(r){
  const ws=join(r,'workspace'),site=join(ws,'projects','site');mkdirSync(site,{recursive:true});
  writeFileSync(join(ws,'workspace.json'),JSON.stringify({manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]}));
  writeFileSync(join(site,'project.json'),JSON.stringify({manifestVersion:1,projectId:'site',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}));
  writeFileSync(join(site,'index.html'),'<title>fixture</title>');
  return [['init','other'],['create','new-site','--profile','react-ts','--workspace',ws],['register','site','--workspace',ws],['export',site,'--to',join(r,'delivery')]];
}
// Independent reconstruction of the immediate predecessor using Node's actual
// default numeric stat rather than the candidate's bigint conversion.
function oldDigest(plan){
  const {digest,...p}=plan;
  p.version--;
  for(const field of ['parent','workspace','source'])if(p[field]&&plan.operation==='init'){
    const {path}=p[field],stat=lstatSync(path);p[field]={path,dev:stat.dev,ino:stat.ino};
  }
  return hash(p);
}
test('all four public plan versions use exact native decimal identities and deterministic digests',()=>withRoot(r=>{
  const ops=setup(r),before=snapshot(r);
  for(const args of ops){
    const p=result(r,[...args,'--plan'],0,'PLAN_ONLY').data;
    assert.equal(p.version,['create','register'].includes(args[0])?4:3);
    const {digest,...payload}=p;assert.equal(digest,hash(payload));
    for(const field of ['parent','workspace','source'])if(p[field]){
      const st=lstatSync(p[field].path,{bigint:true});
      assert.equal(p[field].dev,st.dev.toString());assert.equal(p[field].ino,st.ino.toString());
    }
    assert.notEqual(oldDigest(p),p.digest);assert.deepEqual(result(r,[...args,'--plan'],0,'PLAN_ONLY').data,p);
  }
  assert.deepEqual(snapshot(r),before);
}));
test('explicit retired and unknown versions reject all operations before any write, on every host',()=>withRoot(r=>{
  const ops=setup(r),before=snapshot(r);
  for(const args of ops){
    const p=result(r,[...args,'--plan'],0,'PLAN_ONLY').data;
    const old=oldDigest(p);
    const retired=result(r,[...args,'--apply','--plan-version',String(p.version-1),'--digest',old],1,'PLAN_REGENERATION_REQUIRED');
    assert.match(retired.detail,/run --plan again/);
    // Even a CURRENT digest cannot bypass the declared retired version.
    result(r,[...args,'--apply','--plan-version','1','--digest',p.digest],1,'PLAN_REGENERATION_REQUIRED');
    result(r,[...args,'--apply','--plan-version',String(p.version+1),'--digest',p.digest],1,'PLAN_VERSION_UNSUPPORTED');
    if(process.platform!=='linux')result(r,[...args,'--apply','--plan-version',String(p.version),'--digest',p.digest],1,'PLATFORM_UNVERIFIED');
    assert.deepEqual(snapshot(r),before);
  }
}));
test('digest-only immediate predecessors are refused before locks or targets, even when mislabeled current',{skip:process.platform!=='linux'},()=>withRoot(r=>{
  const ops=setup(r),before=snapshot(r);
  for(const args of ops){
    const p=result(r,[...args,'--plan'],0,'PLAN_ONLY').data;
    const old=oldDigest(p);
    result(r,[...args,'--apply','--digest',old],1,'PLAN_REGENERATION_REQUIRED');
    result(r,[...args,'--apply','--plan-version',String(p.version),'--digest',old],1,'PLAN_REGENERATION_REQUIRED');
    result(r,[...args,'--apply','--digest','0'.repeat(64)],1,'PLAN_CHANGED');
    assert.deepEqual(snapshot(r),before);
  }
}));
test('current version and regenerated digest apply on Linux; original descriptors remain version 1',{skip:process.platform!=='linux'},()=>withRoot(r=>{
  const ops=setup(r);
  for(const args of ops){
    const p=result(r,[...args,'--plan'],0,'PLAN_ONLY').data;
    result(r,[...args,'--apply','--plan-version',String(p.version),'--digest',p.digest],0,args[0]==='export'?'EXPORTED':'APPLIED');
  }
  assert.equal(JSON.parse(readFileSync(join(r,'workspace','workspace.json'))).manifestVersion,1);
  assert.equal(JSON.parse(readFileSync(join(r,'delivery','project.json'))).manifestVersion,1);
}));
test('malformed, duplicate and plan-only version flags fail usage',()=>withRoot(r=>{
  const digest='0'.repeat(64);
  for(const v of ['0','-1','01','2.0','1e2','9007199254740992']){
    assert.equal(run(r,['init','site','--apply','--digest',digest,'--plan-version',v]).status,2);
  }
  assert.equal(run(r,['init','site','--plan','--plan-version','3']).status,2);
  assert.equal(run(r,['init','site','--apply','--digest',digest,'--plan-version','3','--plan-version','3']).status,2);
  assert.deepEqual(readdirSync(r),[]);
}));
test('adjacent unsafe integer identities produce distinct current digests and cannot authorize via retired fingerprint',()=>{
  const make=ino=>{const payload={version:3,operation:'init',target:'fixture',parent:{path:'fixture-parent',dev:'1',ino},workspace:null};return {...payload,digest:hash(payload)};};
  const a=make('9007199254740992'),b=make('9007199254740993');
  assert.notEqual(a.digest,b.digest);
  const {digest,...payload}=a;
  const old=hash({...payload,version:2,parent:{path:payload.parent.path,dev:1,ino:9007199254740992}});
  for(const p of [a,b]){
    checkReviewedPlan(p,p.digest);
    assert.throws(()=>checkReviewedPlan(p,old),e=>e.code==='PLAN_REGENERATION_REQUIRED');
  }
  assert.throws(()=>checkReviewedPlan(b,a.digest),e=>e.code==='PLAN_CHANGED');
  assert.throws(()=>checkPlanVersion('export',4),e=>e.code==='PLAN_VERSION_UNSUPPORTED');
});
