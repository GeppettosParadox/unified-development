// H2 bounded Node-only registry candidate: no public CLI and no selected user workspace.
// Uses existing trustedRegistry/admitSchema/pins, nativeWriter and external H1 receipt.
import {createHash} from 'node:crypto';
import {readdirSync,realpathSync,mkdtempSync,lstatSync} from 'node:fs';
import {join,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {canonical,hash,directory,exists,readDescriptorBytes} from '../../projects/development-ecosystem/cli/src/core.ts';
import {pins,contractPath,trustedRegistry} from '../../projects/development-ecosystem/cli/src/contract-pins.ts';
import {admitSchema} from '../../projects/development-ecosystem/cli/src/schema-adapter.ts';
import {nativeWriter as writer} from '../../projects/development-ecosystem/cli/src/writer-fs.ts';
import {claimFixture} from './approval-fixture.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const refuse=code=>{throw Object.assign(new Error(code),{code});};
const same=(a,b)=>a.path===b.path&&a.dev===b.dev&&a.ino===b.ino;
const exact=(r,v)=>typeof v==='string'&&r.exec(v)?.[0]===v;
const tmp=()=>realpathSync(tmpdir());
const indexBytes=rows=>Buffer.from(JSON.stringify({entries:[...rows].sort((a,b)=>a.contractId<b.contractId?-1:a.contractId>b.contractId?1:a.version<b.version?-1:a.version>b.version?1:0)
 .map(({contractId,sha256,version})=>({contractId,sha256,version})),format:1})+'\n','ascii');
const write=(path,raw)=>{const text=raw.toString('utf8');if(!Buffer.from(text,'utf8').equals(raw))refuse('FIXTURE_ENCODING');writer.writeExclusive(path,text);};
export function mintTaskRoot(){
  if(process.platform!=='linux')refuse('PLATFORM_UNVERIFIED');
  const root=mkdtempSync(join(tmp(),'ud-handover-lab-'));writer.syncDirectory(tmp());return Object.freeze(directory(root));
}
export function assertTaskRoot(scope){
  if(process.platform!=='linux')refuse('PLATFORM_UNVERIFIED');
  if(!scope||typeof scope.path!=='string'||dirname(scope.path)!==tmp()||!exact(/^ud-handover-lab-[A-Za-z0-9]{6}$/,basename(scope.path))||
    !same(directory(scope.path),scope))refuse('FIXTURE_SCOPE');
  const st=lstatSync(scope.path,{bigint:true});if(st.uid!==BigInt(process.getuid())||(st.mode&0o777n)!==0o700n)refuse('FIXTURE_SCOPE');
}
const workspacePath=scope=>join(scope.path,'workspace');
// Test setup only: create a genuinely empty registry in a fresh disposable workspace.
// This is not publication or a default automatic bootstrap operation.
export function seedEmptyRegistry(scope){
  assertTaskRoot(scope);const ws=workspacePath(scope),root=directory(ws);
  if(root.dev!==scope.dev)refuse('FIXTURE_SCOPE');
  const reg=join(ws,'contract-registry');
  if(exists(reg)||exists(join(ws,'.ud-lock')))refuse('FIXTURE_SCOPE');
  writer.preflightDirectory(ws);writer.createDirectory(reg);writer.syncDirectory(ws);
  writer.createDirectory(join(reg,'contracts'));write(join(reg,'registry.json'),indexBytes([]));writer.syncDirectory(reg);
  return sha(indexBytes([]));
}
function prepare(scope,expectedDigest,id,version,schema,held=false){
  assertTaskRoot(scope);
  if(!Buffer.isBuffer(schema))refuse('REGISTRY_SCHEMA');
  const workspace=directory(workspacePath(scope)),registry=directory(join(workspace.path,'contract-registry'));
  if(workspace.dev!==scope.dev||registry.dev!==scope.dev)refuse('FIXTURE_SCOPE');
  const workspaceSha256=sha(readDescriptorBytes(join(workspace.path,'workspace.json')));
  const before=trustedRegistry(workspace.path,expectedDigest,held);
  const [entry]=pins([{contractId:id,version,sha256:sha(schema)}],true);
  if(before.pins.some(p=>p.contractId===id&&p.version===version))refuse('REGISTRY_ALREADY_PUBLISHED');
  if(before.pins.length>=128)refuse('REGISTRY_LIMIT');
  admitSchema(schema);
  const path=contractPath(entry),target=join(registry.path,dirname(path)),oldIndex=readDescriptorBytes(join(registry.path,'registry.json'));
  if(sha(oldIndex)!==expectedDigest)refuse('REGISTRY_BASELINE_CHANGED');
  const nextIndex=indexBytes([...before.pins,entry]);
  if(nextIndex.length>65536)refuse('REGISTRY_LIMIT');
  const payload={version:1,operation:'registry-publish',workspace,workspaceSha256,registry,target,entry,schemaPath:path,
    governance:{registryDigest:expectedDigest,nextRegistryDigest:sha(nextIndex)},writes:0,applySupported:true};
  return {plan:{...payload,digest:hash(payload)},oldIndex,nextIndex,before};
}
export const planRegistryFixture=(scope,digest,id,version,schema)=>prepare(scope,digest,id,version,schema).plan;
// Verify staged closure while index still old. No second schema validator: all old and
// added bytes are compared to admitted, independently anchored input snapshots.
function exactTree(root,expected){
  const dirs=new Map([['',new Set()]]);
  for(const path of expected.keys()){
    const segments=path.split('/');
    for(let i=0;i<segments.length;i++){
      const parent=segments.slice(0,i).join('/');if(!dirs.has(parent))dirs.set(parent,new Set());
      dirs.get(parent).add(segments[i]);
    }
  }
  for(const [rel,names] of dirs){
    const path=rel?join(root.path,rel):root.path;
    const d=directory(path);if(d.dev!==root.dev||(rel===''&&!same(d,root)))refuse('REGISTRY_PLAN_CHANGED');
    if(JSON.stringify(readdirSync(path).sort())!==JSON.stringify([...names].sort()))refuse('REGISTRY_CLOSURE');
  }
  for(const [rel,raw] of expected){
    const path=join(root.path,rel);if(lstatSync(path,{bigint:true}).dev.toString()!==root.dev||!readDescriptorBytes(path).equals(raw))refuse('REGISTRY_PLAN_CHANGED');
  }
}
export function applyRegistryFixture(scope,authority,requester,approval,expectedDigest,id,version,schema,reviewed,checkpoint=()=>{}){
  const copy=Buffer.from(schema); // captured immutable bytes from controller; no mutable file input
  const original=prepare(scope,expectedDigest,id,version,copy);
  if(original.plan.digest!==reviewed)refuse('REGISTRY_PLAN_CHANGED');
  const {plan}=original,ws=plan.workspace.path,reg=plan.registry.path,contracts=join(reg,'contracts');
  const parent=dirname(plan.target),lock=join(ws,'.ud-lock'),journal=join(lock,'operation.json'),stage=join(lock,'registry.next.json');
  writer.preflightDirectory(ws);writer.preflightDirectory(reg);writer.preflightDirectory(contracts);
  if(exists(parent))writer.preflightDirectory(directory(parent).path);
  claimFixture(authority,scope,plan,requester,approval); // consumed before the first target mutation
  checkpoint('before-lock');
  writer.createDirectory(lock);writer.syncDirectory(ws);
  const lockIdentity=directory(lock);
  const journalBytes=Buffer.from(canonical(plan));write(journal,journalBytes);writer.syncDirectory(lock);
  checkpoint('journal-durable');
  const current=prepare(scope,expectedDigest,id,version,copy,true);
  if(current.plan.digest!==reviewed)refuse('REGISTRY_PLAN_CHANGED');
  if(!exists(parent)){writer.createDirectory(parent);writer.syncDirectory(contracts);}
  writer.createDirectory(plan.target);writer.syncDirectory(parent);
  write(join(plan.target,'schema.json'),copy);writer.syncDirectory(plan.target);checkpoint('schema-written');
  write(stage,current.nextIndex);writer.syncDirectory(lock);checkpoint('registry-staged');
  const expected=new Map(current.before.files);
  expected.set('registry.json',current.oldIndex);expected.set(plan.schemaPath,copy);
  assertTaskRoot(scope);
  if(!same(directory(ws),plan.workspace)||!same(directory(reg),plan.registry)||!same(directory(lock),lockIdentity)||
    sha(readDescriptorBytes(join(ws,'workspace.json')))!==plan.workspaceSha256)refuse('REGISTRY_PLAN_CHANGED');
  if(JSON.stringify(readdirSync(lock).sort())!==JSON.stringify(['operation.json','registry.next.json'])||
    !readDescriptorBytes(journal).equals(journalBytes)||!readDescriptorBytes(stage).equals(current.nextIndex))refuse('REGISTRY_PLAN_CHANGED');
  exactTree(plan.registry,expected);
  writer.replaceManifest(stage,join(reg,'registry.json'));writer.syncDirectory(reg);writer.syncDirectory(lock);
  checkpoint('registry-committed');
  const published=trustedRegistry(ws,plan.governance.nextRegistryDigest,true);
  if(!readDescriptorBytes(journal).equals(journalBytes)||JSON.stringify(readdirSync(lock))!==JSON.stringify(['operation.json']))refuse('REGISTRY_PLAN_CHANGED');
  writer.removeJournal(journal);writer.syncDirectory(lock);writer.removeLock(lock);writer.syncDirectory(ws);
  return Object.freeze({code:'FIXTURE_PUBLISHED',registrySha256:published.digest,entry:plan.entry});
}
