import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,cpSync,renameSync,existsSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {applyPlan,makePlan} from '../src/workspace.ts';

const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const schema=readFileSync(new URL('../../../../lab/fixtures/customer.schema.json',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin={contractId:'customer',version:'1.0.0',sha256:sha(schema)};
const path='contracts/customer/1.0.0/schema.json';
const index=JSON.stringify({entries:[{contractId:pin.contractId,sha256:pin.sha256,version:pin.version}],format:1})+'\n';
const put=(root,name,bytes)=>{const p=join(root,name);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,bytes);return p;};
function fixture(fn){
 const root=mkdtempSync(join(realpathSync(tmpdir()),'ud-governed-'));
 try{
  const ws=join(root,'macro'),registry=join(ws,'contract-registry');
  mkdirSync(join(ws,'projects'),{recursive:true});
  put(ws,'workspace.json',JSON.stringify({manifestVersion:1,workspaceId:'macro',projectsRoot:'projects',members:[]}));
  put(registry,'registry.json',index);put(registry,path,schema);
  const pins=put(root,'pins.json',JSON.stringify([pin])),good=put(root,'good.json',JSON.stringify({id:'9007199254740993',name:'Test',status:'active'}));
  const bad=put(root,'bad.json','{"id":9007199254740993,"name":"Test","status":"active"}');
  const incompatible=put(root,'incompatible.json',JSON.stringify({id:'9007199254740993',name:'Test',status:'deleted'}));
  const digest=sha(index),project=join(ws,'projects','site'),target=join(root,'delivery');
  const run=(args,code,exit=0)=>{
   const p=spawnSync(process.execPath,[cli,...args,'--json'],{cwd:root,encoding:'utf8',timeout:20000});
   assert.equal(p.status,exit,p.stdout||p.stderr||String(p.error));const x=JSON.parse(p.stdout);assert.equal(x.code,code);assert.equal(x.exit,exit);return x.data;
  };
  const create=['create','site','--profile','react-ts','--workspace',ws,'--pins',pins,'--registry-digest',digest];
  const apply=(args,p,code='APPLIED')=>run([...args,'--apply','--plan-version',String(p.version),'--digest',p.digest],code);
  fn({root,ws,registry,pins,good,bad,incompatible,digest,project,target,run,create,apply});
 }finally{rmSync(root,{recursive:true,force:true});}
}
test('trusted full registry, deterministic plans, immutable explicit version and public platform guard',()=>fixture(f=>{
 const {run,ws,digest,create,registry,project}=f;
 assert.equal(run(['capabilities'],'CAPABILITIES').publicWrites,process.platform==='linux');
 assert.deepEqual(run(['registry-check',ws,'--registry-digest',digest],'REGISTRY_VALID').pins,[pin]);
 const p=run([...create,'--plan'],'PLAN_ONLY');
 assert.equal(p.version,4);assert.deepEqual(p.governance.pins,[pin]);
 assert.deepEqual(run([...create,'--plan'],'PLAN_ONLY'),p);assert.equal(existsSync(project),false);
 run(['registry-check',ws,'--registry-digest','0'.repeat(64)],'REGISTRY_BASELINE_CHANGED',1);
 put(registry,'extra.txt','unexpected');run([...create,'--plan'],'REGISTRY_CLOSURE',1);rmSync(join(registry,'extra.txt'));
 put(registry,path,Buffer.concat([schema,Buffer.from('\n')]));run([...create,'--plan'],'REGISTRY_INTEGRITY',1);put(registry,path,schema);
 put(f.root,'pins.json',JSON.stringify([{...pin,version:'2.0.0'}]));run([...create,'--plan'],'REGISTRY_PIN_MISSING',1);
 put(f.root,'pins.json',JSON.stringify([pin]));
 if(process.platform!=='linux')run([...create,'--apply','--plan-version','4','--digest',p.digest],'PLATFORM_UNVERIFIED',1);
 assert.equal(existsSync(project),false);
}));
test('governed reference project: create, register, validate, reject drift, export and independent trust',{skip:process.platform!=='linux'},()=>fixture(f=>{
 const {run,ws,registry,digest,create,project,target,good,bad,incompatible,apply,root}=f;
 const p=run([...create,'--plan'],'PLAN_ONLY');
 run([...create,'--apply','--plan-version','3','--digest',p.digest],'PLAN_REGENERATION_REQUIRED',1);
 apply(create,p);assert.deepEqual(readFileSync(join(project,path)),schema);
 const descriptor=readFileSync(join(project,'project.json')),projectDigest=sha(descriptor);
 const managed=['--workspace',ws,'--registry-digest',digest];
 const trusted=[...managed,'--project-digest',projectDigest];
 run(['contract-check',project,...managed],'CONTRACT_BASELINE_VALID');
 run(['contract-validate',project,'--contract','customer','--data',good,...trusted],'CONTRACT_DATA_VALID');
 run(['contract-validate',project,'--contract','customer','--data',bad,...trusted],'NUMBER_TOKEN',1);
 run(['contract-validate',project,'--contract','customer','--data',incompatible,...trusted],'DATA_INVALID',1);
 put(project,path,Buffer.concat([schema,Buffer.from('\n')]));run(['contract-check',project,...managed],'PIN_CHANGED',1);put(project,path,schema);
 put(project,'contracts/customer/1.0.0/extra','x');run(['contract-check',project,...managed],'PIN_CLOSURE',1);rmSync(join(project,'contracts/customer/1.0.0/extra'));
 const other=join(ws,'projects','other');cpSync(project,other,{recursive:true});
 put(other,'project.json',JSON.stringify({...JSON.parse(descriptor),projectId:'other'}));
 const register=['register','other',...managed];apply(register,run([...register,'--plan'],'PLAN_ONLY'));
 const exp=['export',project,'--to',target,'--project-digest',projectDigest];const ep=run([...exp,'--plan'],'PLAN_ONLY');
 assert.equal(ep.version,3);apply(exp,ep,'EXPORTED');
 assert.deepEqual(readFileSync(join(target,path)),schema);
 renameSync(ws,join(root,'offline-macro'));
 const independent=['--project-digest',projectDigest];
 run(['contract-validate',target,'--contract','customer','--data',good,...independent],'CONTRACT_DATA_VALID');
 const altered=Buffer.concat([schema,Buffer.from('\n')]);put(target,path,altered);
 put(target,'project.json',JSON.stringify({...JSON.parse(descriptor),contractPins:[{...pin,sha256:sha(altered)}]}));
 run(['contract-check',target,...independent],'PROJECT_BASELINE_CHANGED',1);
 put(target,path,schema);put(target,'project.json',descriptor);
 if(process.env.UD_GOVERNED_NATIVE_BUILD==='1'){
  const npm=spawnSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:target,encoding:'utf8',timeout:120000});
  assert.equal(npm.status,0,npm.stdout+npm.stderr);
  const build=spawnSync('npm',['run','build'],{cwd:target,encoding:'utf8',timeout:120000});assert.equal(build.status,0,build.stdout+build.stderr);
  assert.equal(existsSync(join(target,'dist','index.html')),true);
  console.log('Independent exported React project: npm ci and npm run build passed.');
 }
}));
test('drift at staged membership boundary preserves prior workspace and recovery journal',{skip:process.platform!=='linux'},()=>fixture(f=>{
 const {root,ws,pins,digest,registry,project}=f;
 const before=readFileSync(join(ws,'workspace.json'));const o={command:'create',name:'site',profile:'static-web',workspace:ws,pinsFile:pins,registryDigest:digest};
 const p=makePlan(o);
 assert.throws(()=>applyPlan(o,p.digest,stage=>{if(stage==='membership-staged')put(registry,path,Buffer.concat([schema,Buffer.from('\n')]));}),e=>e.code==='REGISTRY_INTEGRITY');
 assert.deepEqual(readFileSync(join(ws,'workspace.json')),before);
 assert.equal(existsSync(join(ws,'.ud-lock','operation.json')),true);assert.equal(existsSync(project),true);
}));
