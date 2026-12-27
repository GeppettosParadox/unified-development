import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, mkdirSync, openSync, writeFileSync, fsyncSync, closeSync, renameSync, unlinkSync, rmdirSync, constants } from 'node:fs';
import { resolve, join, dirname, basename, parse, sep } from 'node:path';
import { fail, Failure, id, canonical, hash, validateDescriptor, readDescriptor, readDescriptorBytes, exists, type Dict, type Result } from './core.ts';

type Identity={path:string;dev:number;ino:number};
type FileEntry={path:string;content:string};
type Member={projectId:string;path:string};
type Options={command:string;name:string;profile?:string;workspace?:string;mode?:string};
type Plan={
 version:2;operation:string;target:string;parent:Identity;workspace:Identity|null;
 files:FileEntry[];directories:string[];memberUpdate:{before:string;content:string}|null;
 registeredDescriptorDigest:string|null;writes:number;applySupported:boolean;digest:string;
};
const digestBytes=(bytes:Buffer):string=>createHash('sha256').update(bytes).digest('hex');
function directory(path:string):Identity {
  const p=resolve(path), root=parse(p).root;
  let cur=root;
  for(const part of p.slice(root.length).split(sep).filter(Boolean)){
    cur=join(cur,part);
    const st=lstatSync(cur);
    if(st.isSymbolicLink()||!st.isDirectory())fail('PATH_UNSAFE',1,'Existing path component is not a real directory.');
  }
  const st=lstatSync(p);
  if(!st.isDirectory()||st.isSymbolicLink())fail('PATH_UNSAFE',1,'Expected real directory.');
  return {path:p,dev:st.dev,ino:st.ino};
}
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
function projectAt(root:string,expected?:string):Dict {
  directory(root);
  if(exists(join(root,'workspace.json')))fail('DESCRIPTOR_AMBIGUOUS',1,'Project root contains a workspace descriptor.');
  const d=validateDescriptor(readDescriptor(join(root,'project.json')),'project');
  if(expected!==undefined&&d.projectId!==expected)fail('MEMBER_ID_MISMATCH',1,'Project identity differs from membership.');
  fileRole(root,(d.roles as Dict).entry as string);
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
  return {code:checkFiles?'FILES_VALID':'METADATA_VALID',detail:checkFiles?'Declared role files and registered project identities checked; runtime and production readiness not verified.':'Descriptor metadata valid; native files, contracts and production readiness not verified.',data:{kind,descriptor,recoveryPending:kind==='workspace'&&exists(join(root,'.ud-lock')),checks:{metadata:'pass',native:checkFiles?'role-files-only':'not-checked',production:'unsupported'}}};
}
export function makePlan(o:Options):Plan {
  if(!['init','create','register'].includes(o.command)||((o.command==='register')&&!o.workspace)||(o.command==='init'&&o.workspace))fail('USAGE',2,'Unsupported plan operation or scope.');
  if(!id(o.name))fail('IDENTIFIER_INVALID',2,'Use a lowercase project/workspace identifier (letters, digits, hyphens).');
  if(o.command==='create'&&o.profile!=='static-web')fail('PROFILE_UNSUPPORTED',1,'Only static-web is supported in M1.');
  if(o.mode&&o.mode!=='prototype'&&o.mode!=='draft')fail('MODE_UNSUPPORTED',1,'Only prototype and draft metadata may be created.');
  let parent=directory(process.cwd()),workspace:Identity|null=null,memberUpdate:Plan['memberUpdate']=null,registeredDescriptorDigest:string|null=null;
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
    if(readdirSync(parent.path).filter(n=>n.toLowerCase()===o.name).length!==1)fail('TARGET_COLLISION',1,'Project path missing or case ambiguous.');
    projectAt(target,o.name);
    registeredDescriptorDigest=digestBytes(readDescriptorBytes(join(target,'project.json')));
  }else{
    absent(parent.path,o.name);
    if(o.command==='init'){
      directories.push('projects');
      files.push({path:'workspace.json',content:canonical({manifestVersion:1,workspaceId:o.name,projectsRoot:'projects',members:[]})});
    }else{
      files.push({path:'index.html',content:'<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>New project</title><main><h1>New project</h1></main></html>\n'});
      files.push({path:'project.json',content:canonical({manifestVersion:1,projectId:o.name,profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:o.mode||'prototype',contractPins:[]})});
    }
  }
  const payload={version:2 as const,operation:o.command,target,parent,workspace,files,directories,memberUpdate,registeredDescriptorDigest,writes:0,applySupported:process.platform==='linux'};
  return {...payload,digest:hash(payload)};
}
function syncDir(path:string):void {
  const fd=openSync(path,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
  try{fsyncSync(fd);}finally{closeSync(fd);}
}
function newFile(path:string,content:string):void {
  const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  try{writeFileSync(fd,content,'utf8');fsyncSync(fd);}finally{closeSync(fd);}
}
function writeTree(p:Plan,checkpoint:(name:string)=>void):void {
  sameDirectory(p.parent);absent(p.parent.path,basename(p.target));
  mkdirSync(p.target,{mode:0o700});syncDir(p.parent.path);
  checkpoint('directory-created');
  for(const d of p.directories)mkdirSync(join(p.target,d),{mode:0o700});
  for(const f of p.files){newFile(join(p.target,f.path),f.content);checkpoint('file:'+f.path);}
  for(const d of p.directories)syncDir(join(p.target,d));
  syncDir(p.target);
}
function commitMember(p:Plan,checkpoint:(name:string)=>void):void {
  if(!p.workspace||!p.memberUpdate)fail('PLAN_INVALID',1,'Missing membership plan.');
  const workspace=p.workspace!, update=p.memberUpdate!;
  sameDirectory(workspace);
  const dest=join(workspace.path,'workspace.json'),lock=join(workspace.path,'.ud-lock');
  if(digestBytes(readDescriptorBytes(dest))!==update.before)fail('PLAN_CHANGED',1,'Workspace changed; existing project preserved.');
  const temp=join(lock,'workspace.next.json');
  newFile(temp,update.content);syncDir(lock);
  checkpoint('membership-staged');
  if(digestBytes(readDescriptorBytes(dest))!==update.before)fail('PLAN_CHANGED',1,'Workspace changed before commit; existing project preserved.');
  renameSync(temp,dest);syncDir(workspace.path);syncDir(lock);
  checkpoint('membership-committed');
}
// Checkpoint injection is an internal test seam, never exposed as a CLI flag.
// Trust model: local Linux owner-controlled directory, cooperating writers. This is
// not a sandbox against hostile concurrent path changes or external manifest edits.
export function applyPlan(o:Options,reviewed:string,checkpoint:(name:string)=>void=()=>{}):Result {
  if(process.platform!=='linux')fail('PLATFORM_UNVERIFIED',1,'Writes are enabled only on tested Linux; use a read-only plan elsewhere.');
  const reviewedPlan=makePlan(o);
  if(reviewedPlan.digest!==reviewed)fail('PLAN_CHANGED',1,'Digest does not match the current plan; review again.');
  if(!reviewedPlan.workspace){
    try{writeTree(reviewedPlan,checkpoint);}
    catch(e){if(e instanceof Failure)throw e;return fail('APPLY_INCOMPLETE',3,'Creation failed; inspect the target. Partial files are preserved, never overwritten.');}
  }else{
    const ws=reviewedPlan.workspace, lock=join(ws.path,'.ud-lock');
    sameDirectory(ws);
    try{mkdirSync(lock,{mode:0o700});}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')fail('WORKSPACE_LOCKED',1,'Workspace is locked; inspect and recover manually before retrying.');throw e;}
    let completed=false, journalReady=false, mutationStarted=false;
    try {
      syncDir(ws.path);
      newFile(join(lock,'operation.json'),canonical({version:1,operation:o.command,target:o.name,digest:reviewed,workspaceBefore:reviewedPlan.memberUpdate?.before}));
      syncDir(lock);journalReady=true;
      const p=makePlan(o);
      if(p.digest!==reviewed)fail('PLAN_CHANGED',1,'Plan changed while obtaining lock.');
      mutationStarted=true;
      if(o.command==='create')writeTree(p,checkpoint);
      else {
        projectAt(p.target,o.name);
        if(digestBytes(readDescriptorBytes(join(p.target,'project.json')))!==p.registeredDescriptorDigest)fail('PLAN_CHANGED',1,'Project descriptor changed.');
      }
      checkpoint('project-ready');
      commitMember(p,checkpoint);
      completed=true;
    }catch(e){
      // A replan failure after a durable journal but before mutation can release our own lock.
      if(journalReady&&!mutationStarted){
        try{unlinkSync(join(lock,'operation.json'));rmdirSync(lock);syncDir(ws.path);}
        catch{fail('RECOVERY_REQUIRED',3,'Lock cleanup failed; inspect workspace before retrying.');}
        throw e;
      }
      // Retain lock and journal after an uncertain operation; never delete project data.
      if(e instanceof Failure)throw new Failure(e.code,e.exit,e.message+' Lock retained; review recovery instructions.');
      fail('APPLY_INCOMPLETE',3,'Managed operation interrupted. Lock, journal and project files retained; follow recovery instructions.');
    }finally{
      if(completed){
        try{unlinkSync(join(lock,'operation.json'));rmdirSync(lock);syncDir(ws.path);}
        catch{return fail('RECOVERY_REQUIRED',3,'Membership committed but lock cleanup failed; inspect workspace before retrying.');}
      }
    }
  }
  return {code:'APPLIED',detail:'Reviewed plan applied; no dependencies installed or production admission performed.',data:{target:reviewedPlan.target,operation:o.command,digest:reviewed,registered:!!reviewedPlan.memberUpdate}};
}
