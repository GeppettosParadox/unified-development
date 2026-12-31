// Actual process-death lab, never receives a path from the public CLI or runs real recovery.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,rmSync,existsSync,writeSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mintAuthority,reviewFixture,claimFixture} from './approval-fixture.mjs';
import {mintTaskRoot,seedEmptyRegistry,planRegistryFixture,applyRegistryFixture} from './registry-handover-fixture.mjs';
import {trustedRegistry} from '../../projects/development-ecosystem/cli/src/contract-pins.ts';
const schema=readFileSync(new URL('../fixtures/customer.schema.json',import.meta.url));
const actors={requester:'fixture-agent',reviewer:'fixture-reviewer'};
const phases=['journal-durable','registry-staged','registry-committed'];
const code=x=>e=>e?.code===x;
const self=fileURLToPath(import.meta.url);
if(process.argv[2]==='--handover-kill-child'&&typeof process.send==='function'){
 process.once('message',m=>{
  if(!phases.includes(m.phase))process.exit(2);
  try{
   applyRegistryFixture(m.scope,m.authority,actors.requester,m.approval,m.digest,'customer','1.0.0',schema,m.plan.digest,phase=>{
    if(phase===m.phase){writeSync(1,'KILL:'+phase+'\n');process.kill(process.pid,'SIGKILL');}
   });
   // Reaching normal completion instead of a signal is a test failure.
   process.exit(3);
  }catch{process.exit(4);}
 });
}else{
 function make(){
  const scope=mintTaskRoot(),authority=mintAuthority(),ws=join(scope.path,'workspace');
  mkdirSync(join(ws,'projects'),{recursive:true});writeFileSync(join(ws,'workspace.json'),JSON.stringify({manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]}));
  const digest=seedEmptyRegistry(scope),plan=planRegistryFixture(scope,digest,'customer','1.0.0',schema),approval=reviewFixture(authority,scope,plan,actors);
  return {scope,authority,ws,digest,plan,approval};
 }
 function cleanup(f){rmSync(f.scope.path,{recursive:true,force:true});rmSync(f.authority.path,{recursive:true,force:true});}
 const killAt=(f,phase)=>new Promise((resolve,reject)=>{
  const child=fork(self,['--handover-kill-child'],{stdio:['ignore','pipe','pipe','ipc']});
  let output='';child.stdout.on('data',b=>{output+=b.toString('utf8');});
  const timeout=setTimeout(()=>{child.kill();reject(new Error('handover child timeout'));},15000);
  child.once('error',e=>{clearTimeout(timeout);reject(e);});
  child.once('close',(status,signal)=>{clearTimeout(timeout);resolve({status,signal,output});});
  child.send({...f,phase});
 });
 for(const phase of phases)test('actual abrupt publisher death at '+phase,{skip:process.platform!=='linux'},async()=>{
  const f=make(),index=join(f.ws,'contract-registry','registry.json'),before=readFileSync(index),lock=join(f.ws,'.ud-lock');
  try{
   const result=await killAt(f,phase);
   assert.equal(result.signal,'SIGKILL');assert.match(result.output,new RegExp('KILL:'+phase));
   assert.equal(existsSync(join(lock,'operation.json')),true);
   const prior=phase!=='registry-committed';
   if(prior)assert.deepEqual(readFileSync(index),before);
   else assert.equal(trustedRegistry(f.ws,f.plan.governance.nextRegistryDigest,true).pins.length,1);
   if(phase==='registry-staged')assert.equal(existsSync(join(lock,'registry.next.json')),true);
   assert.throws(()=>planRegistryFixture(f.scope,f.digest,'customer','1.0.1',schema),code('WORKSPACE_LOCKED'));
   assert.throws(()=>claimFixture(f.authority,f.scope,f.plan,actors.requester,f.approval),code('APPROVAL_REPLAY'));
   // A fresh disposable root is the only salvage path exercised; the original
   // authority/journal remains intact until fixture teardown.
   if(phase==='registry-staged'){
    const fresh=make();try{
      const journalBefore=readFileSync(join(lock,'operation.json'));
      const out=applyRegistryFixture(fresh.scope,fresh.authority,actors.requester,fresh.approval,fresh.digest,'customer','1.0.0',schema,fresh.plan.digest);
      assert.equal(out.registrySha256,f.plan.governance.nextRegistryDigest);
      assert.deepEqual(readFileSync(join(lock,'operation.json')),journalBefore);assert.deepEqual(readFileSync(index),before);
    }finally{cleanup(fresh);}
   }
  }finally{cleanup(f);}
 });
}
