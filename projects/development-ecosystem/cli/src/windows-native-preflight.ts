// Experimental, opt-in, read-only native query for a fixture or admitted pilot.
// No CLI flags, no use from public apply, no user-selected script or executable.
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {lstatSync,realpathSync} from 'node:fs';
import {dirname,basename,join,parse,sep,win32} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {WriterFault, type PreflightTarget} from './writer-fs.ts';

type Kind='directory'|'file';
export type NativeTarget=PreflightTarget;
type Entry=NativeTarget&{ino:string;dev:string};
type PathRequest={version:1;nonce:string;root:string;entries:NativeTarget[]};
export type NativeRequest=Omit<PathRequest,'entries'>&{entries:Entry[]};
type NativeResult={status:number|null;stdout:string|null;stderr:string|null;error?:unknown};
const refuse=(code:string):never=>{throw new WriterFault('native-preflight',code);};
const decimal=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,19})$/.test(v)&&BigInt(v)<=18446744073709551615n;
const exact=(v:unknown,keys:string[]):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const knownFailures=new Set(['PLATFORM_UNVERIFIED','REQUEST_INVALID','PATH_OUTSIDE_FIXTURE','ANCESTOR_UNVERIFIED','VOLUME_UNVERIFIED','NATIVE_OPEN_REFUSED','REPARSE_UNVERIFIED','OBJECT_TYPE_UNVERIFIED','CASE_MODE_UNVERIFIED','EXACT_ID_UNVERIFIED','PILOT_ROOT_REQUIRED','BRIDGE_FAILED']);

