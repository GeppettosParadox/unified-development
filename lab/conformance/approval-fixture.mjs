// H1 laboratory-only authority. No public CLI, real credential, or production trust store.
// Trusted fixture controller controls the authority reference and expected receipt digest.
// This is not an OS isolation boundary against a process running as the same user.
import {createHash,randomUUID} from 'node:crypto';
import {lstatSync,mkdtempSync,realpathSync} from 'node:fs';
import {dirname,basename,join,resolve,relative,isAbsolute,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {canonical,hash,plain,parseExactWire,readDescriptorBytes,directory} from '../../projects/development-ecosystem/cli/src/core.ts';
import {PLAN_VERSIONS} from '../../projects/development-ecosystem/cli/src/plan-versions.ts';
import {nativeWriter as writer} from '../../projects/development-ecosystem/cli/src/writer-fs.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const exact=(r,v)=>typeof v==='string'&&r.exec(v)?.[0]===v;
const digest=v=>exact(/^[0-9a-f]{64}$/,v);
const uuid=v=>exact(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,v);
const actor=v=>exact(/^[a-z][a-z0-9-]{0,47}$/,v);
const refuse=code=>{throw Object.assign(new Error(code),{code});};
const fields=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const pathValue=x=>typeof x==='string'&&x.length<=4096&&!x.includes('\0')&&isAbsolute(x)&&resolve(x)===x;
const within=(root,path,allowRoot=false)=>{
  if(!pathValue(path))return false;
  const rel=relative(root,path);
  return (allowRoot||rel!=='')&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep);
};
const sameIdentity=(a,b)=>a.path===b.path&&a.dev===b.dev&&a.ino===b.ino;
const versionFor=operation=>operation==='registry-publish'?1:Object.hasOwn(PLAN_VERSIONS,operation)?PLAN_VERSIONS[operation]:null;
export function reviewedBinding(plan,scope){
  if(!plain(plan)||!plain(scope)||!sameIdentity(directory(scope.path),scope))refuse('APPROVAL_SCOPE');
  const {digest:planDigest,...payload}=plan;
  const current=versionFor(plan.operation);
  if(current===null||plan.version!==current)refuse('APPROVAL_PLAN_VERSION');
  if(!digest(planDigest)||hash(payload)!==planDigest)refuse('APPROVAL_PLAN_CHANGED');
  if(!within(scope.path,plan.target))refuse('APPROVAL_SCOPE');
  const workspace=plan.workspace===null||plan.workspace===undefined?null:plan.workspace.path;
  if(workspace!==null&&!within(scope.path,workspace,true))refuse('APPROVAL_SCOPE');
  const registrySha256=plan.governance?.registryDigest??null;
  let projectSha256=plan.governance?.projectDigest??null;
  if(plan.operation==='create'){
    const entries=Array.isArray(plan.files)?plan.files.filter(f=>f?.path==='project.json'):[];
    if(entries.length!==1||typeof entries[0].content!=='string'||Buffer.byteLength(entries[0].content)>65536)refuse('APPROVAL_ANCHOR');
    projectSha256=sha(Buffer.from(entries[0].content,'utf8'));
  }else if(plan.operation==='register')projectSha256=plan.registeredDescriptorDigest??null;
  if((registrySha256!==null&&!digest(registrySha256))||(projectSha256!==null&&!digest(projectSha256)))refuse('APPROVAL_ANCHOR');
  if(['create','register','registry-publish'].includes(plan.operation)&&(!registrySha256||workspace===null))refuse('APPROVAL_ANCHOR');
  if(['create','register','export'].includes(plan.operation)&&!projectSha256)refuse('APPROVAL_ANCHOR');
  return {operation:plan.operation,version:plan.version,planDigest,target:plan.target,workspace,registrySha256,projectSha256,
    scope:{path:scope.path,dev:scope.dev,ino:scope.ino}};
}
const temp=()=>realpathSync(tmpdir());
// Authority root is minted separately from the mutable task tree. No caller-selected persistent location.
export function mintAuthority(){
  if(process.platform!=='linux')refuse('PLATFORM_UNVERIFIED');
  const root=mkdtempSync(join(temp(),'ud-approval-lab-'));
  writer.syncDirectory(temp());
  return Object.freeze(directory(root));
}
function authorityRoot(anchor){
  if(process.platform!=='linux')refuse('PLATFORM_UNVERIFIED');
  if(!plain(anchor)||!pathValue(anchor.path)||dirname(anchor.path)!==temp()||!exact(/^ud-approval-lab-[A-Za-z0-9]{6}$/,basename(anchor.path)))refuse('APPROVAL_AUTHORITY');
  try{
    const actual=directory(anchor.path), s=lstatSync(actual.path,{bigint:true});
    if(!sameIdentity(actual,anchor)||s.uid!==BigInt(process.getuid())||(s.mode&0o777n)!==0o700n)refuse('APPROVAL_AUTHORITY');
    return actual.path;
  }catch{refuse('APPROVAL_AUTHORITY');}
}
const receiptFile=(root,id)=>join(root,id+'.approval.json');
const claimFile=(root,id)=>join(root,id+'.claimed.json');
const maximumLifetime=15*60*1000;
function checkActors(requester,reviewer){if(!actor(requester)||!actor(reviewer)||requester===reviewer)refuse('APPROVAL_ACTORS');}
function checkTime(now){if(!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-maximumLifetime)refuse('APPROVAL_TIME');}
const time=()=>Date.now();
// Trusted reviewer entry point, deliberately NOT exposed through a requester command.
export function reviewFixture(authority,scope,plan,{requester,reviewer,ttlMs=60000},now=time()){
  const root=authorityRoot(authority);
  const binding=reviewedBinding(plan,scope);
  if(within(scope.path,root,true)||within(root,scope.path,true))refuse('APPROVAL_SCOPE');
  checkActors(requester,reviewer);checkTime(now);
  if(!Number.isSafeInteger(ttlMs)||ttlMs<1||ttlMs>maximumLifetime)refuse('APPROVAL_TIME');
  const record={format:1,id:randomUUID(),decision:'fixture-approved',requester,reviewer,issuedAt:now,expiresAt:now+ttlMs,binding};
  const bytes=canonical(record);
  writer.preflightDirectory(root);
  writer.writeExclusive(receiptFile(root,record.id),bytes);writer.syncDirectory(root);
  return Object.freeze({id:record.id,receiptSha256:sha(bytes)});
}
// Trusted broker only. Receipt reference/hash originates independently of the mutable task.
// Claim is durable and exclusive BEFORE execution; failure/uncertainty burns the receipt.
export function claimFixture(authority,scope,plan,requester,approved,now=time()){
  const root=authorityRoot(authority); const binding=reviewedBinding(plan,scope);checkTime(now);
  if(!fields(approved,['id','receiptSha256'])||!uuid(approved.id)||!digest(approved.receiptSha256))refuse('APPROVAL_REQUIRED');
  if(within(scope.path,root,true)||within(root,scope.path,true))refuse('APPROVAL_SCOPE');
  let raw;try{raw=readDescriptorBytes(receiptFile(root,approved.id));}catch{refuse('APPROVAL_UNAVAILABLE');}
  if(sha(raw)!==approved.receiptSha256)refuse('APPROVAL_TAMPERED');
  let receipt;try{receipt=parseExactWire(raw);}catch{refuse('APPROVAL_TAMPERED');}
  if(!fields(receipt,['format','id','decision','requester','reviewer','issuedAt','expiresAt','binding'])||
    receipt.format!==1||receipt.id!==approved.id||receipt.decision!=='fixture-approved'||
    !Buffer.from(canonical(receipt)).equals(raw))refuse('APPROVAL_TAMPERED');
  checkActors(receipt.requester,receipt.reviewer);checkTime(receipt.issuedAt);
  if(!Number.isSafeInteger(receipt.expiresAt)||receipt.expiresAt<=receipt.issuedAt||
    receipt.expiresAt-receipt.issuedAt>maximumLifetime||now<receipt.issuedAt||now>=receipt.expiresAt)refuse('APPROVAL_EXPIRED');
  if(receipt.requester!==requester||canonical(receipt.binding)!==canonical(binding))refuse('APPROVAL_MISMATCH');
  if(!sameIdentity(directory(scope.path),scope)||authorityRoot(authority)!==root)refuse('APPROVAL_SCOPE');
  writer.preflightDirectory(root);
  try{writer.writeExclusive(claimFile(root,approved.id),canonical({format:1,id:approved.id,receiptSha256:approved.receiptSha256,claimedAt:now}));
    writer.syncDirectory(root);
  }catch(e){if(e?.code==='EEXIST')refuse('APPROVAL_REPLAY');refuse('APPROVAL_CLAIM_UNCERTAIN');}
  return Object.freeze({id:approved.id,receiptSha256:approved.receiptSha256,claimed:true});
}
