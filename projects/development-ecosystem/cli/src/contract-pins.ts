// Read-only M4 contract pin alpha. No publisher, validation runtime or implicit discovery.
import {createHash} from 'node:crypto';
import {lstatSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {directory} from './workspace.ts';
import {exists,fail,id,plain,readDescriptorBytes,parseDescriptorBytes,validateDescriptor,type Dict,type Result} from './core.ts';
import type {Identity} from './plan-versions.ts';

type Pin={contractId:string;version:string;sha256:string};
const MAX_PINS=128;
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const exactMatch=(pattern:RegExp,value:unknown):value is string=>typeof value==='string'&&pattern.exec(value)?.[0]===value;
const key=(p:Pin)=>p.contractId+'/'+p.version;
const cmp=(a:Pin,b:Pin)=>a.contractId<b.contractId?-1:a.contractId>b.contractId?1:a.version<b.version?-1:a.version>b.version?1:0;

function pins(value:unknown,index=false):Pin[] {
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

export function checkContractPins(projectPath:string,workspacePath?:string):Result {
  const project=directory(projectPath);
  if(exists(join(project.path,'workspace.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Expected a project root only.');
  const projectRaw=bytesAt(project,'project.json','DESCRIPTOR_MISSING');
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
  const verified=selected.map(p=>{
    const local=contractBytes(project,p);
    if(sha(local)!==p.sha256)fail('PIN_CHANGED',1,'Local contract bytes differ from declared pin.');
    if(registry&&index){
      const entry=index.entries.get(key(p));
      if(!entry)fail('REGISTRY_PIN_MISSING',1,'Pinned identity/version not published in explicit registry.');
      if(entry.sha256!==p.sha256)fail('REGISTRY_PIN_CHANGED',1,'Registry entry differs from independently declared pin.');
      if(!contractBytes(registry,p).equals(local))fail('REGISTRY_INTEGRITY',1,'Selected registry bytes differ from exact local pin.');
    }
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
  return {code:'CONTRACT_PINS_VALID',detail:'Exact declared contract bytes verified; no schema admission, instance validation, publication or production certification.',
    data:{projectId:descriptor.projectId,scope:workspace?'explicit-workspace':'standalone',pins:verified,
      checks:{local:'exact-bytes',registry:registry?'selected-pins-only':'not-checked',schema:'not-checked',production:'unsupported'}}};
}