// Pure verifier is separately tested with malformed and inconsistent transcripts.
// No success from an unknown schema, wrong nonce, wrong row count/order, identity,
// volume, malformed decimal representation, timeout, missing process or stderr.
function parseNativePreflight(request:PathRequest,result:NativeResult):string[]{
  if(result.error)refuse((result.error as NodeJS.ErrnoException).code==='ETIMEDOUT'?'BRIDGE_TIMEOUT':'BRIDGE_UNAVAILABLE');
  if(result.stderr?.trim()||typeof result.stdout!=='string'||Buffer.byteLength(result.stdout)>65536)refuse('BRIDGE_PROTOCOL');
  let v:unknown;
  try{v=JSON.parse(result.stdout!);}catch{return refuse('BRIDGE_PROTOCOL');}
  // All protocol values are ASCII and compact JSON. Reject duplicate keys or
  // noncanonical representations rather than silently accepting JSON.parse's last value.
  if(JSON.stringify(v)!==result.stdout!.trim())refuse('BRIDGE_PROTOCOL');
  if(result.status!==0){
    if(exact(v,['version','ok','code'])&&v.version===1&&v.ok===false&&typeof v.code==='string'&&knownFailures.has(v.code))return refuse(v.code);
    return refuse('BRIDGE_FAILED');
  }
  if(!exact(v,['version','nonce','ok','rows'])||v.version!==1||v.nonce!==request.nonce||v.ok!==true||!Array.isArray(v.rows)||v.rows.length!==request.entries.length||v.rows.length===0)return refuse('BRIDGE_PROTOCOL');
  let volume:string|undefined;const identities:string[]=[];
  for(let i=0;i<request.entries.length;i++){
    const row=v.rows[i],expected=request.entries[i];
    if(!exact(row,['index','kind','ino','volume'])||row.index!==i||row.kind!==expected.kind||!decimal(row.ino)||row.ino==='0'||!decimal(row.volume))return refuse('BRIDGE_PROTOCOL');
    identities.push(row.ino);
    if(volume===undefined)volume=row.volume;else if(row.volume!==volume)refuse('VOLUME_UNVERIFIED');
  }
  return identities;
}
export function verifyNativePreflight(request:NativeRequest,result:NativeResult):void{
  const ids=parseNativePreflight(request,result);
  for(let i=0;i<ids.length;i++)if(ids[i]!==request.entries[i].ino)refuse('EXACT_ID_UNVERIFIED');
}
function snapshot(path:string,kind:Kind):Entry{
  let st;
  try{st=lstatSync(path,{bigint:true});}catch{return refuse('NATIVE_OPEN_REFUSED');}
  if(st.isSymbolicLink()||st.ino===0n||(kind==='directory'?!st.isDirectory():!st.isFile()||st.nlink!==1n))refuse('OBJECT_TYPE_UNVERIFIED');
  return {path,kind,ino:st.ino.toString(),dev:st.dev.toString()};
}
const unsafeSegment=(s:string)=>/[<>:"|?*\x00-\x1f]/.test(s)||/[. ]$/.test(s)||/^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(s);
function validateLocal(path:string):void{
  if(!/^[A-Za-z]:\\/.test(path)||path.includes('/')||path.length>1024||win32.resolve(path)!==path||path.slice(3).split('\\').some(unsafeSegment))refuse('REQUEST_INVALID');
}
type Scope='Fixture'|'Pilot';
export const pilotRootName=(name:string):boolean=>/^ud-win-pilot-[a-z0-9][a-z0-9-]{0,47}$/.test(name);
function pathsFor(root:string,targets:readonly NativeTarget[],scope:Scope):PathRequest{
  if(process.platform!=='win32')refuse('PLATFORM_UNVERIFIED');
  validateLocal(root);
  if(scope==='Fixture'){
    if(dirname(root)!==realpathSync(tmpdir())||!/^ud-win-candidate-[A-Za-z0-9]{6}$/.test(basename(root)))refuse('PATH_OUTSIDE_FIXTURE');
  }else if(!pilotRootName(basename(root)))refuse('PILOT_ROOT_REQUIRED');
  if(targets.length===0||targets.length>16)refuse('REQUEST_INVALID');
  const entries=new Map<string,NativeTarget>();
  const add=(path:string,kind:Kind)=>{
    if(entries.size>=64&&!entries.has(path))refuse('REQUEST_INVALID');
    const prior=entries.get(path);
    if(prior){if(prior.kind!==kind)refuse('REQUEST_INVALID');return;}
    entries.set(path,{path,kind});
  };
  for(const target of targets){
    validateLocal(target.path);
    if(target.path!==root&&!target.path.startsWith(root+sep))refuse('PATH_OUTSIDE_FIXTURE');
    if(target.kind==='file'&&target.path===root)refuse('PATH_OUTSIDE_FIXTURE');
    const drive=parse(target.path).root;let current=drive;
    add(current,'directory');
    const parts=target.path.slice(drive.length).split(sep);
    for(let i=0;i<parts.length;i++){current=join(current,parts[i]);add(current,i===parts.length-1?target.kind:'directory');}
  }
  return {version:1,nonce:randomBytes(16).toString('hex'),root,entries:[...entries.values()]};
}
function nodeRequest(paths:PathRequest):NativeRequest{
  const entries=paths.entries.map(({path,kind})=>snapshot(path,kind));
  if(entries.some(e=>e.dev!==entries[0].dev))refuse('VOLUME_UNVERIFIED');
  return {...paths,entries};
}
function invokeNative(req:PathRequest,scope:Scope):NativeResult{
  const systemRoot=process.env.SystemRoot;
  if(!systemRoot||!win32.isAbsolute(systemRoot)||!(/^[A-Za-z]:\\/.test(systemRoot)))return refuse('BRIDGE_UNAVAILABLE');
  const exe=join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const script=fileURLToPath(new URL('./windows-native-preflight.ps1',import.meta.url));
  // Only ASCII JSON on stdin, including escaped non-ASCII path characters.
  // Avoid Windows PowerShell code-page decoding ambiguity without shell quoting.
  const input=JSON.stringify({version:req.version,nonce:req.nonce,root:req.root,entries:req.entries.map(({path,kind})=>({path,kind}))}).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  if(Buffer.byteLength(input)>65536)refuse('REQUEST_INVALID');
  return spawnSync(exe,['-NoLogo','-NoProfile','-NonInteractive','-File',script,...(scope==='Pilot'?['-Scope','Pilot']:[])],{input,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:65536,shell:false});
}
function performPreflight(root:string,targets:readonly NativeTarget[],scope:Scope):{checks:number;elapsedMs:number}{
  const start=performance.now();
  const req=nodeRequest(pathsFor(root,targets,scope));
  const result=invokeNative(req,scope);
  verifyNativePreflight(req,result);
  for(const expected of req.entries){
    const current=snapshot(expected.path,expected.kind);
    if(current.ino!==expected.ino||current.dev!==expected.dev)refuse('EXACT_ID_UNVERIFIED');
  }
  return {checks:req.entries.length,elapsedMs:performance.now()-start};
}

// Separate, explicit internal admission path; default fixture remains self-minted.
export function nativePreflight(root:string,targets:readonly NativeTarget[]){return performPreflight(root,targets,'Fixture');}
export function nativePilotPreflight(root:string,targets:readonly NativeTarget[]){return performPreflight(root,targets,'Pilot');}

// Initial selected-root classification: native drive and ancestor checks first;
// no Node filesystem read or write to an unadmitted drive. Then match the native
// facts to Node and repeat the before/after identity check, pinning the root.
export function admitNativePilotRoot(root:string):{dev:bigint;ino:bigint}{
  const paths=pathsFor(root,[{path:root,kind:'directory'}],'Pilot');
  const result=invokeNative(paths,'Pilot');
  parseNativePreflight(paths,result);
  const req=nodeRequest(paths);
  verifyNativePreflight(req,result);
  verifyNativePreflight(req,invokeNative(req,'Pilot'));
  for(const expected of req.entries){
    const actual=snapshot(expected.path,expected.kind);
    if(actual.ino!==expected.ino||actual.dev!==expected.dev)refuse('EXACT_ID_UNVERIFIED');
  }
  const entry=req.entries.find(item=>item.path===root)!;
  return {dev:BigInt(entry.dev),ino:BigInt(entry.ino)};
}
