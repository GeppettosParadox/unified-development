import { createHash } from 'node:crypto';
import { lstatSync, readdirSync } from 'node:fs';
import { nativeWriter, WriterFault, type WriterFilesystem, type PreflightTarget } from './writer-fs.ts';
import { withWindowsFilesystemFixture, withWindowsPilotFilesystem, type WindowsFixture, type NativeStats, type WindowsFixtureOptions } from './windows-writer-fixture.ts';
import { resolve, join, dirname, basename, sep, relative as pathRelative, isAbsolute } from 'node:path';
import { fail, Failure, id, canonical, hash, validateDescriptor, readDescriptor, readDescriptorBytes, exists, directory, type Dict, type Result } from './core.ts';

import { PLAN_VERSIONS, checkReviewedPlan, type Identity, type PlanOperation } from './plan-versions.ts';
import { profileFiles, type FileEntry } from './profiles.ts';
import {pins,selectTrustedPins,admittedProject,contractPath,type Pin} from './contract-pins.ts';
import { isProfile, PROFILES, type ProfileId } from './catalog.ts';
type Member={projectId:string;path:string};
type Options={command:string;name:string;profile?:string;workspace?:string;mode?:string;pinsFile?:string;registryDigest?:string};
type Plan={
 version:3|4;operation:Exclude<PlanOperation,'export'>;target:string;parent:Identity;workspace:Identity|null;
 files:FileEntry[];directories:string[];memberUpdate:{before:string;content:string}|null;
 registeredDescriptorDigest:string|null;governance?:{registryDigest:string;pins:Pin[]};writes:number;applySupported:boolean;digest:string;
};
const digestBytes=(bytes:Buffer):string=>createHash('sha256').update(bytes).digest('hex');
function sameDirectory(expected:Identity):void {
  const actual=directory(expected.path);
  if(actual.dev!==expected.dev||actual.ino!==expected.ino)fail('PLAN_CHANGED',1,'Directory identity changed; review a new plan.');
}
function absent(parent:string,name:string):void {
  if(readdirSync(parent).some(n=>n.toLowerCase()===name.toLowerCase()))fail('TARGET_EXISTS',1,'Target or case-equivalent name already exists; nothing will be overwritten.');
}
function fileRole(root:string,role:string):void {
  const target=join(root,...role.split('/'));
  directory(dirname(target));
  if(!exists(target))fail('ROLE_MISSING',1,'Mapped entry file does not exist.');
  const st=lstatSync(target);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)fail('ROLE_UNSAFE',1,'Mapped entry is not a regular, unlinked file.');
}
function projectAt(root:string,expected?:string,allowPins=false):Dict {
  directory(root);
  if(exists(join(root,'workspace.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Project root contains a workspace descriptor.');
  const d=validateDescriptor(readDescriptor(join(root,'project.json')),'project',allowPins);
  if(expected!==undefined&&d.projectId!==expected)fail('MEMBER_ID_MISMATCH',1,'Project identity differs from membership.');
  for(const role of Object.values(d.roles as Dict))fileRole(root,role as string);
  return d;
}
function workspaceAt(path:string):{identity:Identity;descriptor:Dict;before:string;projects:Identity} {
  const identity=directory(path);
  if(exists(join(identity.path,'project.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Workspace root also contains a project descriptor.');
  const file=join(identity.path,'workspace.json');
  const before=digestBytes(readDescriptorBytes(file));
  const descriptor=validateDescriptor(readDescriptor(file),'workspace');
  if(digestBytes(readDescriptorBytes(file))!==before)fail('PLAN_CHANGED',1,'Workspace changed during inspection.');
  // Scoped writer only supports the canonical projects directory. Existing alternative
  // mappings remain readable through metadata inspection.
  if(descriptor.projectsRoot!=='projects')fail('LAYOUT_UNSUPPORTED',1,'Managed writes require the canonical projects directory.');
  const projects=directory(join(identity.path,'projects'));
  return {identity,descriptor,before,projects};
}
export function inspect(path:string,checkFiles=false):Result {
  const root=directory(path).path;
  const w=join(root,'workspace.json'),p=join(root,'project.json');
  const hasW=exists(w),hasP=exists(p);
  if(hasW&&hasP)fail('DESCRIPTOR_AMBIGUOUS',1,'Both descriptor types present; choose one explicit root.');
  if(!hasW&&!hasP)fail('DESCRIPTOR_MISSING',1,'No supported descriptor found.');
  const kind=hasW?'workspace':'project';
  const descriptor=validateDescriptor(readDescriptor(hasW?w:p),kind);
  if(checkFiles){
    if(kind==='project')projectAt(root);
    else {
      directory(join(root,descriptor.projectsRoot as string));
      for(const m of descriptor.members as Member[])projectAt(join(root,...m.path.split('/')),m.projectId);
    }
  }
  const recoveryPending=kind==='workspace'&&exists(join(root,'.ud-lock'));
  const detail=checkFiles?'Declared role files and registered project identities checked; runtime and production readiness not verified.':'Descriptor metadata valid; native files, contracts and production readiness not verified.';
  return {code:checkFiles?'FILES_VALID':'METADATA_VALID',detail:detail+(recoveryPending?' Workspace lock present; recover manually before applying any plan.':''),data:{kind,descriptor,recoveryPending,checks:{metadata:'pass',native:checkFiles?'role-files-only':'not-checked',production:'unsupported'}}};
}
export function makePlan(o:Options):Plan {return planCore(o);}
function planCore(o:Options,ownWorkspaceLock=false):Plan {
  if(!['init','create','register'].includes(o.command)||((o.command==='register')&&!o.workspace)||(o.command==='init'&&o.workspace))fail('USAGE',2,'Unsupported plan operation or scope.');
  if((o.pinsFile!==undefined&&(o.command!=='create'||!o.workspace||!o.registryDigest))||(o.registryDigest!==undefined&&(!o.workspace||(!o.pinsFile&&o.command!=='register'))))fail('USAGE',2,'Governed create requires --workspace, --pins and --registry-digest; governed register requires --workspace and --registry-digest.');
  if(!id(o.name))fail('IDENTIFIER_INVALID',2,'Use a lowercase project/workspace identifier (letters, digits, hyphens).');
  if(o.command==='create'&&!isProfile(o.profile))fail('PROFILE_UNSUPPORTED',1,'Choose static-web or react-ts.');
  if(o.mode&&o.mode!=='prototype'&&o.mode!=='draft')fail('MODE_UNSUPPORTED',1,'Only prototype and draft metadata may be created.');
  let parent=directory(process.cwd()),workspace:Identity|null=null,memberUpdate:Plan['memberUpdate']=null,registeredDescriptorDigest:string|null=null;
  let governance:Plan['governance'];
  const files:FileEntry[]=[],directories:string[]=[];
  if(o.workspace){
    const w=workspaceAt(o.workspace);parent=w.projects;workspace=w.identity;
    const members=w.descriptor.members as Member[];
    if(members.some(m=>m.projectId===o.name||m.path.toLowerCase()==='projects/'+o.name))fail('MEMBER_EXISTS',1,'Project is already registered.');
    const next={...w.descriptor,members:[...members,{projectId:o.name,path:'projects/'+o.name}].sort((a,b)=>a.projectId<b.projectId?-1:a.projectId>b.projectId?1:0)};
    validateDescriptor(next,'workspace');
    memberUpdate={before:w.before,content:canonical(next)};
    if(Buffer.byteLength(memberUpdate.content)>65536)fail('CONFIG_SIZE',2,'Updated workspace descriptor exceeds byte limit.');
  }
  const target=join(parent.path,o.name);
  if(o.command==='register'){
    const aliases=readdirSync(parent.path).filter(n=>n.toLowerCase()===o.name);
    if(aliases.length!==1||aliases[0]!==o.name)fail('TARGET_COLLISION',1,'Project path missing or case ambiguous; exact identifier spelling required.');
    const d=projectAt(target,o.name,!!o.registryDigest);
    registeredDescriptorDigest=digestBytes(readDescriptorBytes(join(target,'project.json')));
    if(o.registryDigest){
      const state=admittedProject(target,registeredDescriptorDigest);
      if(!state.pins.length)fail('PIN_INVALID',1,'Governed registration requires nonempty pins.');
      const expected=selectTrustedPins(o.workspace!,o.registryDigest,state.pins,ownWorkspaceLock);
      for(const [path,bytes] of state.files)if(!bytes.equals(expected.get(path)!))fail('REGISTRY_INTEGRITY',1,'Project differs from reviewed registry.');
      governance={registryDigest:o.registryDigest,pins:state.pins};
    } else if((d.contractPins as unknown[]).length)fail('PIN_UNSUPPORTED',1,'Governed registration requires explicit baseline.');
  }else{
    absent(parent.path,o.name);
    if(o.command==='init'){
      directories.push('projects');
      files.push({path:'workspace.json',content:canonical({manifestVersion:1,workspaceId:o.name,projectsRoot:'projects',members:[]})});
    }else{
      const profile=profileFiles(o.profile as ProfileId,o.name,o.mode||'prototype');
      files.push(...profile.files);directories.push(...profile.directories);
      if(o.pinsFile){
        const selectedPath=resolve(o.pinsFile);
        directory(dirname(selectedPath));
        const selected=pins(readDescriptor(selectedPath)).sort((a,b)=>a.contractId<b.contractId?-1:a.contractId>b.contractId?1:0);
        if(!selected.length)fail('PIN_INVALID',1,'Governed creation requires nonempty pins.');
        const snapshots=selectTrustedPins(o.workspace!,o.registryDigest!,selected,ownWorkspaceLock);
        const descriptor=files.find(f=>f.path==='project.json')!;
        descriptor.content=canonical({...JSON.parse(descriptor.content),contractPins:selected});
        if(Buffer.byteLength(descriptor.content)>65536)fail('CONFIG_SIZE',2,'Project descriptor exceeds byte limit.');
        for(const [path,bytes] of snapshots){
          const parts=path.split('/');
          for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('/');if(!directories.includes(dir))directories.push(dir);}
          const content=bytes.toString('utf8');
          if(!Buffer.from(content,'utf8').equals(bytes))fail('SCHEMA_JSON',1,'Schema source must remain exact UTF-8.');
          files.push({path,content});
        }
        governance={registryDigest:o.registryDigest!,pins:selected};
      }
    }
  }
  const operation=o.command as Plan['operation'];
  const payload={version:PLAN_VERSIONS[operation],operation,target,parent,workspace,files,directories,memberUpdate,registeredDescriptorDigest,...(governance?{governance}:{}),writes:0,applySupported:process.platform==='linux'};
  return {...payload,digest:hash(payload)};
}
// The capability test is before the first mutation, not part of a read-only
// plan. A later sync can still fail; the existing recovery boundaries apply.
function preflight(writer:WriterFilesystem,paths:string[],readOnly:PreflightTarget[]=[]):void{
  try{
    const writable=[...new Set(paths)];
    if(writer.preflightPaths)writer.preflightPaths(writable,[...new Map(readOnly.map(item=>[item.kind+':'+item.path,item])).values()]);
    else for(const path of writable)writer.preflightDirectory(path);
  }
  catch(e){fail('FILESYSTEM_UNVERIFIED',1,'Required directory sync unavailable; no files created.'+faultDetail(e));}
}
const faultDetail=(e:unknown):string=>e instanceof WriterFault?' '+e.message:'';
function writeTree(p:Pick<Plan,'parent'|'target'|'files'|'directories'>,checkpoint:(name:string)=>void,writer:WriterFilesystem):void {
  sameDirectory(p.parent);absent(p.parent.path,basename(p.target));
  writer.createDirectory(p.target);writer.syncDirectory(p.parent.path);
  checkpoint('directory-created');
  for(const d of p.directories)writer.createDirectory(join(p.target,d));
  for(const f of p.files){writer.writeExclusive(join(p.target,f.path),f.content);checkpoint('file:'+f.path);}
  for(const d of p.directories)writer.syncDirectory(join(p.target,d));
  writer.syncDirectory(p.target);
}
function commitMember(p:Plan,checkpoint:(name:string)=>void,writer:WriterFilesystem,verifyGovernance:()=>void=()=>{}):void {
  if(!p.workspace||!p.memberUpdate)fail('PLAN_INVALID',1,'Missing membership plan.');
  const workspace=p.workspace!, update=p.memberUpdate!;
  sameDirectory(workspace);
  const dest=join(workspace.path,'workspace.json'),lock=join(workspace.path,'.ud-lock');
  if(digestBytes(readDescriptorBytes(dest))!==update.before)fail('PLAN_CHANGED',1,'Workspace changed; existing project preserved.');
  const temp=join(lock,'workspace.next.json');
  writer.writeExclusive(temp,update.content);writer.syncDirectory(lock);
  checkpoint('membership-staged');
  if(digestBytes(readDescriptorBytes(dest))!==update.before)fail('PLAN_CHANGED',1,'Workspace changed before commit; existing project preserved.');
  // Re-read the stage as well as authority. A changed staging file must never
  // replace the prior manifest, even if it retains the same native identity.
  if(!readDescriptorBytes(temp).equals(Buffer.from(update.content,'utf8')))fail('PLAN_CHANGED',1,'Staged membership changed before commit; existing workspace preserved.');
  verifyGovernance();
  writer.replaceManifest(temp,dest);writer.syncDirectory(workspace.path);writer.syncDirectory(lock);
  checkpoint('membership-committed');
}
// Checkpoint and writer injection are internal test seams, never CLI flags.
// The platform guard always runs before either seam can be consulted.
// Trust model: local Linux owner-controlled directory, cooperating writers. This is
// not a sandbox against hostile concurrent path changes or external manifest edits.
export function applyPlan(o:Options,reviewed:string,checkpoint:(name:string)=>void=()=>{},writer:WriterFilesystem=nativeWriter):Result {
  if(process.platform!=='linux')fail('PLATFORM_UNVERIFIED',1,'Writes are enabled only on tested Linux; use a read-only plan elsewhere.');
  return applyPlanCore(o,reviewed,checkpoint,writer);
}
function applyPlanCore(o:Options,reviewed:string,checkpoint:(name:string)=>void,writer:WriterFilesystem):Result{
  if(o.registryDigest&&process.platform!=='linux')fail('PLATFORM_UNVERIFIED',1,'Governed writes are Linux-only, including experimental adapters.');
  const reviewedPlan=makePlan(o);
  checkReviewedPlan(reviewedPlan,reviewed);
  // Experimental native admission covers only the declared existing inputs.
  // Ordinary Linux writer and plan payload remain unchanged.
  const readOnly:PreflightTarget[]=[];
  if(writer.preflightPaths&&reviewedPlan.workspace){
    readOnly.push({path:join(reviewedPlan.workspace.path,'workspace.json'),kind:'file'});
    if(o.command==='register'){
      const root=reviewedPlan.target,descriptor=projectAt(root,o.name);
      const manifest=join(root,'project.json');
      if(digestBytes(readDescriptorBytes(manifest))!==reviewedPlan.registeredDescriptorDigest)fail('PLAN_CHANGED',1,'Project descriptor changed; review a new plan.');
      readOnly.push({path:root,kind:'directory'},{path:manifest,kind:'file'});
      for(const role of Object.values(descriptor.roles as Dict))readOnly.push({path:join(root,...(role as string).split('/')),kind:'file'});
    }
  }
  preflight(writer,[reviewedPlan.parent.path,...(reviewedPlan.workspace?[reviewedPlan.workspace.path]:[])],readOnly);
  if(!reviewedPlan.workspace){
    try{writeTree(reviewedPlan,checkpoint,writer);}
    catch(e){if(e instanceof Failure)throw e;return fail('APPLY_INCOMPLETE',3,'Creation failed; inspect the target. Partial files are preserved, never overwritten.'+faultDetail(e));}
  }else{
    const ws=reviewedPlan.workspace, lock=join(ws.path,'.ud-lock');
    sameDirectory(ws);
    try{writer.createDirectory(lock);}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')fail('WORKSPACE_LOCKED',1,'Workspace is locked; inspect and recover manually before retrying.');throw e;}
    let completed=false, journalReady=false, mutationStarted=false;
    try {
      writer.syncDirectory(ws.path);
      writer.writeExclusive(join(lock,'operation.json'),canonical({version:1,operation:o.command,target:o.name,digest:reviewed,workspaceBefore:reviewedPlan.memberUpdate?.before}));
      writer.syncDirectory(lock);journalReady=true;
      const p=planCore(o,true);
      if(p.digest!==reviewed)fail('PLAN_CHANGED',1,'Plan changed while obtaining lock.');
      mutationStarted=true;
      if(o.command==='create')writeTree(p,checkpoint,writer);
      else {
        projectAt(p.target,o.name,!!p.governance);
        if(digestBytes(readDescriptorBytes(join(p.target,'project.json')))!==p.registeredDescriptorDigest)fail('PLAN_CHANGED',1,'Project descriptor changed.');
      }
      checkpoint('project-ready');
      const verifyGovernance=()=>{if(p.governance){
        const expected=selectTrustedPins(ws.path,p.governance.registryDigest,p.governance.pins,true);
        const expectedDescriptor=p.operation==='create'?digestBytes(Buffer.from(p.files.find(f=>f.path==='project.json')!.content)):p.registeredDescriptorDigest!;
        projectAt(p.target,o.name,true);
        const observed=admittedProject(p.target,expectedDescriptor);
        if(observed.files.size!==expected.size)fail('PIN_CLOSURE',1,'Contract closure changed before membership commit.');
        for(const [path,bytes] of observed.files)if(!bytes.equals(expected.get(path)!))fail('REGISTRY_INTEGRITY',1,'Contract bytes changed before membership commit.');
      }};
      verifyGovernance();
      commitMember(p,checkpoint,writer,verifyGovernance);
      completed=true;
    }catch(e){
      // A replan failure after a durable journal but before mutation can release our own lock.
      if(journalReady&&!mutationStarted){
        try{writer.removeJournal(join(lock,'operation.json'));writer.removeLock(lock);writer.syncDirectory(ws.path);}
        catch(cleanup){fail('RECOVERY_REQUIRED',3,'Lock cleanup failed; inspect workspace before retrying.'+faultDetail(cleanup));}
        throw e;
      }
      // Retain lock and journal after an uncertain operation; never delete project data.
      if(e instanceof Failure)throw new Failure(e.code,e.exit,e.message+' Lock retained; review recovery instructions.');
      fail('APPLY_INCOMPLETE',3,'Managed operation interrupted. Lock and any journal/project files retained; follow recovery instructions.'+faultDetail(e));
    }finally{
      if(completed){
        try{writer.removeJournal(join(lock,'operation.json'));writer.removeLock(lock);writer.syncDirectory(ws.path);}
        catch(cleanup){return fail('RECOVERY_REQUIRED',3,'Membership committed but lock cleanup failed; inspect workspace before retrying.'+faultDetail(cleanup));}
      }
    }
  }
  return {code:'APPLIED',detail:'Reviewed plan applied; no dependencies installed or production admission performed.',data:{target:reviewedPlan.target,operation:o.command,digest:reviewed,registered:!!reviewedPlan.memberUpdate,...(reviewedPlan.governance?{registrySha256:reviewedPlan.governance.registryDigest,
      projectSha256:reviewedPlan.operation==='create'?digestBytes(Buffer.from(reviewedPlan.files.find(f=>f.path==='project.json')!.content)):reviewedPlan.registeredDescriptorDigest}: {})}};
}

// Source export is intentionally closed to the two canonical profile file trees.
// Unknown non-excluded paths require a future explicit closure review.
const EXCLUDED=new Set(['node_modules','dist','.git','.env','.ud-lock']);
const excluded=(name:string)=>EXCLUDED.has(name.toLowerCase())||name.toLowerCase().startsWith('.env.');
type ExportPlan={version:3;operation:'export';source:Identity;parent:Identity;target:string;files:{path:string;sha256:string;bytes:number}[];directories:string[];excluded:string[];governance?:{projectDigest:string;pins:Pin[]};writes:number;applySupported:boolean;digest:string};
function snapshotExport(source:string,destination:string,projectDigest?:string):{plan:ExportPlan;files:FileEntry[]} {
  const root=directory(source),target=resolve(destination),parent=directory(dirname(target));
  if(!id(basename(target)))fail('IDENTIFIER_INVALID',2,'Export destination must end in a lowercase project identifier.');
  // Native path.relative accounts for Windows case aliases and drive roots.
  const fromSource=pathRelative(root.path,target);
  if(fromSource===''||(!isAbsolute(fromSource)&&fromSource!=='..'&&!fromSource.startsWith('..'+sep)))fail('EXPORT_SCOPE',1,'Export target must be outside the source project.');
  absent(parent.path,basename(target));
  const d=projectAt(root.path,undefined,!!projectDigest);
  const governed=projectDigest!==undefined?admittedProject(root.path,projectDigest):undefined;
  if(governed&&!governed.pins.length)fail('PIN_INVALID',1,'Governed export requires nonempty pins.');
  const profile=d.profileId as ProfileId;
  const generated=profileFiles(profile,d.projectId as string,d.mode as string);
  const spec=PROFILES[profile];
  if(Object.entries(spec.roles).some(([key,value])=>(d.roles as Dict)[key]!==value))fail('EXPORT_LAYOUT',1,'Export supports canonical profile role mappings only.');
  if(governed){
    for(const [path,bytes] of governed.files){
      const parts=path.split('/');
      for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('/');if(!generated.directories.includes(dir))generated.directories.push(dir);}
      generated.files.push({path,content:bytes.toString('utf8')});
    }
  }
  const paths=new Set(generated.files.map(f=>f.path));
  const dirs=new Set(generated.directories);
  const skipped:string[]=[];
  function walk(dir:string,prefix:string):void {
    for(const name of readdirSync(dir).sort()){
      const rel=prefix+name;
      if(excluded(name)){skipped.push(rel);continue;}
      if(dirs.has(rel)){directory(join(dir,name));walk(join(dir,name),rel+'/');}
      else if(!paths.has(rel))fail('EXPORT_UNKNOWN_PATH',1,'Unknown source path; export refuses to silently omit potential dependencies.');
    }
  }
  walk(root.path,'');
  const files:FileEntry[]=[],fingerprints:ExportPlan['files']=[];
  for(const entry of generated.files){
    const path=join(root.path,...entry.path.split('/'));
    directory(dirname(path));
    if(!exists(path))fail('EXPORT_MISSING_FILE',1,'Required profile file is missing.');
    // Reuse M1 bounded regular-file reader. No symlink/hardlink traversal.
    const bytes=readDescriptorBytes(path);
    if(governed&&(entry.path==='project.json'?digestBytes(bytes)!==projectDigest:governed.files.has(entry.path)&&!bytes.equals(governed.files.get(entry.path)!)))
      fail('PIN_STATE_CHANGED',1,'Governed source changed during export planning.');
    const content=bytes.toString('utf8');
    if(!Buffer.from(content,'utf8').equals(bytes))fail('EXPORT_ENCODING',1,'Export supports UTF-8 text files only.');
    if(['package.json','package-lock.json','tsconfig.json','.gitignore'].includes(entry.path)&&content!==entry.content)fail('EXPORT_CONFIG_DRIFT',1,'Native configuration changed; this alpha exports the pinned canonical configuration only.');
    files.push({path:entry.path,content});
    fingerprints.push({path:entry.path,sha256:digestBytes(bytes),bytes:bytes.length});
  }
  const payload={version:PLAN_VERSIONS.export,operation:'export' as const,source:root,parent,target,files:fingerprints,directories:generated.directories,excluded:skipped,...(governed?{governance:{projectDigest:projectDigest!,pins:governed.pins}}:{}),writes:0,applySupported:process.platform==='linux'};
  return {plan:{...payload,digest:hash(payload)},files};
}
export function exportPlan(source:string,destination:string,projectDigest?:string):ExportPlan{return snapshotExport(source,destination,projectDigest).plan;}
export function applyExport(source:string,destination:string,reviewed:string,writer:WriterFilesystem=nativeWriter,projectDigest?:string):Result{
  if(process.platform!=='linux')fail('PLATFORM_UNVERIFIED',1,'Writes are enabled only on tested Linux; use a read-only plan elsewhere.');
  return applyExportCore(source,destination,reviewed,writer,()=>{},projectDigest);
}
function applyExportCore(source:string,destination:string,reviewed:string,writer:WriterFilesystem,checkpoint:(name:string)=>void,projectDigest?:string):Result{
  if(projectDigest&&process.platform!=='linux')fail('PLATFORM_UNVERIFIED',1,'Governed export writes are Linux-only.');
  const {plan,files}=snapshotExport(source,destination,projectDigest);
  checkReviewedPlan(plan,reviewed);
  const sourceRoot=plan.source.path;
  const readOnly:PreflightTarget[]=[
    {path:sourceRoot,kind:'directory'},
    ...plan.directories.map((path):PreflightTarget=>({path:join(sourceRoot,...path.split('/')),kind:'directory'})),
    ...plan.files.map(({path}):PreflightTarget=>({path:join(sourceRoot,...path.split('/')),kind:'file'}))
  ];
  preflight(writer,[plan.parent.path],readOnly);
  try{writeTree({...plan,files},checkpoint,writer);}
  catch(e){if(e instanceof Failure)throw e;fail('APPLY_INCOMPLETE',3,'Export interrupted; inspect and preserve partial destination before retrying.'+faultDetail(e));}
  return {code:'EXPORTED',detail:'Reviewed source files copied; no install, native build or secret scan performed.',data:{target:plan.target,digest:reviewed,files:plan.files,excluded:plan.excluded}};
}


// Experimental facade: only the fixture or explicitly admitted disposable pilot
// may reach the shared internal orchestration on Windows. Public guard unchanged.
type WindowsWriterScope={
  root:string;writer:Readonly<WriterFilesystem>;nativeStats:()=>NativeStats;
  plan:(o:Options)=>Plan;exportPlan:(source:string,destination:string)=>ExportPlan;
  apply:(o:Options,reviewed:string,checkpoint?:(name:string)=>void)=>Result;
  export:(source:string,destination:string,reviewed:string,checkpoint?:(name:string)=>void)=>Result;
};
function writerScope(f:WindowsFixture):WindowsWriterScope{return {
    root:f.root,writer:f.writer,nativeStats:f.nativeStats,
    plan(o){
      f.directory(process.cwd());if(o.workspace)f.directory(o.workspace);
      return makePlan(o);
    },
    exportPlan(source,destination){
      f.directory(process.cwd());f.directory(source);f.target(destination);
      return snapshotExport(source,destination).plan;
    },
    apply(o,reviewed,checkpoint=()=>{}){
      f.directory(process.cwd());if(o.workspace)f.directory(o.workspace);
      return applyPlanCore(o,reviewed,checkpoint,f.writer);
    },
    export(source,destination,reviewed,checkpoint=()=>{}){
      f.directory(process.cwd());f.directory(source);f.target(destination);
      return applyExportCore(source,destination,reviewed,f.writer,checkpoint);
    }
};}
export function withWindowsWriterFixture<T>(callback:(fixture:WindowsWriterScope)=>T,options:WindowsFixtureOptions={}):T{
  return withWindowsFilesystemFixture(f=>callback(writerScope(f)),options);
}
export type WindowsPilotScope=Omit<WindowsWriterScope,'writer'>;
export function withWindowsWriterPilot<T>(selected:string,ack:string,callback:(pilot:WindowsPilotScope)=>T):T{
  return withWindowsPilotFilesystem(selected,ack,f=>{
    // No raw mutation primitives exposed from the selected-root pilot facade.
    const {writer,...pilot}=writerScope(f);
    return callback(Object.freeze(pilot));
  });
}

export {directory} from './core.ts';
