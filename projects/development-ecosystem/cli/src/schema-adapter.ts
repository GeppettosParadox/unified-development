// ADR-0016 admission policy. Ajv performs meta-schema and instance validation.
// The policy walker rejects unsupported vocabulary; it is not a second validator.
import {createRequire} from 'node:module';
import type {AnySchema,ValidateFunction} from 'ajv';
import {fail,plain,parseExactWire,Failure,type Dict} from './core.ts';

export const DIALECT='https://json-schema.org/draft/2020-12/schema';
export const SCHEMA_PROFILE='ud-draft2020-12-bounded-v1';
export const VALIDATOR_VERSION='8.21.0';
const req=createRequire(import.meta.url);
const MAX_DEPTH=16,MAX_NODES=256,MAX_LENGTH=65536,MAX_ITEMS=1024;
const exactName=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.exec(x)?.[0]===x;
function refusal(code:string):never { return fail(code,1,'Input rejected by bounded schema policy.'); }
const int=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x);
const has=(x:Dict,k:string)=>Object.hasOwn(x,k);
function keywords(node:Dict,allowed:string[]):void {
  if(Object.keys(node).some(k=>!allowed.includes(k)))refusal('SCHEMA_KEYWORD');
}
function parse(bytes:Buffer,schema:boolean):unknown {
  try{return parseExactWire(bytes);}
  catch(e){
    if(e instanceof Failure){
      if(e.code==='NUMBER_TOKEN')refusal('NUMBER_TOKEN');
      if(e.code==='CONFIG_DUPLICATE')refusal(schema?'SCHEMA_DUPLICATE_KEY':'DATA_DUPLICATE_KEY');
      if(e.code==='WIRE_SIZE')refusal(schema?'SCHEMA_SIZE':'DATA_SIZE');
      if(e.code==='CONFIG_DEPTH')refusal(schema?'SCHEMA_COMPLEXITY':'DATA_COMPLEXITY');
      refusal(schema?'SCHEMA_JSON':'DATA_JSON');
    }
    throw e;
  }
}
export function admitSchema(bytes:Buffer):ValidateFunction {
  const schema=parse(bytes,true);
  if(!plain(schema)||schema.$schema!==DIALECT)refusal('SCHEMA_DIALECT');
  if(schema.type!=='object')refusal('SCHEMA_ROOT');
  const defs=has(schema,'$defs')?schema.$defs:{};
  if(!plain(defs)||Object.keys(defs).some(k=>!exactName(k)))refusal('SCHEMA_REFERENCE');
  const safeDefs:Dict=defs;
  let nodes=0;
  function walk(value:unknown,depth:number,active:string[]):void {
    if(++nodes>MAX_NODES||depth>MAX_DEPTH)refusal('SCHEMA_COMPLEXITY');
    if(!plain(value))refusal('SCHEMA_SHAPE');
    const node=value;
    if(has(node,'$ref')){
      const ref=node.$ref;
      if(depth===0||Object.keys(node).length!==1||typeof ref!=='string'||!ref.startsWith('#/$defs/'))refusal('SCHEMA_REFERENCE');
      const name=ref.slice('#/$defs/'.length);
      if(!exactName(name)||!has(safeDefs,name)||active.includes(name))refusal('SCHEMA_REFERENCE');
      walk(safeDefs[name],depth+1,[...active,name]);return;
    }
    const kind=node.type, common=depth===0?['type','$schema','$defs']:['type'];
    if(kind==='object'){
      keywords(node,[...common,'properties','required','additionalProperties']);
      if(!plain(node.properties)||!Array.isArray(node.required)||node.required.some(k=>typeof k!=='string'||!has(node.properties as Dict,k))||
         new Set(node.required).size!==node.required.length||node.additionalProperties!==false)refusal('SCHEMA_OBJECT');
      // Ajv ignores the special __proto__ property in code generation. Refuse
      // explicitly rather than silently disagreeing with the canonical profile.
      if(has(node.properties,'__proto__'))refusal('SCHEMA_ADAPTER_UNSUPPORTED');
      for(const child of Object.values(node.properties))walk(child,depth+1,active);
    } else if(kind==='string'||(Array.isArray(kind)&&kind.length===2&&kind[0]==='string'&&kind[1]==='null')){
      keywords(node,[...common,'minLength','maxLength','enum']);
      const lo=has(node,'minLength')?node.minLength:0,hi=has(node,'maxLength')?node.maxLength:MAX_LENGTH;
      if(!int(lo)||!int(hi)||lo<0||hi>MAX_LENGTH||lo>hi)refusal('SCHEMA_LENGTH');
      if(has(node,'enum')&&(kind!=='string'||!Array.isArray(node.enum)||node.enum.length===0||
         node.enum.some(v=>typeof v!=='string')||new Set(node.enum).size!==node.enum.length))refusal('SCHEMA_ENUM');
    } else if(kind==='array'){
      keywords(node,[...common,'items','minItems','maxItems']);
      const lo=has(node,'minItems')?node.minItems:0,hi=node.maxItems;
      if(!int(lo)||!int(hi)||lo<0||hi>MAX_ITEMS||lo>hi||!has(node,'items'))refusal('SCHEMA_ARRAY');
      walk(node.items,depth+1,active);
    } else if(kind==='integer'){
      keywords(node,[...common,'minimum','maximum']);
      if(!int(node.minimum)||!int(node.maximum)||node.minimum>node.maximum)refusal('SCHEMA_INTEGER');
    } else if(kind==='boolean'||kind==='null')keywords(node,common);
    else refusal('SCHEMA_TYPE');
  }
  walk(schema,0,[]);
  for(const [name,definition] of Object.entries(defs))walk(definition,1,[name]);
  // Load only when validation is requested. Existing CLI metadata/plan operations
  // remain usable without an installed adapter; this command fails closed.
  let Ajv2020:typeof import('ajv/dist/2020.js').default;
  try{
    const version=req('ajv/package.json').version;
    if(version!==VALIDATOR_VERSION)fail('VALIDATOR_UNAVAILABLE',3,'Install the exact locked local validator.');
    Ajv2020=req('ajv/dist/2020.js').default;
  }catch(e){if(e instanceof Failure)throw e;return fail('VALIDATOR_UNAVAILABLE',3,'Install the locked CLI dependencies explicitly.');}
  try{
    const validator=new Ajv2020({strict:true,strictRequired:true,ownProperties:true,
      coerceTypes:false,useDefaults:false,removeAdditional:false,allErrors:false,validateFormats:false,logger:false});
    return validator.compile(schema as AnySchema);
  }catch{return refusal('SCHEMA_META');}
}
export function validateData(schema:Buffer,data:Buffer):void {
  const validator=admitSchema(schema);
  const value=parse(data,false);
  if(!validator(value))refusal('DATA_INVALID');
}
