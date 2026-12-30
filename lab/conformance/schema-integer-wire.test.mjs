// Numeric-token observation only. NOT a general JSON parser or schema validator.
// Node 24 reviver source context lets the lab reject tokens before accepting
// an already rounded Number. Duplicate-key/encoding checks are separate.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const cases=JSON.parse(readFileSync(new URL('../fixtures/schema-integer-wire-cases.json',import.meta.url),'utf8'));
const limit=9007199254740991n;
function parseNumericWire(raw){
 return JSON.parse(raw,(_key,value,context)=>{
  if(typeof value!=='number')return value;
  const source=context?.source;
  if(typeof source!=='string'||! /^(0|-?[1-9][0-9]*)$/.test(source)||source.length>17)throw Error('NUMBER_TOKEN');
  const exact=BigInt(source);
  if(exact < -limit || exact > limit || !Number.isSafeInteger(value)||BigInt(value)!==exact)throw Error('NUMBER_TOKEN');
  return value;
 });
}
for(const c of cases)test('numeric wire: '+c.id,()=>{
 if(c.expected)assert.equal(String(parseNumericWire(c.wire)),c.value);
 else assert.throws(()=>parseNumericWire(c.wire),/NUMBER_TOKEN/);
});
test('plain JSON.parse loses precision before a post-parse safe-integer check',()=>{
 assert.equal(JSON.parse('9007199254740992'),JSON.parse('9007199254740993'));
 assert.equal(Number.isSafeInteger(JSON.parse('9007199254740991.1')),true);
 assert.equal(JSON.parse('1.0000000000000001'),1);
 assert.notEqual(parseNumericWire('"9007199254740992"'),parseNumericWire('"9007199254740993"'));
});
