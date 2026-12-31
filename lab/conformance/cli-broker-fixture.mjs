// H3 supervised laboratory caller: not a service, general shell or public CLI flag.
// Request fields are constrained; independent controller supplies anchors and approval.
// OS identity/isolation and trusted pinned checkout remain external prerequisites.
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {lstatSync} from 'node:fs';
import {directory,readDescriptorBytes,id,plain} from '../../projects/development-ecosystem/cli/src/core.ts';
import {PLAN_VERSIONS} from '../../projects/development-ecosystem/cli/src/plan-versions.ts';
import {assertTaskRoot} from './registry-handover-fixture.mjs';
import {claimFixture,reviewedBinding} from './approval-fixture.mjs';
const cli=fileURLToPath(new URL('../../projects/development-ecosystem/cli/src/cli.ts',import.meta.url));
const exact=(r,v)=>typeof v==='string'&&r.exec(v)?.[0]===v;
const refuse=code=>{throw Object.assign(new Error(code),{code});};
const exactFields=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const validId=x=>id(x)&&exact(/^[a-z][a-z0-9-]{0,47}$/,x);
const sha=x=>exact(/^[0-9a-f]{64}$/,x);
const anchored=(x,key)=>{if(!plain(x)||!sha(x[key]))refuse('BROKER_ANCHOR');return x[key];};
function input(scope,name){
  if(!exact(/^[a-z][a-z0-9-]{0,47}\.json$/,name))refuse('BROKER_SCOPE');
  const root=directory(join(scope.path,'inputs')),path=join(root.path,name);
  if(root.dev!==scope.dev||lstatSync(path,{bigint:true}).dev.toString()!==scope.dev)refuse('BROKER_SCOPE');
  readDescriptorBytes(path);return path;
}
function localProject(scope,location,name){
  if(!validId(name)||!['managed','exported'].includes(location))refuse('BROKER_SCOPE');
  const p=location==='managed'?join(scope.path,'workspace','projects',name):join(scope.path,'delivery',name);
  if(directory(p).dev!==scope.dev)refuse('BROKER_SCOPE');
  return p;
}
// No configurable command, shell, arbitrary argument list, environment or cwd comes from request.
function command(scope,request,anchors={}){
  assertTaskRoot(scope);
  const op=request?.operation,ws=join(scope.path,'workspace');
  const required={
    capabilities:['operation'],
    'schema-admit':['operation','schema'],
    'schema-validate':['operation','schema','data'],
    'registry-check':['operation'],
    'contract-check':['operation','location','projectId'],
    'contract-validate':['operation','location','projectId','contractId','data'],
    create:['operation','projectId','profile','pins'],
    register:['operation','projectId'],
    export:['operation','projectId','destination']
  };
  if(typeof op!=='string'||!Object.hasOwn(required,op)||!exactFields(request,required[op]))refuse('BROKER_COMMAND');
  if(op==='capabilities')return {args:[op],code:'CAPABILITIES'};
  if(op==='schema-admit')return {args:[op,input(scope,request.schema)],code:'SCHEMA_ADMITTED'};
  if(op==='schema-validate')return {args:[op,input(scope,request.schema),'--data',input(scope,request.data)],code:'DATA_VALID'};
  if(op==='registry-check')return {args:[op,ws,'--registry-digest',anchored(anchors,'registrySha256')],code:'REGISTRY_VALID'};
  if(op==='contract-check'||op==='contract-validate'){
    const args=[op,localProject(scope,request.location,request.projectId),'--project-digest',anchored(anchors,'projectSha256')];
    if(request.location==='managed')args.push('--workspace',ws,'--registry-digest',anchored(anchors,'registrySha256'));
    if(op==='contract-validate'){
      if(!validId(request.contractId))refuse('BROKER_COMMAND');
      args.push('--contract',request.contractId,'--data',input(scope,request.data));
    }
    return {args,code:op==='contract-check'?'CONTRACT_BASELINE_VALID':'CONTRACT_DATA_VALID'};
  }
  if(!validId(request.projectId))refuse('BROKER_SCOPE');
  if(op==='create'){
    if(!['static-web','react-ts'].includes(request.profile))refuse('BROKER_COMMAND');
    return {args:[op,request.projectId,'--profile',request.profile,'--workspace',ws,'--pins',input(scope,request.pins),
      '--registry-digest',anchored(anchors,'registrySha256')],target:join(ws,'projects',request.projectId)};
  }
  if(op==='register')return {args:[op,request.projectId,'--workspace',ws,'--registry-digest',anchored(anchors,'registrySha256')],target:localProject(scope,'managed',request.projectId)};
  if(!validId(request.destination))refuse('BROKER_SCOPE');
  const target=join(scope.path,'delivery',request.destination);
  if(directory(dirname(target)).dev!==scope.dev)refuse('BROKER_SCOPE');
  return {args:[op,localProject(scope,'managed',request.projectId),'--to',target,'--project-digest',anchored(anchors,'projectSha256')],target};
}
// Parse trusted pinned CLI output only, bounded by child process maxBuffer. Never
// forward unsanitized stderr or detail as an execution instruction.
export function decodeReceipt(child,expectedCode){
  if(child.error||child.signal||!Number.isInteger(child.status))refuse('BROKER_EXECUTION_UNCERTAIN');
  let value;try{value=JSON.parse(child.stdout);}catch{refuse('BROKER_RESULT');}
  if(!plain(value)||value.format!==1||value.exit!==child.status||!exact(/^[A-Z][A-Z0-9_]{0,63}$/,value.code))refuse('BROKER_RESULT');
  if(value.exit!==0)refuse(value.code);
  if(value.code!==expectedCode||!plain(value.data))refuse('BROKER_RESULT');
  return value.data;
}
function invoke(scope,args,code){
  assertTaskRoot(scope);
  // No inherited NODE_OPTIONS, credential or provider env. Pinned local Node and source.
  const child=spawnSync(process.execPath,[cli,...args,'--json'],{cwd:scope.path,encoding:'utf8',
    timeout:15000,maxBuffer:2*1024*1024,windowsHide:true,shell:false,env:{LANG:'C',LC_ALL:'C',TZ:'UTC',PATH:''}});
  return decodeReceipt(child,code);
}
export function inspectFixture(scope,request,anchors){
  const c=command(scope,request,anchors);
  if(!c.code)refuse('BROKER_PLAN_REQUIRED');
  return invoke(scope,c.args,c.code);
}
function freshPlan(scope,c){
  if(!c.target)refuse('BROKER_COMMAND');
  const p=invoke(scope,[...c.args,'--plan'],'PLAN_ONLY');
  if(p.operation!==c.args[0]||p.target!==c.target||p.version!==PLAN_VERSIONS[p.operation]||p.writes!==0||p.applySupported!==true)refuse('BROKER_RESULT');
  reviewedBinding(p,scope);return p;
}
export function planFixture(scope,request,anchors){
  return freshPlan(scope,command(scope,request,anchors));
}
// Only trusted controller calls apply; no approval reference or authority in agent request.
// Claim before process spawn; do not retry after any ambiguity or nonzero outcome.
export function executeFixture(scope,request,anchors,authority,requester,approval,reviewed){
  const c=command(scope,request,anchors),p=freshPlan(scope,c);
  if(!sha(reviewed)||p.digest!==reviewed)refuse('BROKER_PLAN_CHANGED');
  const binding=reviewedBinding(p,scope);
  claimFixture(authority,scope,p,requester,approval);
  const data=invoke(scope,[...c.args,'--apply','--plan-version',String(p.version),'--digest',p.digest],p.operation==='export'?'EXPORTED':'APPLIED');
  if(data.target!==p.target||data.digest!==p.digest)refuse('BROKER_RESULT');
  if(p.operation==='create'||p.operation==='register'){
    if(data.projectSha256!==binding.projectSha256||data.registrySha256!==binding.registrySha256)refuse('BROKER_RESULT');
  }
  const root=directory(p.target);
  if(root.dev!==scope.dev||createHash('sha256').update(readDescriptorBytes(join(root.path,'project.json'))).digest('hex')!==binding.projectSha256)
    refuse('BROKER_RESULT');
  if(p.operation==='export'&&(JSON.stringify(data.files)!==JSON.stringify(p.files)||JSON.stringify(data.excluded)!==JSON.stringify(p.excluded)))refuse('BROKER_RESULT');
  return data;
}
