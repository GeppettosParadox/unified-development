import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,cpSync,renameSync,linkSync,symlinkSync,existsSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const schema=readFileSync(new URL('../../../../lab/fixtures/customer.schema.json',import.meta.url));
const order=readFileSync(new URL('../../../../lab/fixtures/customer-order.schema.json',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(contractId,version,bytes)=>({contractId,version,sha256:sha(bytes)});
const p=pin('customer','1.0.0',schema),q=pin('order','2.0.0',order);
const canonical=entries=>JSON.stringify({entries:entries.map(({contractId,sha256,version})=>({contractId,sha256,version})),format:1})+'\n';
const manifest=contractPins=>({manifestVersion:1,projectId:'site',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins});
const put=(root,name,bytes)=>{const path=join(root,name);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,bytes);return path;};
const contract=(root,p,bytes)=>put(root,'contracts/'+p.contractId+'/'+p.version+'/schema.json',bytes);
const metadata=(f,pins)=>put(f.project,'project.json',JSON.stringify(manifest(pins)));
const registry=(f,entries)=>put(f.registry,'registry.json',canonical(entries));
const run=(f,...args)=>spawnSync(process.execPath,[cli,...args],{cwd:f.root,encoding:'utf8',timeout:10000});
const result=(r,code,exit=1)=>{assert.equal(r.status,exit,r.stdout+r.stderr);assert.equal(r.stderr,'');const x=JSON.parse(r.stdout);assert.equal(x.code,code);assert.equal(x.exit,exit);return x;};
const check=(f,workspace=true)=>run(f,'contract-check',f.project,...(workspace?['--workspace',f.workspace]:[]),'--json');
function fixture(fn){
 const root=mkdtempSync(join(realpathSync(tmpdir()),'ud-pins-'));
 const workspace=join(root,'macro'),project=join(workspace,'projects','site'),registryRoot=join(workspace,'contract-registry');
 const f={root,workspace,project,registry:registryRoot};
 try {
  metadata(f,[p,q]);put(project,'index.html','<!doctype html><p>standalone</p>');
  put(workspace,'workspace.json',JSON.stringify({manifestVersion:1,workspaceId:'macro',projectsRoot:'projects',members:[{projectId:'site',path:'projects/site'}]}));
  contract(project,p,schema);contract(project,q,order);
  contract(registryRoot,p,schema);contract(registryRoot,q,order);registry(f,[p,q]);
  fn(f);
 }finally{rmSync(root,{recursive:true,force:true});assert.equal(existsSync(root),false);}
}

test('fixed source pin and exact registry index vector match independent reference',()=>fixture(f=>{
 assert.equal(p.sha256,'589084159a4f8be248f21b1c0a824ce7234cd73d74b736bb4395f36b0fc0a0aa');
 registry(f,[p]);metadata(f,[p]);
 assert.equal(sha(readFileSync(join(f.registry,'registry.json'))),'467543cd04ff9a6918fce5bfcc2e9a112086fad5dc33fa93604841332e767bab');
 assert.deepEqual(result(check(f),'CONTRACT_PINS_VALID',0).data.pins,[p]);
}));
test('managed check verifies two selected contracts and does not disclose bytes or write',()=>fixture(f=>{
 const before=readFileSync(join(f.project,'project.json')),index=readFileSync(join(f.registry,'registry.json'));
 const a=check(f),b=check(f);assert.equal(a.stdout,b.stdout);
 const x=result(a,'CONTRACT_PINS_VALID',0);assert.deepEqual(x.data.pins,[p,q]);
 assert.deepEqual(x.data.checks,{local:'exact-bytes',registry:'selected-pins-only',schema:'not-checked',production:'unsupported'});
 assert.equal(a.stdout.includes(schema.toString('utf8')),false);
 assert.deepEqual(readFileSync(join(f.project,'project.json')),before);
 assert.deepEqual(readFileSync(join(f.registry,'registry.json')),index);
 assert.deepEqual(readdirSync(f.workspace).sort(),['contract-registry','projects','workspace.json']);
 assert.deepEqual(readdirSync(f.project).sort(),['contracts','index.html','project.json']);
}));
test('relocated project verifies exact local pins while macro workspace is unavailable',()=>fixture(f=>{
 const delivered=join(f.root,'delivered');cpSync(f.project,delivered,{recursive:true});
 renameSync(f.workspace,join(f.root,'archive'));
 const x=result(run(f,'contract-check',delivered,'--json'),'CONTRACT_PINS_VALID',0);
 assert.equal(x.data.scope,'standalone');assert.equal(x.data.checks.registry,'not-checked');
 assert.deepEqual(x.data.pins,[p,q]);assert.equal(readFileSync(join(delivered,'index.html'),'utf8'),'<!doctype html><p>standalone</p>');
 result(run(f,'contract-check',delivered,'--workspace',f.workspace,'--json'),'IO_ERROR',3);
}));
test('no implicit latest, tuple sorting matches reference including prefix IDs',()=>fixture(f=>{
 const newer=pin('customer','1.0.1',Buffer.concat([schema,Buffer.from('\n')]));
 const dash=pin('customer-a','1.0.0',schema);
 registry(f,[p,newer,dash,q]);contract(f.registry,newer,Buffer.concat([schema,Buffer.from('\n')]));contract(f.registry,dash,schema);
 assert.deepEqual(result(check(f),'CONTRACT_PINS_VALID',0).data.pins,[p,q]);
 registry(f,[newer,dash,q]);result(check(f),'REGISTRY_PIN_MISSING');
}));
test('changed local bytes, missing local file and coherent macro rewrite fail',()=>fixture(f=>{
 contract(f.project,p,Buffer.concat([schema,Buffer.from('\n')]));result(check(f,false),'PIN_CHANGED');
 rmSync(join(f.project,'contracts','customer','1.0.0','schema.json'));result(check(f,false),'PIN_MISSING');
 contract(f.project,p,schema);
 const altered=Buffer.concat([schema,Buffer.from('\n')]);const changed=pin('customer','1.0.0',altered);
 contract(f.registry,changed,altered);registry(f,[changed,q]);result(check(f),'REGISTRY_PIN_CHANGED');
 registry(f,[p,q]);result(check(f),'REGISTRY_INTEGRITY');
}));
test('explicit membership required and all three lock scopes refuse',()=>fixture(f=>{
 for(const [root,code] of [[f.project,'PROJECT_LOCKED'],[f.workspace,'WORKSPACE_LOCKED'],[f.registry,'REGISTRY_LOCKED']]){
  mkdirSync(join(root,'.ud-lock'));result(check(f),code);rmSync(join(root,'.ud-lock'),{recursive:true});
 }
 put(f.workspace,'workspace.json',JSON.stringify({manifestVersion:1,workspaceId:'macro',projectsRoot:'projects',members:[]}));
 result(check(f),'PIN_MEMBER_MISMATCH');result(check(f,false),'CONTRACT_PINS_VALID',0);
}));
test('strict pin format rejects traversal, reserved names, newline, leading zero, duplicates and unknown fields',()=>fixture(f=>{
 for(const bad of [{...p,contractId:'../x'},{...p,contractId:'con'},{...p,contractId:'customer\n'},
  {...p,version:'01.0.0'},{...p,version:'1.0.0\n'},{...p,sha256:p.sha256.toUpperCase()},{...p,sha256:p.sha256+'\n'},{...p,path:'schema.json'}]){
  metadata(f,[bad]);result(check(f,false),'PIN_INVALID');
 }
 metadata(f,[p,p]);result(check(f,false),'PIN_INVALID');
 metadata(f,[p,{...p,version:'2.0.0'}]);result(check(f,false),'PIN_INVALID');
 metadata(f,Array(129).fill(p));result(check(f,false),'PIN_INVALID');
}));
test('registry rejects noncanonical, duplicate, unordered, and unsupported index metadata',()=>fixture(f=>{
 for(const raw of [JSON.stringify({entries:[p,q],format:1},null,2)+'\n',canonical([p,p,q]),canonical([q,p]),canonical([p,q]).replace('"format":1','"format":2'),canonical([p,q]).replace('"format":1','"format":1.0')]){
  put(f.registry,'registry.json',raw);result(check(f),'REGISTRY_INDEX');
 }
 put(f.registry,'registry.json','{"entries":[],"entr\\u0069es":[],"format":1}');result(check(f),'CONFIG_DUPLICATE',2);
}));
test('hardlinked schema and linked directory refuse on every platform',()=>fixture(f=>{
 const file=join(f.project,'contracts','customer','1.0.0','schema.json');
 linkSync(file,join(f.root,'alias'));result(check(f,false),'DESCRIPTOR_UNSAFE');rmSync(join(f.root,'alias'));
 const dir=dirname(file),moved=join(f.root,'moved');renameSync(dir,moved);
 symlinkSync(moved,dir,process.platform==='win32'?'junction':'dir');result(check(f,false),'PATH_UNSAFE');
}));
test('case-equivalent nested path and oversized file refuse',()=>fixture(f=>{
 const dir=join(f.project,'contracts','customer');renameSync(dir,join(f.project,'contracts','customer-temp'));renameSync(join(f.project,'contracts','customer-temp'),join(f.project,'contracts','Customer'));
 result(check(f,false),'PATH_UNSAFE');
 renameSync(join(f.project,'contracts','Customer'),join(f.project,'contracts','customer-temp'));renameSync(join(f.project,'contracts','customer-temp'),dir);
 contract(f.project,p,Buffer.alloc(65537));result(check(f,false),'CONFIG_SIZE',2);
}));
test('old inspect and plan gates remain; check cannot accept any write flag',()=>fixture(f=>{
 result(run(f,'inspect',f.project,'--json'),'PIN_UNSUPPORTED');
 result(run(f,'export',f.project,'--to',join(f.root,'out'),'--plan','--json'),'PIN_UNSUPPORTED');
 assert.equal(existsSync(join(f.root,'out')),false);
 for(const flag of ['--plan','--apply','--check-files'])assert.equal(run(f,'contract-check',f.project,flag).status,2);
 metadata(f,[]);result(check(f),'CONTRACT_PINS_VALID',0);
 metadata(f,[p]);put(f.project,'project.json',JSON.stringify({...manifest([p]),mode:'production'}));result(check(f,false),'PRODUCTION_UNSUPPORTED');
}));
