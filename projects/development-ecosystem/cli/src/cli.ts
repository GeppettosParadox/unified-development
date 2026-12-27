import { createHash } from 'node:crypto';
import { lstatSync, openSync, fstatSync, readSync, closeSync, constants } from 'node:fs';
import { join, resolve } from 'node:path';

type Dict = Record<string, unknown>;
type Result = { code: string; detail: string; data?: unknown };
class Failure extends Error {
  code: string; exit: number;
  constructor(code: string, exit: number, detail: string) { super(detail); this.code = code; this.exit = exit; }
}
const fail = (code: string, exit: number, detail: string): never => { throw new Failure(code, exit, detail); };
const plain = (x: unknown): x is Dict => x !== null && typeof x === 'object' && !Array.isArray(x);
const id = (x: unknown): x is string => typeof x === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(x) && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(x);
const relative = (x: unknown): x is string => typeof x === 'string' && x.length <= 200 && x.split('/').every(p => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(p) && !p.endsWith('.') && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(p));
const MODE = ['prototype', 'draft', 'production'];
const CAP = ['static-web'];
const MAX = 65536;
const canonical = (x: unknown): string => JSON.stringify(x, null, 2) + '\n';
const hash = (x: unknown): string => createHash('sha256').update(canonical(x)).digest('hex');

function exact(x: Dict, keys: string[]): void {
  if (Object.keys(x).some(k => !keys.includes(k)) || keys.some(k => !Object.hasOwn(x,k))) fail('CONFIG_FIELDS',2,'Unexpected or missing descriptor fields.');
}
// Strict JSON scanner rejects duplicate keys (including escaped equivalents) and excessive nesting.
// Native JSON.parse remains responsible for token/value semantics.
function strictJson(s: string): unknown {
  let i = 0;
  const ws = () => { while (i < s.length && /[ \r\n\t]/.test(s[i])) i++; };
  const str = (): string => {
    const start = i++;
    while (i < s.length) {
      const c=s[i++];
      if (c === '\\') { i++; continue; }
      if (c === '"') return JSON.parse(s.slice(start,i));
    }
    return fail('CONFIG_JSON',2,'Unterminated JSON string.');
  };
  const value = (depth: number): void => {
    if(depth>32) fail('CONFIG_DEPTH',2,'Descriptor nesting limit exceeded.');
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
    i+=m![0].length;
  };
  try {value(0); ws(); if(i!==s.length) fail('CONFIG_JSON',2,'Trailing JSON content.'); return JSON.parse(s);}
  catch(e){if(e instanceof Failure)throw e;return fail('CONFIG_JSON',2,'Malformed JSON.');}
}

