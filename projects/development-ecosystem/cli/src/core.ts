import {resolve,parse,join,sep} from 'node:path';
import type {Identity} from './plan-versions.ts';
import { PROFILES, isProfile } from './catalog.ts';
import { createHash } from 'node:crypto';
import { lstatSync, openSync, fstatSync, readSync, closeSync, constants } from 'node:fs';

export type Dict = Record<string, unknown>;
export type Result = { code: string; detail: string; data?: unknown };
export class Failure extends Error {
  code: string; exit: number;
  constructor(code: string, exit: number, detail: string) { super(detail); this.code = code; this.exit = exit; }
}
export function fail(code: string, exit: number, detail: string): never { throw new Failure(code, exit, detail); }
export const plain = (x: unknown): x is Dict => x !== null && typeof x === 'object' && !Array.isArray(x);
export const id = (x: unknown): x is string => typeof x === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(x) && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(x);
export const relative = (x: unknown): x is string => typeof x === 'string' && x.length <= 200 && x.split('/').every(p => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(p) && !p.endsWith('.') && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(p));
const MODE = ['prototype', 'draft', 'production'];

const MAX = 65536;
export const canonical = (x: unknown): string => JSON.stringify(x, null, 2) + '\n';
export const hash = (x: unknown): string => createHash('sha256').update(canonical(x)).digest('hex');

