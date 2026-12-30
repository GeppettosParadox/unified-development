// Independent fixed metadata vector, not a second registry implementation.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
test('exact source and canonical publication metadata match fixed reference vector',()=>{
 const source=readFileSync(new URL('../fixtures/customer.schema.json',import.meta.url));
 const sourceSha=sha(source);
 assert.equal(sourceSha,'589084159a4f8be248f21b1c0a824ce7234cd73d74b736bb4395f36b0fc0a0aa');
 const entry={contractId:'customer',sha256:sourceSha,version:'1.0.0'};
 const beforeSha256=sha('{"entries":[],"format":1}\n');
 const afterSha256=sha(JSON.stringify({entries:[entry],format:1})+'\n');
 assert.equal(beforeSha256,'496dec0ef1cbdae46d6ef621fe118f9bacf9bb461789a6006401b55a1298d1ee');
 assert.equal(afterSha256,'467543cd04ff9a6918fce5bfcc2e9a112086fad5dc33fa93604841332e767bab');
 // Explicit sorted order, no general canonical JSON claim.
 const metadata={afterSha256,beforeSha256,entry,operation:'publish-contract',planVersion:1,schemaPath:'contracts/customer/1.0.0/schema.json'};
 assert.equal(sha(JSON.stringify(metadata)+'\n'),'763ee5e4bbcf2179ab9d5a5893e6936f5adf90cb4154fe4069782ebc20034300');
});
