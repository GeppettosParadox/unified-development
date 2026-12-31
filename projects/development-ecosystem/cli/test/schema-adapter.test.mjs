import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {admitSchema,validateData,DIALECT} from '../src/schema-adapter.ts';
import {parseExactWire} from '../src/core.ts';
const fixture=n=>readFileSync(new URL('../../../../lab/fixtures/'+n,import.meta.url));
const json=v=>Buffer.from(JSON.stringify(v));
const customer=fixture('customer.schema.json'),order=fixture('customer-order.schema.json');
const shape=p=>({$schema:DIALECT,type:'object',properties:{p},required:['p'],additionalProperties:false});
const reject=(fn,code)=>assert.throws(fn,e=>e.code===code,e=>String(e));

for(const row of JSON.parse(fixture('customer-cases.json'))){
 test('independent customer label: '+row.id,()=>{
  if(row.expected)validateData(customer,json(row.value));
  else reject(()=>validateData(customer,json(row.value)),'DATA_INVALID');
 });
}
for(const row of JSON.parse(fixture('schema-integer-wire-cases.json'))){
 test('independent exact token: '+row.id,()=>{
  if(row.expected)assert.equal(String(parseExactWire(Buffer.from(row.wire))),row.value);
  else reject(()=>parseExactWire(Buffer.from(row.wire)),'NUMBER_TOKEN');
 });
}
test('order fixture: local definitions, arrays, numeric bounds and no mutation/coercion',()=>{
 const value={customerId:'9007199254740993',lines:[{sku:'a',quantity:1}]};
 for(const v of [value,{...value,lines:Array(3).fill(value.lines[0])},{...value,replacement:{sku:'other',quantity:1000}}])validateData(order,json(v));
 for(const v of [{...value,lines:[]},{...value,lines:Array(4).fill(value.lines[0])},{...value,lines:{}},
  {...value,lines:[{sku:'a',quantity:0}]},{...value,lines:[{sku:'a',quantity:1001}]},{...value,lines:[{sku:'a',quantity:true}]},
  {...value,lines:[{sku:'a',quantity:'1'}]},{...value,lines:[{sku:'a'}]},{...value,lines:[{sku:'a',quantity:1,extra:'no'}]},
  {...value,replacement:{sku:'a',quantity:0}},{...value,customerId:123}])reject(()=>validateData(order,json(v)),'DATA_INVALID');
});
test('strict scanner rejects duplicate escaped keys, invalid UTF8, BOM, isolated surrogates and actual lexical rounding',()=>{
 for(const [wire,code] of [[Buffer.from('{"p":1,"\\u0070":2}'),'DATA_DUPLICATE_KEY'],[Buffer.from([0xff]),'DATA_JSON'],
  [Buffer.from('\ufeff{}'),'DATA_JSON'],[Buffer.from('{"p":"\\ud800"}'),'DATA_JSON'],
  [Buffer.from('{"p":9007199254740991.1}'),'NUMBER_TOKEN'],[Buffer.from('{"p":1e0}'),'NUMBER_TOKEN']]){
  reject(()=>validateData(json(shape({type:'integer',minimum:-9007199254740991,maximum:9007199254740991})),wire),code);
 }
 validateData(json(shape({type:'string',minLength:1,maxLength:1})),Buffer.from('{"p":"😀"}'));
});
test('reference policy, unsupported keywords, cycles and unused definitions refuse',()=>{
 for(const ref of ['https://example.invalid/x','file:///x','#','#/properties/x','#/$defs/missing','#/$defs/%6cine','#/$defs/line/'])
  reject(()=>admitSchema(json({...shape({$ref:ref}),$defs:{line:{type:'string'}}})),'SCHEMA_REFERENCE');
 for(const def of [{a:{$ref:'#/$defs/a'}},{a:{$ref:'#/$defs/b'},b:{$ref:'#/$defs/a'}},{bad:{$ref:'https://example.invalid/x'}}])
  reject(()=>admitSchema(json({...shape({type:'string'}),$defs:def})),'SCHEMA_REFERENCE');
 for(const prop of [{type:'string',pattern:'.*'},{type:'string',format:'email'},{type:'string',default:'x'},{type:'string',$id:'urn:x'}])
  reject(()=>admitSchema(json(shape(prop))),'SCHEMA_KEYWORD');
 reject(()=>admitSchema(json({...shape({$ref:'#/$defs/line',description:'x'}),$defs:{line:{type:'string'}}})),'SCHEMA_REFERENCE');
});
test('bounded array, integer, object, enum and length policy',()=>{
 for(const [p,c] of [[{type:'array',items:{type:'string'}},'SCHEMA_ARRAY'],[{type:'array',maxItems:1025,items:{type:'string'}},'SCHEMA_ARRAY'],
  [{type:'array',maxItems:1,items:true},'SCHEMA_SHAPE'],[{type:'integer'},'SCHEMA_INTEGER'],[{type:'integer',minimum:2,maximum:1},'SCHEMA_INTEGER'],
  [{type:'integer',minimum:0,maximum:9007199254740992},'NUMBER_TOKEN'],[{type:'number',minimum:0,maximum:1},'SCHEMA_TYPE'],
  [{type:'object',properties:{},required:['x'],additionalProperties:false},'SCHEMA_OBJECT'],[{type:'string',minLength:3,maxLength:2},'SCHEMA_LENGTH'],
  [{type:'string',enum:['a','a']},'SCHEMA_ENUM'],[{type:['string','null'],enum:['a']},'SCHEMA_ENUM']])
   reject(()=>admitSchema(json(shape(p))),c);
});
test('expanded definitions and size/depth limits refuse',()=>{
 const defs={end:{type:'string'}};let prev='end';
 for(let i=0;i<10;i++){const n='n'+i;defs[n]={type:'object',properties:{a:{$ref:'#/$defs/'+prev},b:{$ref:'#/$defs/'+prev}},required:[],additionalProperties:false};prev=n;}
 reject(()=>admitSchema(json({...shape({$ref:'#/$defs/'+prev}),$defs:defs})),'SCHEMA_COMPLEXITY');
 reject(()=>admitSchema(Buffer.alloc(65537)),'SCHEMA_SIZE');
 reject(()=>validateData(customer,Buffer.alloc(65537)),'DATA_SIZE');
});
test('known Ajv special property disparity is explicit, ordinary inherited names require actual own data',()=>{
 const s=k=>json({$schema:DIALECT,type:'object',properties:{[k]:{type:'string'}},required:[k],additionalProperties:false});
 reject(()=>admitSchema(s('__proto__')),'SCHEMA_ADAPTER_UNSUPPORTED');
 for(const k of ['constructor','toString','hasOwnProperty']){
  validateData(s(k),json({[k]:'x'}));reject(()=>validateData(s(k),json({})),'DATA_INVALID');
 }
});
test('CLI machine-readable admission and validation no writes or input values on error',()=>{
 const root=mkdtempSync(join(tmpdir(),'ud-schema-'));
 try{
  const s=join(root,'schema.json'),d=join(root,'data.json');writeFileSync(s,customer);writeFileSync(d,json({id:'secret-input'}));
  const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
  const run=(...args)=>spawnSync(process.execPath,[cli,...args,'--json'],{cwd:root,encoding:'utf8',timeout:15000});
  const admitted=run('schema-admit',s);assert.equal(admitted.status,0,admitted.stderr);assert.equal(JSON.parse(admitted.stdout).code,'SCHEMA_ADMITTED');
  const refused=run('schema-validate',s,'--data',d);assert.equal(refused.status,1);assert.equal(JSON.parse(refused.stdout).code,'DATA_INVALID');assert.equal(refused.stdout.includes('secret-input'),false);
  writeFileSync(d,json({id:'c-1',name:'Alex',status:'active'}));const valid=run('schema-validate',s,'--data',d);assert.equal(valid.status,0,valid.stderr);assert.equal(JSON.parse(valid.stdout).code,'DATA_VALID');
  assert.deepEqual(readdirSync(root).sort(),['data.json','schema.json']);
 }finally{rmSync(root,{recursive:true,force:true});}
});
