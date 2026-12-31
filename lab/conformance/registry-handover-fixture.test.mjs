import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {mintAuthority,reviewFixture} from './approval-fixture.mjs';
import {mintTaskRoot,seedEmptyRegistry,planRegistryFixture,applyRegistryFixture} from './registry-handover-fixture.mjs';
import {trustedRegistry} from '../../projects/development-ecosystem/cli/src/contract-pins.ts';
const schema=readFileSync(new URL('../fixtures/customer.schema.json',import.meta.url));
const code=x=>e=>e?.code===x;
const linux=(name,fn)=>test(name,{skip:process.platform!=='linux'},fn);
const actors={requester:'fixture-agent',reviewer:'fixture-reviewer'};
function fixture(fn){
 const scope=mintTaskRoot(),authority=mintAuthority(),ws=join(scope.path,'workspace');
 try{
  mkdirSync(join(ws,'projects'),{recursive:true});writeFileSync(join(ws,'workspace.json'),JSON.stringify({manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]}));
  const digest=seedEmptyRegistry(scope);return fn({scope,authority,ws,digest,reg:join(ws,'contract-registry')});
 }finally{rmSync(scope.path,{recursive:true,force:true});rmSync(authority.path,{recursive:true,force:true});}
}
const plan=(f,ver='1.0.0',bytes=schema,digest=f.digest)=>planRegistryFixture(f.scope,digest,'customer',ver,bytes);
const issue=(f,p)=>reviewFixture(f.authority,f.scope,p,actors);
const apply=(f,p,approval,ver='1.0.0',bytes=schema,digest=f.digest,cp)=>applyRegistryFixture(f.scope,f.authority,actors.requester,approval,digest,'customer',ver,bytes,p.digest,cp);
test('registry fixture not available on non-Linux',{skip:process.platform==='linux'},()=>assert.throws(mintTaskRoot,code('PLATFORM_UNVERIFIED')));
linux('reviewed Node-only append of two exact versions, old bytes and digest retained; no implicit trust refresh',()=>fixture(f=>{
 const p=plan(f),a=issue(f,p);assert.deepEqual(plan(f),p);assert.equal(existsSync(p.target),false);
 const out=apply(f,p,a);assert.equal(out.code,'FIXTURE_PUBLISHED');assert.deepEqual(readFileSync(join(p.target,'schema.json')),schema);
 assert.throws(()=>plan(f),code('REGISTRY_BASELINE_CHANGED'));
 assert.throws(()=>plan(f,'1.0.0',schema,out.registrySha256),code('REGISTRY_ALREADY_PUBLISHED'));
 const nextBytes=Buffer.concat([schema,Buffer.from('\n')]);const q=plan(f,'1.0.1',nextBytes,out.registrySha256);
 const next=apply(f,q,issue(f,q),'1.0.1',nextBytes,out.registrySha256);
 assert.equal(trustedRegistry(f.ws,next.registrySha256).pins.length,2);
 assert.deepEqual(readFileSync(join(p.target,'schema.json')),schema);assert.deepEqual(readFileSync(join(q.target,'schema.json')),nextBytes);
}));
linux('invalid schema, wrong approval, unindexed directory and stale review refuse before target or lock',()=>fixture(f=>{
 const p=plan(f),a=issue(f,p);
 assert.throws(()=>apply(f,p,null),code('APPROVAL_REQUIRED'));
 const q=plan(f,'1.0.1');assert.throws(()=>apply(f,q,a,'1.0.1'),code('APPROVAL_MISMATCH'));
 assert.throws(()=>apply(f,p,a,'1.0.0',Buffer.concat([schema,Buffer.from('\n')])),code('REGISTRY_PLAN_CHANGED'));
 assert.throws(()=>plan(f,'1.0.1',Buffer.from('{}')),e=>e.code?.startsWith('SCHEMA_'));
 mkdirSync(join(f.reg,'contracts','rogue'));assert.throws(()=>plan(f),code('REGISTRY_CLOSURE'));rmSync(join(f.reg,'contracts','rogue'),{recursive:true});
 assert.equal(existsSync(p.target),false);assert.equal(existsSync(join(f.ws,'.ud-lock')),false);
 assert.equal(apply(f,p,a).code,'FIXTURE_PUBLISHED');
}));
linux('staged tamper retains old authority, journal, stage and new target; retry refuses lock',()=>fixture(f=>{
 const p=plan(f),a=issue(f,p),old=readFileSync(join(f.reg,'registry.json'));
 assert.throws(()=>apply(f,p,a,'1.0.0',schema,f.digest,phase=>{
  if(phase==='registry-staged')writeFileSync(join(p.target,'schema.json'),Buffer.concat([schema,Buffer.from('\n')]));
 }),code('REGISTRY_PLAN_CHANGED'));
 assert.deepEqual(readFileSync(join(f.reg,'registry.json')),old);
 for(const file of ['operation.json','registry.next.json'])assert.equal(existsSync(join(f.ws,'.ud-lock',file)),true);
 assert.throws(()=>plan(f),code('WORKSPACE_LOCKED'));
}));
linux('post-commit interruption preserves new authority and lock; no automatic retry',()=>fixture(f=>{
 const p=plan(f),a=issue(f,p);
 assert.throws(()=>apply(f,p,a,'1.0.0',schema,f.digest,phase=>{if(phase==='registry-committed')throw new Error('injected interruption');}),/injected interruption/);
 assert.equal(trustedRegistry(f.ws,p.governance.nextRegistryDigest,true).pins.length,1);
 assert.equal(existsSync(join(f.ws,'.ud-lock','operation.json')),true);
 assert.throws(()=>plan(f),code('WORKSPACE_LOCKED'));
}));

linux('workspace lock denies a second reviewed publication; fresh stale prior anchor is refused',()=>fixture(f=>{
 const p=plan(f),q=plan(f,'1.0.1'),a=issue(f,p),b=issue(f,q);
 const result=apply(f,p,a,'1.0.0',schema,f.digest,phase=>{
  if(phase==='journal-durable')assert.throws(()=>apply(f,q,b,'1.0.1'),code('WORKSPACE_LOCKED'));
 });
 assert.throws(()=>apply(f,q,b,'1.0.1'),code('REGISTRY_BASELINE_CHANGED'));
 assert.equal(existsSync(q.target),false);assert.equal(trustedRegistry(f.ws,result.registrySha256).pins.length,1);
}));
