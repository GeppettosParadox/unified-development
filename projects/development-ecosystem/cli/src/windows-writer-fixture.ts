// Experimental candidate only. Never passed to the public CLI apply functions.
// Fixture factory owns a fresh OS-temp root; separate pilot entry admits an empty selected root.
// Cooperative, local fixture boundary, NOT a hostile-path sandbox or Win32
// reparse-tag/volume classifier. lstat/realpath cannot replace O_NOFOLLOW.
import { constants, openSync, closeSync, fsyncSync, writeFileSync, mkdirSync, renameSync, unlinkSync, rmdirSync, lstatSync, fstatSync, realpathSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, basename, parse, sep, join } from 'node:path';
import { WriterFault, type WriterFilesystem } from './writer-fs.ts';
import { nativePreflight, nativePilotPreflight, admitNativePilotRoot, pilotRootName, type NativeTarget } from './windows-native-preflight.ts';
import {readDescriptorBytes} from './core.ts';

function fault(phase:string,code:string):never{throw new WriterFault(phase,code);}
function attempt<T>(phase:string,fn:()=>T):T{
  try{return fn();}catch(e){
    if(e instanceof WriterFault)throw e;
    const code=(e as NodeJS.ErrnoException|null)?.code;
    return fault(phase,typeof code==='string'&&/^[A-Z][A-Z0-9_]{0,63}$/.test(code)?code:'UNKNOWN');
  }
}
type Identity={dev:bigint;ino:bigint};
const same=(a:Identity,b:Identity)=>a.dev===b.dev&&a.ino===b.ino&&a.ino!==0n;
const canonicalEqual=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();
const unsafeSegment=(s:string)=>/[<>:"|?*\x00-\x1f]/.test(s)||/[. ]$/.test(s)||/^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(s);
function absoluteLocal(path:string):string{
  // Only explicit drive paths. No UNC/device namespace, drive-relative names,
  // alternate streams, trailing dot/space or path-normalization aliases.
  if(!/^[A-Za-z]:\\/.test(path)||path.includes('/'))fault('path','PATH_UNSAFE');
  const p=resolve(path),root=parse(p).root;
  if(!canonicalEqual(path,p)||p.slice(root.length).split(sep).filter(Boolean).some(unsafeSegment))fault('path','PATH_UNSAFE');
  return p;
}
function existingDirectory(path:string):Identity{
  const p=absoluteLocal(path),root=parse(p).root;
  let cur=root;
  for(const part of [null,...p.slice(root.length).split(sep).filter(Boolean)]){
    if(part!==null)cur=join(cur,part);
    const st=attempt('directory-lstat',()=>lstatSync(cur,{bigint:true}));
    if(st.isSymbolicLink()||!st.isDirectory()||st.ino===0n)fault('directory-lstat','PATH_UNSAFE');
    if(!canonicalEqual(attempt('directory-realpath',()=>realpathSync(cur)),cur))fault('directory-realpath','PATH_UNSAFE');
  }
  return attempt('directory-lstat',()=>lstatSync(p,{bigint:true}));
}
export type NativeStats={calls:number;checks:number;elapsedMs:number};
export type WindowsFixtureOptions={nativePreflight?:boolean|'batched'};
export type WindowsFixture={root:string;writer:Readonly<WriterFilesystem>;directory:(path:string)=>string;target:(path:string)=>string;nativeStats:()=>NativeStats};
// Scope is minted internally, never from caller input. Only synchronous
// callbacks; no asynchronous lifetime or externally supplied fixture root.
export function withWindowsFilesystemFixture<T>(callback:(fixture:WindowsFixture)=>T,options:WindowsFixtureOptions={}):T{
  if(process.platform!=='win32')fault('platform','PLATFORM_UNVERIFIED');
  const parent=absoluteLocal(realpathSync(tmpdir()));
  existingDirectory(parent);
  const root=mkdtempSync(join(parent,'ud-win-candidate-'));
  const rootIdentity=existingDirectory(root);
  try{return withScopedFilesystem(root,rootIdentity,callback,options,nativePreflight);}
  finally{
    // Never follow a substituted fixture root during cleanup.
    if(same(rootIdentity,existingDirectory(root)))rmSync(root,{recursive:true,force:true});
  }
}
export const PILOT_ACK='empty-disposable-local-ntfs';
export function withWindowsPilotFilesystem<T>(selected:string,ack:string,callback:(fixture:WindowsFixture)=>T):T{
  if(process.platform!=='win32')fault('platform','PLATFORM_UNVERIFIED');
  if(ack!==PILOT_ACK)fault('pilot-admission','PILOT_AUTHORIZATION_REQUIRED');
  const root=absoluteLocal(selected);
  if(root!==selected||!pilotRootName(basename(root)))fault('pilot-admission','PILOT_ROOT_REQUIRED');
  // Read-only native classification of every ancestor before examining contents.
  const initial=admitNativePilotRoot(root);
  const rootIdentity=existingDirectory(root);
  if(!same(initial,rootIdentity)||attempt('pilot-realpath',()=>realpathSync(root))!==root)fault('pilot-admission','PATH_CHANGED');
  if(attempt('pilot-list',()=>readdirSync(root)).length!==0)fault('pilot-admission','PILOT_ROOT_NOT_EMPTY');
  // Never remove, auto-clean or reopen a selected root. Caller owns the output.
  return withScopedFilesystem(root,rootIdentity,callback,{nativePreflight:'batched'},nativePilotPreflight);
}
function withScopedFilesystem<T>(root:string,rootIdentity:Identity,callback:(fixture:WindowsFixture)=>T,options:WindowsFixtureOptions,query:typeof nativePreflight):T{
  const cwd=process.cwd();
  let active=true;
  // Fix the experimental opt-in for this fixture lifetime; a caller mutating
  // its options during a checkpoint cannot disable admission mid-operation.
  const batchEnabled=options.nativePreflight==='batched';
  const nativeEnabled=options.nativePreflight===true||batchEnabled;
  function scoped(path:string):string{
    if(!active)fault('scope','FIXTURE_CLOSED');
    const p=absoluteLocal(path);
    // Windows path.relative folds case even for case-sensitive directories.
    // Require the exact self-minted root spelling before any path access.
    if(p!==root&&!p.startsWith(root+sep))fault('scope','PATH_OUTSIDE_FIXTURE');
    if(!same(rootIdentity,existingDirectory(root)))fault('scope','PATH_CHANGED');
    return p;
  }
  function directory(path:string):string{
    const p=scoped(path),st=existingDirectory(p);
    if(st.dev!==rootIdentity.dev)fault('directory-lstat','VOLUME_UNVERIFIED');
    // Fixture plans bind lossless decimal-string identities, never rounded numbers.
    return p;
  }
  function target(path:string):string{
    const p=scoped(path);
    if(canonicalEqual(p,root))fault('scope','PATH_OUTSIDE_FIXTURE');
    directory(dirname(p));
    return p;
  }
  function absent(path:string):string{
    const p=target(path);
    if(attempt('path-list',()=>readdirSync(dirname(p))).some(n=>canonicalEqual(n,basename(p))))fault('exclusive','EEXIST');
    return p;
  }
  function file(path:string):Identity{
    const p=target(path),st=attempt('file-lstat',()=>lstatSync(p,{bigint:true}));
    if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1n||st.ino===0n||st.dev!==rootIdentity.dev)fault('file-lstat','PATH_UNSAFE');
    if(!canonicalEqual(attempt('file-realpath',()=>realpathSync(p)),p))fault('file-realpath','PATH_UNSAFE');
    return st;
  }
  function syncDirectory(path:string):void{
    const p=directory(path),before=existingDirectory(p);
    const fd=attempt('directory-open',()=>openSync(p,constants.O_WRONLY));
    try{
      const opened=attempt('directory-fstat',()=>fstatSync(fd,{bigint:true}));
      if(!opened.isDirectory()||!same(before,opened)||!same(before,existingDirectory(p)))fault('directory-identity','PATH_CHANGED');
      attempt('directory-sync',()=>fsyncSync(fd));
      if(!same(before,existingDirectory(p)))fault('directory-identity','PATH_CHANGED');
    }finally{attempt('directory-close',()=>closeSync(fd));}
  }
  const stats:NativeStats={calls:0,checks:0,elapsedMs:0};
  function nativeCheck(paths:readonly NativeTarget[]):void{
    if(!nativeEnabled)return;
    for(const item of paths){if(item.kind==='directory')directory(item.path);else file(item.path);}
    const observation=query(root,paths);
    stats.calls++;stats.checks+=observation.checks;stats.elapsedMs+=observation.elapsedMs;
  }
  function preflightDirectory(path:string):void{
    nativeCheck([{path,kind:'directory'}]);syncDirectory(path);
  }
  function preflightPaths(writable:readonly string[],readOnly:readonly NativeTarget[]):void{
    if(!batchEnabled){
      // Serial reference, same admission points as batched mode. Read-only
      // source checked after reviewed digest, before any destination mutation.
      for(const target of readOnly)nativeCheck([target]);
      for(const path of writable)preflightDirectory(path);
      return;
    }
    // Only share ancestor observations inside this one synchronous preflight.
    // Native bridge still checks every required ancestry and all identities.
    const paths=[...readOnly,...writable.map((path):NativeTarget=>({path,kind:'directory'}))];
    const identity=(item:NativeTarget):Identity=>item.kind==='file'?file(item.path):existingDirectory(directory(item.path));
    const before=paths.map(identity);
    nativeCheck(paths);
    // Source-only paths must never get a write-access flush.
    for(const path of writable)syncDirectory(path);
    for(let i=0;i<paths.length;i++){
      if(!same(before[i],identity(paths[i])))fault('native-preflight','PATH_CHANGED');
    }
  }
  const writer:Readonly<WriterFilesystem>=Object.freeze({
    preflightDirectory,...(nativeEnabled?{preflightPaths}:{}),syncDirectory,
    createDirectory(path:string){
      const p=absent(path),before=existingDirectory(dirname(p));
      attempt('mkdir',()=>mkdirSync(p,{mode:0o700}));
      directory(p);
      if(!same(before,existingDirectory(dirname(p))))fault('directory-identity','PATH_CHANGED');
    },
    writeExclusive(path:string,content:string){
      const p=absent(path),before=existingDirectory(dirname(p));
      const fd=attempt('file-open',()=>openSync(p,'wx',0o600));
      try{
        const opened=attempt('file-fstat',()=>fstatSync(fd,{bigint:true}));
        if(!opened.isFile()||opened.nlink!==1n||!same(opened,file(p))||!same(before,existingDirectory(dirname(p))))fault('file-identity','PATH_CHANGED');
        attempt('file-write',()=>writeFileSync(fd,content,'utf8'));attempt('file-sync',()=>fsyncSync(fd));
        if(!same(opened,file(p)))fault('file-identity','PATH_CHANGED');
      }finally{attempt('file-close',()=>closeSync(fd));}
    },
    replaceManifest(source:string,destination:string){
      const src=target(source),dest=target(destination),prior=file(src);
      const priorDest=file(dest);
      if(nativeEnabled){
        const stageBytes=readDescriptorBytes(src),authorityBytes=readDescriptorBytes(dest);
        nativeCheck([{path:src,kind:'file'},{path:dest,kind:'file'}]);
        if(!same(prior,file(src))||!same(priorDest,file(dest))||!stageBytes.equals(readDescriptorBytes(src))||!authorityBytes.equals(readDescriptorBytes(dest)))fault('manifest-identity','PATH_CHANGED');
      }
      if(canonicalEqual(src,dest))fault('manifest-replace','PATH_UNSAFE');
      attempt('manifest-replace',()=>renameSync(src,dest));
      if(!same(prior,file(dest)))fault('manifest-identity','PATH_CHANGED');
    },
    removeJournal(path:string){
      const p=target(path);file(p);attempt('journal-remove',()=>unlinkSync(p));
    },
    removeLock(path:string){
      const p=target(path);directory(p);attempt('lock-remove',()=>rmdirSync(p));
    }
  });
  try{
    process.chdir(root);
    return callback({root,writer,directory,target,nativeStats:()=>({...stats})});
  }finally{
    active=false;
    process.chdir(cwd);
  }
}
