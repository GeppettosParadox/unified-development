// M4 read-only contract trust and pin verification. No publisher or implicit discovery.
import {createHash} from 'node:crypto';
import {lstatSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {directory,exists,fail,id,plain,readDescriptorBytes,parseDescriptorBytes,validateDescriptor,type Dict,type Result} from './core.ts';
import type {Identity} from './plan-versions.ts';
import {admitSchema} from './schema-adapter.ts';

export type Pin={contractId:string;version:string;sha256:string};
const MAX_PINS=128;
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const exactMatch=(pattern:RegExp,value:unknown):value is string=>typeof value==='string'&&pattern.exec(value)?.[0]===value;
const key=(p:Pin)=>p.contractId+'/'+p.version;
const cmp=(a:Pin,b:Pin)=>a.contractId<b.contractId?-1:a.contractId>b.contractId?1:a.version<b.version?-1:a.version>b.version?1:0;

export function pins(value:unknown,index=false):Pin[] {
  const code=index?'REGISTRY_INDEX':'PIN_INVALID';
  if(!Array.isArray(value)||value.length>MAX_PINS)fail(code,1,'Expected a bounded list of exact pins.');
  const seen=new Set<string>();
  return value.map(row=>{
    if(!plain(row)||Object.keys(row).length!==3||!['contractId','version','sha256'].every(k=>Object.hasOwn(row,k))||
      !id(row.contractId)||!exactMatch(/^[a-z][a-z0-9-]{0,47}$/,row.contractId)||
      !exactMatch(/^(?:0|[1-9][0-9]{0,5})(?:\.(?:0|[1-9][0-9]{0,5})){2}$/,row.version)||
      !exactMatch(/^[0-9a-f]{64}$/,row.sha256))fail(code,1,'Invalid contract identity, version or exact SHA-256.');
    const p={contractId:row.contractId,version:row.version,sha256:row.sha256};
    // A project binds one version per logical contract. Registry can hold several.
    const identity=index?key(p):p.contractId;
    if(seen.has(identity))fail(code,1,'Duplicate contract identity.');
    seen.add(identity);return p;
  });
}

// Known, exact descendant names only; refuse case aliases and symlinks/junctions.
// Cooperative local filesystem check, not a hostile concurrent-path sandbox.
function exactChild(parent:string,name:string,missingCode:string):string {
  const matches=readdirSync(parent).filter(entry=>entry.toLowerCase()===name.toLowerCase());
  if(matches.length===0)fail(missingCode,1,'Required contract or descriptor path missing.');
  if(matches.length!==1||matches[0]!==name)fail('PATH_UNSAFE',1,'Contract path spelling or case is ambiguous.');
  return join(parent,name);
}
function descendant(root:Identity,parts:string[],missingCode:string):Identity {
  let cur=root;
  for(const name of parts){
    cur=directory(exactChild(cur.path,name,missingCode));
    if(cur.dev!==root.dev)fail('PATH_UNSAFE',1,'Contract path crosses a filesystem boundary.');
  }
  return cur;
}
function bytesAt(root:Identity,name:string,missingCode:string):Buffer {
  const path=exactChild(root.path,name,missingCode);
  if(lstatSync(path,{bigint:true}).dev.toString()!==root.dev)fail('PATH_UNSAFE',1,'Contract file crosses a filesystem boundary.');
  return readDescriptorBytes(path);
}
function contractBytes(root:Identity,p:Pin):Buffer {
  return bytesAt(descendant(root,['contracts',p.contractId,p.version],'PIN_MISSING'),'schema.json','PIN_MISSING');
}
function sameRoot(root:Identity):void {
  const now=directory(root.path);
  if(now.dev!==root.dev||now.ino!==root.ino)fail('PIN_STATE_CHANGED',1,'Root identity changed during verification.');
}
function notLocked(root:Identity,code:string):void {
  if(readdirSync(root.path).some(name=>name.toLowerCase()==='.ud-lock'))fail(code,1,'Lock present; no contract check is admitted until reviewed recovery.');
}

function indexAt(registry:Identity):{raw:Buffer;entries:Map<string,Pin>} {
  const raw=bytesAt(registry,'registry.json','REGISTRY_MISSING');
  const value=parseDescriptorBytes(raw);
  if(!plain(value)||Object.keys(value).length!==2||value.format!==1||!Object.hasOwn(value,'entries'))
    fail('REGISTRY_INDEX',1,'Unsupported registry index.');
  const rows=pins(value.entries,true);
  // Fixed ASCII metadata format from the reference model, not generic JSON canonicalization.
  const canonical=JSON.stringify({entries:[...rows].sort(cmp).map(p=>({contractId:p.contractId,sha256:p.sha256,version:p.version})),format:1})+'\n';
  if(!raw.equals(Buffer.from(canonical,'ascii')))fail('REGISTRY_INDEX',1,'Registry index is not canonical.');
  return {raw,entries:new Map(rows.map(p=>[key(p),p]))};
}

export function readProjectContracts(projectPath:string,workspacePath?:string,projectDigest?:string):{result:Result;descriptor:Dict;files:Map<string,Buffer>;pins:Pin[];descriptorDigest:string} {
  const project=directory(projectPath);
  if(exists(join(project.path,'workspace.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Expected a project root only.');
  const projectRaw=bytesAt(project,'project.json','DESCRIPTOR_MISSING');
  if(projectDigest!==undefined&&sha(projectRaw)!==projectDigest)fail('PROJECT_BASELINE_CHANGED',1,'Project descriptor differs from trusted digest.');
  const descriptor=validateDescriptor(parseDescriptorBytes(projectRaw),'project',true);
  const selected=pins(descriptor.contractPins);
  notLocked(project,'PROJECT_LOCKED');
  let workspace:Identity|undefined,registry:Identity|undefined,workspaceRaw:Buffer|undefined,index:ReturnType<typeof indexAt>|undefined;
  if(workspacePath!==undefined){
    workspace=directory(workspacePath);
    if(exists(join(workspace.path,'project.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Expected a workspace root only.');
    notLocked(workspace,'WORKSPACE_LOCKED');
    workspaceRaw=bytesAt(workspace,'workspace.json','DESCRIPTOR_MISSING');
    const ws=validateDescriptor(parseDescriptorBytes(workspaceRaw),'workspace');
    const member=(ws.members as Dict[]).find(m=>m.projectId===descriptor.projectId);
    if(!member||resolve(workspace.path,...(member.path as string).split('/'))!==project.path)
      fail('PIN_MEMBER_MISMATCH',1,'Explicit project must match declared workspace membership.');
    const memberRoot=descendant(workspace,(member.path as string).split('/'),'PIN_MEMBER_MISMATCH');
    if(memberRoot.dev!==project.dev||memberRoot.ino!==project.ino)fail('PIN_MEMBER_MISMATCH',1,'Member identity changed.');
    if(selected.length){
      registry=descendant(workspace,['contract-registry'],'REGISTRY_MISSING');
      notLocked(registry,'REGISTRY_LOCKED');
      index=indexAt(registry);
    }
  }
  const files=new Map<string,Buffer>();
  const verified=selected.map(p=>{
    const local=contractBytes(project,p);
    if(sha(local)!==p.sha256)fail('PIN_CHANGED',1,'Local contract bytes differ from declared pin.');
    if(registry&&index){
      const entry=index.entries.get(key(p));
      if(!entry)fail('REGISTRY_PIN_MISSING',1,'Pinned identity/version not published in explicit registry.');
      if(entry.sha256!==p.sha256)fail('REGISTRY_PIN_CHANGED',1,'Registry entry differs from independently declared pin.');
      if(!contractBytes(registry,p).equals(local))fail('REGISTRY_INTEGRITY',1,'Selected registry bytes differ from exact local pin.');
    }
    files.set(contractPath(p),local);
    return p;
  });
  // Re-read the selected inputs and locks. Not a transactional snapshot.
  sameRoot(project);notLocked(project,'PROJECT_LOCKED');
  if(!bytesAt(project,'project.json','DESCRIPTOR_MISSING').equals(projectRaw))fail('PIN_STATE_CHANGED',1,'Project descriptor changed.');
  if(workspace&&workspaceRaw){
    sameRoot(workspace);notLocked(workspace,'WORKSPACE_LOCKED');
    if(!bytesAt(workspace,'workspace.json','DESCRIPTOR_MISSING').equals(workspaceRaw))fail('PIN_STATE_CHANGED',1,'Workspace membership changed.');
  }
  if(registry&&index){
    sameRoot(registry);notLocked(registry,'REGISTRY_LOCKED');
    if(!bytesAt(registry,'registry.json','REGISTRY_MISSING').equals(index.raw))fail('PIN_STATE_CHANGED',1,'Registry index changed.');
  }
  for(const p of verified){
    if(sha(contractBytes(project,p))!==p.sha256||(registry&&sha(contractBytes(registry,p))!==p.sha256))
      fail('PIN_STATE_CHANGED',1,'Selected contract bytes changed during verification.');
  }
  notLocked(project,'PROJECT_LOCKED');
  if(workspace)notLocked(workspace,'WORKSPACE_LOCKED');
  if(registry)notLocked(registry,'REGISTRY_LOCKED');
  const result:Result={code:'CONTRACT_PINS_VALID',detail:'Exact declared contract bytes verified; no schema admission, instance validation, publication or production certification.',
    data:{projectId:descriptor.projectId,scope:workspace?'explicit-workspace':'standalone',pins:verified,
      checks:{local:'exact-bytes',registry:registry?'selected-pins-only':'not-checked',schema:'not-checked',production:'unsupported'}}};
  return {result,descriptor,files,pins:verified,descriptorDigest:sha(projectRaw)};
}
export function checkContractPins(projectPath:string,workspacePath?:string,projectDigest?:string):Result {
  return readProjectContracts(projectPath,workspacePath,projectDigest).result;
}
export const contractPath=(p:Pin)=>'contracts/'+p.contractId+'/'+p.version+'/schema.json';

// Trusted baseline is an independently supplied exact index digest, not a
// self-reported "current" hash accepted implicitly. Full closure is checked.
export function trustedRegistry(workspacePath:string,expectedDigest:string,ownWorkspaceLock=false):{digest:string;files:Map<string,Buffer>;pins:Pin[]} {
  if(!exactMatch(/^[0-9a-f]{64}$/,expectedDigest))fail('REGISTRY_BASELINE_REQUIRED',1,'An independently approved exact index SHA-256 is required.');
  const workspace=directory(workspacePath);
  if(!ownWorkspaceLock)notLocked(workspace,'WORKSPACE_LOCKED');
  if(exists(join(workspace.path,'project.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Expected workspace root only.');
  const workspaceRaw=bytesAt(workspace,'workspace.json','DESCRIPTOR_MISSING');
  validateDescriptor(parseDescriptorBytes(workspaceRaw),'workspace');
  const registry=descendant(workspace,['contract-registry'],'REGISTRY_MISSING');
  notLocked(registry,'REGISTRY_LOCKED');
  const index=indexAt(registry);
  if(sha(index.raw)!==expectedDigest)fail('REGISTRY_BASELINE_CHANGED',1,'Registry index differs from independently reviewed baseline.');
  const rows=[...index.entries.values()];
  const expected=new Map<string,string[]>();
  expected.set('', ['registry.json','contracts']);
  expected.set('contracts',[...new Set(rows.map(p=>p.contractId))]);
  for(const p of rows){
    const idDir='contracts/'+p.contractId, versionDir=idDir+'/'+p.version;
    if(!expected.has(idDir))expected.set(idDir,[]);
    expected.get(idDir)!.push(p.version);expected.set(versionDir,['schema.json']);
  }
  const checkClosure=()=>{for(const [path,names] of expected){
    const root=path?descendant(registry,path.split('/'),'REGISTRY_MISSING'):registry;
    if(JSON.stringify(readdirSync(root.path).sort())!==JSON.stringify([...names].sort()))
      fail('REGISTRY_CLOSURE',1,'Registry contains missing or unindexed entries.');
  }
  };checkClosure();
  const files=new Map<string,Buffer>();
  for(const p of rows){
    const bytes=contractBytes(registry,p);
    if(sha(bytes)!==p.sha256)fail('REGISTRY_INTEGRITY',1,'Registry bytes differ from reviewed index.');
    admitSchema(bytes);
    files.set(contractPath(p),bytes);
  }
  sameRoot(workspace);sameRoot(registry);notLocked(registry,'REGISTRY_LOCKED');
  if(!bytesAt(workspace,'workspace.json','DESCRIPTOR_MISSING').equals(workspaceRaw))fail('PIN_STATE_CHANGED',1,'Workspace changed during verification.');
  if(!bytesAt(registry,'registry.json','REGISTRY_MISSING').equals(index.raw))fail('PIN_STATE_CHANGED',1,'Registry index changed during verification.');
  for(const p of rows)if(!contractBytes(registry,p).equals(files.get(contractPath(p))!))fail('PIN_STATE_CHANGED',1,'Registry bytes changed during verification.');
  checkClosure();
  notLocked(registry,'REGISTRY_LOCKED');
  if(!ownWorkspaceLock)notLocked(workspace,'WORKSPACE_LOCKED');
  return {digest:expectedDigest,files,pins:rows};
}
export function selectTrustedPins(workspace:string,expectedDigest:string,selected:Pin[],ownWorkspaceLock=false):Map<string,Buffer> {
  const baseline=trustedRegistry(workspace,expectedDigest,ownWorkspaceLock);
  const files=new Map<string,Buffer>();
  for(const p of selected){
    const row=baseline.pins.find(e=>key(e)===key(p));
    if(!row)fail('REGISTRY_PIN_MISSING',1,'Requested exact version is not present in reviewed baseline.');
    if(row.sha256!==p.sha256)fail('REGISTRY_PIN_CHANGED',1,'Requested hash differs from reviewed baseline.');
    files.set(contractPath(p),baseline.files.get(contractPath(p))!);
  }
  return files;
}

export function admittedProject(projectPath:string,projectDigest?:string):ReturnType<typeof readProjectContracts> {
  const state=readProjectContracts(projectPath,undefined,projectDigest);
  const root=directory(projectPath);
  if(state.pins.length){
    const paths=new Map<string,string[]>();
    paths.set('contracts',[...new Set(state.pins.map(p=>p.contractId))]);
    for(const p of state.pins){
      paths.set('contracts/'+p.contractId,[p.version]);
      paths.set('contracts/'+p.contractId+'/'+p.version,['schema.json']);
    }
    for(const [path,names] of paths){
      const dir=descendant(root,path.split('/'),'PIN_MISSING');
      if(JSON.stringify(readdirSync(dir.path).sort())!==JSON.stringify([...names].sort()))
        fail('PIN_CLOSURE',1,'Project contains unpinned or missing contract paths.');
    }
    for(const bytes of state.files.values())admitSchema(bytes);
  }
  return state;
}