function exact(x: Dict, keys: string[]): void {
  if (Object.keys(x).some(k => !keys.includes(k)) || keys.some(k => !Object.hasOwn(x,k))) fail('CONFIG_FIELDS',2,'Unexpected or missing descriptor fields.');
}
// Strict JSON scanner rejects duplicate keys (including escaped equivalents) and excessive nesting.
// Native JSON.parse remains responsible for token/value semantics.
function strictJson(s: string, exactWire=false): unknown {
  let i = 0;
  const ws = () => { while (i < s.length && /[ \r\n\t]/.test(s[i])) i++; };
  const str = (): string => {
    const start = i++;
    while (i < s.length) {
      const c=s[i++];
      if (c === '\\') { i++; continue; }
      if (c === '"') {
        const decoded=JSON.parse(s.slice(start,i)) as string;
        if(exactWire&&/[\uD800-\uDFFF]/u.test(decoded))fail('WIRE_JSON',2,'Isolated Unicode surrogate.');
        return decoded;
      }
    }
    return fail('CONFIG_JSON',2,'Unterminated JSON string.');
  };
  const value = (depth: number): void => {
    if(depth>(exactWire?64:32)) fail('CONFIG_DEPTH',2,'Descriptor nesting limit exceeded.');
    ws();
    if(s[i]==='"') { str(); return; }
    if(s[i]==='{') {
      i++; ws(); const keys=new Set<string>();
      if(s[i]==='}') {i++; return;}
      for (;;) {
        ws(); if(s[i]!=='"') fail('CONFIG_JSON',2,'Expected object key.');
        const key=str(); if(keys.has(key)) fail('CONFIG_DUPLICATE',2,'Duplicate object key.'); keys.add(key);
        ws(); if(s[i++]!==':') fail('CONFIG_JSON',2,'Expected colon.'); value(depth+1);
        ws(); const sep=s[i++]; if(sep==='}')return; if(sep!==',')fail('CONFIG_JSON',2,'Expected object separator.');
      }
    }
    if(s[i]==='[') {i++;ws();if(s[i]===']'){i++;return;}for(;;){value(depth+1);ws();const sep=s[i++];if(sep===']')return;if(sep!==',')fail('CONFIG_JSON',2,'Expected array separator.');}}
    const m=/^(?:true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/.exec(s.slice(i));
    if(!m) fail('CONFIG_JSON',2,'Malformed JSON value.');
    const token=m![0];
    if(exactWire&& !['true','false','null'].includes(token)&&(!/^(?:0|-?[1-9][0-9]*)$/.test(token)||token.length>17||!Number.isSafeInteger(Number(token))))
      fail('NUMBER_TOKEN',2,'Only exact safe base-10 integer tokens are admitted.');
    i+=token.length;
  };
  try {value(0); ws(); if(i!==s.length) fail('CONFIG_JSON',2,'Trailing JSON content.'); return JSON.parse(s);}
  catch(e){if(e instanceof Failure)throw e;return fail('CONFIG_JSON',2,'Malformed JSON.');}
}

export function readDescriptorBytes(path: string): Buffer {
  const st=lstatSync(path,{bigint:true});
  if(st.isSymbolicLink() || !st.isFile() || st.nlink !== 1n) fail('DESCRIPTOR_UNSAFE',1,'Descriptor must be a regular file.');
  if(st.size>BigInt(MAX)) fail('CONFIG_SIZE',2,'Descriptor exceeds byte limit.');
  const fd=openSync(path,constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const current=fstatSync(fd,{bigint:true});
    if(!current.isFile() || current.size>BigInt(MAX) || current.nlink !== 1n || current.dev !== st.dev || current.ino !== st.ino) fail('DESCRIPTOR_UNSAFE',1,'Descriptor changed or is not a bounded regular file.');
    const buf=Buffer.alloc(MAX+1); let n=0;
    while(n<=MAX) {const read=readSync(fd,buf,n,buf.length-n,null);if(!read)break;n+=read;}
    if(n>MAX) fail('CONFIG_SIZE',2,'Descriptor exceeds byte limit.');
    return buf.subarray(0,n);
  } finally {closeSync(fd);}
}
export function readDescriptor(path: string): unknown {
  return parseDescriptorBytes(readDescriptorBytes(path));
}
export function parseDescriptorBytes(bytes: Buffer): unknown {
  let raw: string;
  try {raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return fail('CONFIG_ENCODING',2,'Descriptor is not UTF-8.');}
  return strictJson(raw);
}
// Application wire profile, separate from legacy descriptor parsing.
export function parseExactWire(bytes:Buffer):unknown {
  if(bytes.length>MAX)fail('WIRE_SIZE',2,'Wire input exceeds 64 KiB.');
  let raw:string;
  try{raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}
  catch{return fail('WIRE_JSON',2,'Wire input is not UTF-8.');}
  return strictJson(raw,true);
}
export function validateDescriptor(x: unknown, kind: string, allowPinsForReadOnlyCheck=false): Dict {
  if(!plain(x)) return fail('CONFIG_SHAPE',2,'Descriptor must be an object.');
  if(x.manifestVersion!==1)fail('CONFIG_VERSION',2,'Unsupported descriptor version.');
  if(kind==='workspace'){
    exact(x,['manifestVersion','workspaceId','projectsRoot','members']);
    if(!id(x.workspaceId)||!relative(x.projectsRoot)||!Array.isArray(x.members))fail('CONFIG_SHAPE',2,'Invalid workspace descriptor.');
    const ids=new Set(), paths=new Set();
    for(const m of x.members as unknown[]){
      if(!plain(m))fail('CONFIG_SHAPE',2,'Invalid member.');
      const obj=m as Dict; exact(obj,['projectId','path']);
      if(!id(obj.projectId)||!relative(obj.path)||!(obj.path as string).startsWith((x.projectsRoot as string)+'/'))fail('CONFIG_SHAPE',2,'Invalid member identity or path.');
      const lower=(obj.path as string).toLowerCase();
      if(ids.has(obj.projectId)||paths.has(lower))fail('CONFIG_COLLISION',1,'Duplicate member identity or path.');
      ids.add(obj.projectId);paths.add(lower);
    }
  } else {
    exact(x,['manifestVersion','projectId','profileId','profileRevision','roles','capabilities','mode','contractPins']);
    if(!id(x.projectId)||!isProfile(x.profileId)||!plain(x.roles)||!Array.isArray(x.capabilities)||!MODE.includes(x.mode as string)||!Array.isArray(x.contractPins))fail('CONFIG_SHAPE',2,'Invalid or unsupported project descriptor.');
    const spec=PROFILES[x.profileId as keyof typeof PROFILES];
    if(x.profileRevision!==spec.revision||JSON.stringify(x.capabilities)!==JSON.stringify(spec.capabilities))fail('CONFIG_SHAPE',2,'Invalid profile revision or capabilities.');
    const roles=x.roles as Dict; exact(roles,Object.keys(spec.roles));
    const seen=new Set<string>();
    for(const [key, value] of Object.entries(roles)){
      const expected=Object.entries(spec.roles).find(([k])=>k===key)![1];
      const suffix=expected.slice(expected.lastIndexOf('.'));
      if(!relative(value)||!(value as string).endsWith(suffix)||seen.has((value as string).toLowerCase()))fail('ROLE_PATH',1,'Role requires a distinct project-relative path with its expected extension.');
      seen.add((value as string).toLowerCase());
    }
    if(x.contractPins.length!==0&&!allowPinsForReadOnlyCheck)fail('PIN_UNSUPPORTED',1,'Contract pin verification is not implemented.');
    if(x.mode==='production')fail('PRODUCTION_UNSUPPORTED',1,'Production admission is not implemented.');
  }
  return x;
}
export function exists(p:string):boolean {try{lstatSync(p);return true;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return false;throw e;}}

export function directory(path:string):Identity {
  const p=resolve(path), root=parse(p).root;
  let cur=root;
  for(const part of p.slice(root.length).split(sep).filter(Boolean)){
    cur=join(cur,part);
    const st=lstatSync(cur,{bigint:true});
    if(st.isSymbolicLink()||!st.isDirectory())fail('PATH_UNSAFE',1,'Existing path component is not a real directory.');
  }
  const exact=lstatSync(p,{bigint:true});
  if(!exact.isDirectory()||exact.isSymbolicLink()||exact.ino===0n)fail('PATH_UNSAFE',1,'Expected identifiable real directory.');
  return {path:p,dev:exact.dev.toString(),ino:exact.ino.toString()};
}
