// Internal filesystem boundary. Native observations do not authorize a writer.
// All mutation primitives remain gated to Linux; Windows/macOS are plan-only.
import { constants, openSync, closeSync, fsyncSync, writeFileSync, mkdirSync, renameSync, unlinkSync, rmdirSync } from 'node:fs';

type FlushPhase='open'|'sync'|'close'|'complete';
export type DirectoryCapability={
  platform:NodeJS.Platform;
  requiredFlags:boolean;
  phase:FlushPhase;
  code:string|null;
  usable:boolean;
};

function nativeCode(error:unknown):string {
  const code=(error as NodeJS.ErrnoException | null)?.code;
  return typeof code==='string'&&/^[A-Z][A-Z0-9_]{0,63}$/.test(code)?code:'UNKNOWN';
}

// Probe an existing, already-validated directory. On hosts missing the Linux
// flags, O_RDONLY only provides observational evidence, NEVER strict support.
export function observeDirectorySync(path:string):DirectoryCapability {
  const requiredFlags=typeof constants.O_DIRECTORY==='number'&&typeof constants.O_NOFOLLOW==='number'
    && constants.O_DIRECTORY!==0&&constants.O_NOFOLLOW!==0;
  const flags=constants.O_RDONLY|(requiredFlags?constants.O_DIRECTORY|constants.O_NOFOLLOW:0);
  const result=(phase:FlushPhase,code:string|null):DirectoryCapability=>({
    platform:process.platform,requiredFlags,phase,code,
    usable:process.platform==='linux'&&requiredFlags&&phase==='complete'&&code===null
  });
  let fd:number;
  try{fd=openSync(path,flags);}catch(e){return result('open',nativeCode(e));}
  let syncError:string|null=null;
  try{fsyncSync(fd);}catch(e){syncError=nativeCode(e);}
  try{closeSync(fd);}catch(e){return result('close',nativeCode(e));}
  return syncError?result('sync',syncError):result('complete',null);
}

export class WriterFault extends Error {
  phase:string;
  code:string;
  constructor(phase:string,code:string){
    super('Filesystem operation failed ('+phase+', '+code+').');
    this.phase=phase;this.code=code;
  }
}
function linuxOnly():void{
  if(process.platform!=='linux')throw new WriterFault('platform','PLATFORM_UNVERIFIED');
}
function attempt<T>(phase:string,fn:()=>T):T{
  try{return fn();}catch(e){throw new WriterFault(phase,nativeCode(e));}
}
export type PreflightTarget={path:string;kind:'directory'|'file'};
export type WriterFilesystem={
  preflightDirectory(path:string):void;
  // Optional experimental operation-scoped grouping. Read-only paths must not
  // be opened for write or flushed; the ordinary adapter keeps its old path.
  preflightPaths?(writable:readonly string[],readOnly:readonly PreflightTarget[]):void;
  syncDirectory(path:string):void;
  createDirectory(path:string):void;
  writeExclusive(path:string,content:string):void;
  replaceManifest(source:string,destination:string):void;
  removeJournal(path:string):void;
  removeLock(path:string):void;
};
function strictDirectorySync(path:string):void {
  linuxOnly();
  const capability=observeDirectorySync(path);
  if(!capability.usable)throw new WriterFault('directory-'+capability.phase,capability.code??'FLAGS_UNAVAILABLE');
}
export const nativeWriter:Readonly<WriterFilesystem>=Object.freeze({
  preflightDirectory:strictDirectorySync,
  syncDirectory:strictDirectorySync,
  createDirectory(path:string){
    linuxOnly();attempt('mkdir',()=>mkdirSync(path,{mode:0o700}));
  },
  writeExclusive(path:string,content:string){
    linuxOnly();
    const fd=attempt('file-open',()=>openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600));
    try{attempt('file-write',()=>writeFileSync(fd,content,'utf8'));attempt('file-sync',()=>fsyncSync(fd));}
    finally{attempt('file-close',()=>closeSync(fd));}
  },
  replaceManifest(source:string,destination:string){
    linuxOnly();attempt('manifest-replace',()=>renameSync(source,destination));
  },
  removeJournal(path:string){
    linuxOnly();attempt('journal-remove',()=>unlinkSync(path));
  },
  removeLock(path:string){
    linuxOnly();attempt('lock-remove',()=>rmdirSync(path));
  }
});