function readDescriptor(path: string): unknown {
  const st=lstatSync(path);
  if(st.isSymbolicLink() || !st.isFile()) fail('DESCRIPTOR_UNSAFE',1,'Descriptor must be a regular file.');
  if(st.size>MAX) fail('CONFIG_SIZE',2,'Descriptor exceeds byte limit.');
  const fd=openSync(path,constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const current=fstatSync(fd);
    if(!current.isFile() || current.size>MAX) fail('DESCRIPTOR_UNSAFE',1,'Descriptor changed or is not a bounded regular file.');
    const buf=Buffer.alloc(MAX+1); let n=0;
    while(n<=MAX) {const read=readSync(fd,buf,n,buf.length-n,null);if(!read)break;n+=read;}
    if(n>MAX) fail('CONFIG_SIZE',2,'Descriptor exceeds byte limit.');
    let raw: string;
    try {raw=new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,n));}catch{return fail('CONFIG_ENCODING',2,'Descriptor is not UTF-8.');}
    return strictJson(raw);
  } finally {closeSync(fd);}
}
function validateDescriptor(x: unknown, kind: string): Dict {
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
    if(!id(x.projectId)||x.profileId!=='static-web'||x.profileRevision!==0||!plain(x.roles)||!Array.isArray(x.capabilities)||x.capabilities.length!==1||!CAP.includes(x.capabilities[0])||!MODE.includes(x.mode as string)||!Array.isArray(x.contractPins))fail('CONFIG_SHAPE',2,'Invalid or unsupported project descriptor.');
    const roles=x.roles as Dict; exact(roles,['entry']);
    if(!relative(roles.entry)||!(roles.entry as string).endsWith('.html'))fail('ROLE_PATH',1,'Entry role requires a project-relative HTML path.');
    if(x.contractPins.length!==0)fail('PIN_UNSUPPORTED',1,'Contract pin verification is not implemented.');
    if(x.mode==='production')fail('PRODUCTION_UNSUPPORTED',1,'Production admission is not implemented.');
  }
  return x;
}
function exists(p:string):boolean {try{lstatSync(p);return true;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return false;throw e;}}
function inspect(path:string):Result {
  const root=resolve(path);
  if(!lstatSync(root).isDirectory())fail('ROOT_UNSAFE',1,'Select an existing project directory.');
  const w=join(root,'workspace.json'), p=join(root,'project.json');
  const hasW=exists(w),hasP=exists(p);
  if(hasW&&hasP)fail('DESCRIPTOR_AMBIGUOUS',1,'Both descriptor types present; choose one explicit root.');
  if(!hasW&&!hasP)fail('DESCRIPTOR_MISSING',1,'No supported descriptor found.');
  const kind=hasW?'workspace':'project';
  const descriptor=validateDescriptor(readDescriptor(hasW?w:p),kind);
  return {code:'METADATA_VALID',detail:'Descriptor metadata valid; native files, contracts and production readiness not verified.',data:{kind,descriptor,checks:{metadata:'pass',native:'not-checked',production:'unsupported'}}};
}
function plan(command:string,name:string,profile:string|undefined):Result {
  if(!id(name))fail('IDENTIFIER_INVALID',2,'Use a lowercase project/workspace identifier (letters, digits, hyphens).');
  let files:Record<string,string>;
  if(command==='init') {
    files={'workspace.json':canonical({manifestVersion:1,workspaceId:name,projectsRoot:'projects',members:[]})};
  } else {
    if(profile!=='static-web')fail('PROFILE_UNSUPPORTED',1,'Only static-web is supported in the preview.');
    files={'project.json':canonical({manifestVersion:1,projectId:name,profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}), 'index.html':'<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>New project</title><main><h1>New project</h1></main></html>\n'};
  }
  const payload={version:1,operation:command,target:name,scope:'fresh standalone directory',files:Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([path,content])=>({path,content})),writes:0,applySupported:false};
  return {code:'PLAN_ONLY',detail:'Preview only. No files created; apply and membership updates not implemented.',data:{...payload,digest:hash(payload)}};
}
const HELP='ud preview 0.0.1\nUsage: ud init ID --plan [--json]\n       ud create ID --profile static-web --plan [--json]\n       ud inspect|validate|status PATH [--json]\nRead-only preview. No apply, install, network or production admission.\n';
function run(args:string[]):void {
  if(args.length===1&&args[0]==='--help'){process.stdout.write(HELP);return;}
  if(args.length===1&&args[0]==='--version'){console.log('0.0.1-preview');return;}
  const [command,target,...flags]=args;
  const json=flags.includes('--json');
  const seen=new Set<string>();let profile:string|undefined;let planned=false;
  try {
    if(!target || target.startsWith('--') || !['init','create','inspect','validate','status'].includes(command))fail('USAGE',2,'Invalid command or missing target; use --help.');
    for(let i=0;i<flags.length;i++){
      const flag=flags[i];
      if(seen.has(flag))fail('USAGE',2,'Duplicate flag.');
      seen.add(flag);
      if(flag==='--json')continue;
      if(flag==='--plan'&&['init','create'].includes(command)){planned=true;continue;}
      if(flag==='--profile'&&command==='create'&&flags[i+1]&&!flags[i+1].startsWith('--')){profile=flags[++i];continue;}
      fail('USAGE',2,'Unknown or unsupported flag.');
    }
    const isPlan=['init','create'].includes(command);
    if(isPlan&&!planned)fail('USAGE',2,'Explicit --plan required; apply unavailable.');
    const result=isPlan?plan(command,target,profile):inspect(target);
    if(json)console.log(JSON.stringify({format:1,exit:0,...result}));
    else {console.log(result.code+': '+result.detail);if(result.data)console.log(canonical(result.data));}
  }catch(e){
    const f=e instanceof Failure?e:new Failure('IO_ERROR',3,'Could not read selected local descriptor.');
    process.exitCode=f.exit;
    if(json&&f.code!=='USAGE')console.log(JSON.stringify({format:1,exit:f.exit,code:f.code,detail:f.message}));
    else console.error(f.code+': '+f.message);
  }
}
run(process.argv.slice(2));
