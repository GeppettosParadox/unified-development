import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,rmSync,existsSync,cpSync,renameSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {mintAuthority,reviewFixture} from './approval-fixture.mjs';
import {mintTaskRoot,seedEmptyRegistry,planRegistryFixture,applyRegistryFixture} from './registry-handover-fixture.mjs';
import {inspectFixture,planFixture,executeFixture,decodeReceipt} from './cli-broker-fixture.mjs';
const schema=readFileSync(new URL('../fixtures/customer.schema.json',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const code=x=>e=>e?.code===x;
const linux=(name,fn)=>test(name,{skip:process.platform!=='linux'},fn);
const actors={requester:'fixture-agent',reviewer:'fixture-reviewer'};
function fixture(fn){
 const scope=mintTaskRoot(),authority=mintAuthority(),ws=join(scope.path,'workspace'),inputs=join(scope.path,'inputs');
 try{
  mkdirSync(join(ws,'projects'),{recursive:true});mkdirSync(inputs);mkdirSync(join(scope.path,'delivery'));
  writeFileSync(join(ws,'workspace.json'),JSON.stringify({manifestVersion:1,workspaceId:'workspace',projectsRoot:'projects',members:[]}));
  const empty=seedEmptyRegistry(scope),publication=planRegistryFixture(scope,empty,'customer','1.0.0',schema);
  const published=applyRegistryFixture(scope,authority,actors.requester,reviewFixture(authority,scope,publication,actors),empty,'customer','1.0.0',schema,publication.digest);
  writeFileSync(join(inputs,'pins.json'),JSON.stringify([published.entry]));
  writeFileSync(join(inputs,'schema.json'),schema);
  writeFileSync(join(inputs,'good.json'),JSON.stringify({id:'9007199254740993',name:'Test',status:'active'}));
  writeFileSync(join(inputs,'bad.json'),JSON.stringify({id:'9007199254740993',name:'Test',status:'deleted'}));
  const anchors={registrySha256:published.registrySha256};
  return fn({scope,authority,ws,inputs,anchors});
 }finally{rmSync(scope.path,{recursive:true,force:true});rmSync(authority.path,{recursive:true,force:true});}
}
const create={operation:'create',projectId:'site',profile:'react-ts',pins:'pins.json'};
const review=(f,p)=>reviewFixture(f.authority,f.scope,p,actors);
const execute=(f,r,p,a,anchors=f.anchors)=>executeFixture(f.scope,r,anchors,f.authority,actors.requester,a,p.digest);
test('malformed, nonzero, unexpected output, timeout and exit mismatch are fail closed',()=>{
 assert.throws(()=>decodeReceipt({status:null,error:new Error('timeout')},'PLAN_ONLY'),code('BROKER_EXECUTION_UNCERTAIN'));
 assert.throws(()=>decodeReceipt({status:0,stdout:'not json'},'PLAN_ONLY'),code('BROKER_RESULT'));
 assert.throws(()=>decodeReceipt({status:1,stdout:JSON.stringify({format:1,exit:0,code:'PLAN_ONLY',data:{}})},'PLAN_ONLY'),code('BROKER_RESULT'));
 assert.throws(()=>decodeReceipt({status:1,stdout:JSON.stringify({format:1,exit:1,code:'WORKSPACE_LOCKED'})},'PLAN_ONLY'),code('WORKSPACE_LOCKED'));
 assert.throws(()=>decodeReceipt({status:0,stdout:JSON.stringify({format:1,exit:0,code:'OTHER',data:{}})},'PLAN_ONLY'),code('BROKER_RESULT'));
});
linux('fixed read-only operations, forbidden arbitrary commands, arguments, traversal, linked inputs and missing anchors',()=>fixture(f=>{
 assert.equal(inspectFixture(f.scope,{operation:'capabilities'},{}).interfaceVersion,1);
 assert.equal(inspectFixture(f.scope,{operation:'registry-check'},f.anchors).indexSha256,f.anchors.registrySha256);
 assert.equal(inspectFixture(f.scope,{operation:'schema-admit',schema:'schema.json'},{}).validator,'ajv@8.21.0');
 assert.equal(inspectFixture(f.scope,{operation:'schema-validate',schema:'schema.json',data:'good.json'},{}).instance,'valid');
 assert.throws(()=>inspectFixture(f.scope,{operation:'shell',command:'echo test'},{}),code('BROKER_COMMAND'));
 assert.throws(()=>planFixture(f.scope,{...create,flags:['--apply']},f.anchors),code('BROKER_COMMAND'));
 assert.throws(()=>planFixture(f.scope,{...create,projectId:'../outside'},f.anchors),code('BROKER_SCOPE'));
 assert.throws(()=>planFixture(f.scope,{...create,pins:'../pins.json'},f.anchors),code('BROKER_SCOPE'));
 assert.throws(()=>planFixture(f.scope,create,{}),code('BROKER_ANCHOR'));
 symlinkSync(join(f.inputs,'pins.json'),join(f.inputs,'linked.json'));
 assert.throws(()=>planFixture(f.scope,{...create,pins:'linked.json'},f.anchors),code('DESCRIPTOR_UNSAFE'));
 assert.throws(()=>inspectFixture(f.scope,create,f.anchors),code('BROKER_PLAN_REQUIRED'));
 assert.equal(existsSync(join(f.ws,'projects','site')),false);
}));
linux('reviewed provision, register, validate, export, independent build and tamper rejection',()=>fixture(f=>{
 const p=planFixture(f.scope,create,f.anchors),a=review(f,p);
 assert.deepEqual(planFixture(f.scope,create,f.anchors),p);
 assert.throws(()=>execute(f,create,p,null),code('APPROVAL_REQUIRED'));
 assert.throws(()=>execute(f,{...create,projectId:'other'},p,a),code('BROKER_PLAN_CHANGED'));
 const result=execute(f,create,p,a),project=join(f.ws,'projects','site'),anchors={...f.anchors,projectSha256:result.projectSha256};
 assert.equal(result.projectSha256,sha(readFileSync(join(project,'project.json'))));
 const check={operation:'contract-check',location:'managed',projectId:'site'};
 const validate={operation:'contract-validate',location:'managed',projectId:'site',contractId:'customer',data:'good.json'};
 assert.equal(inspectFixture(f.scope,check,anchors).projectSha256,anchors.projectSha256);
 assert.equal(inspectFixture(f.scope,validate,anchors).instance,'valid');
 assert.throws(()=>inspectFixture(f.scope,{...validate,data:'bad.json'},anchors),code('DATA_INVALID'));
 const second=join(f.ws,'projects','other');cpSync(project,second,{recursive:true});
 const meta=JSON.parse(readFileSync(join(second,'project.json')));meta.projectId='other';writeFileSync(join(second,'project.json'),JSON.stringify(meta));
 const register={operation:'register',projectId:'other'},rp=planFixture(f.scope,register,f.anchors);
 assert.equal(execute(f,register,rp,review(f,rp)).registered,true);
 const delivery={operation:'export',projectId:'site',destination:'copy'},ep=planFixture(f.scope,delivery,anchors);
 const exported=execute(f,delivery,ep,review(f,ep),anchors),target=exported.target;
 renameSync(f.ws,join(f.scope.path,'unavailable-workspace'));
 assert.deepEqual(readFileSync(join(target,'contracts/customer/1.0.0/schema.json')),schema);
 const standalone={...validate,location:'exported',projectId:'copy'};
 assert.equal(inspectFixture(f.scope,standalone,anchors).instance,'valid');
 const local=join(target,'contracts/customer/1.0.0/schema.json');
 writeFileSync(local,Buffer.concat([schema,Buffer.from('\n')]));
 assert.throws(()=>inspectFixture(f.scope,standalone,anchors),code('PIN_CHANGED'));
 writeFileSync(local,schema);
 if(process.env.UD_HANDOVER_BUILD==='1'){
   const ci=spawnSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:target,encoding:'utf8',timeout:120000});
   assert.equal(ci.status,0,ci.stderr||ci.stdout);
   const build=spawnSync('npm',['run','build'],{cwd:target,encoding:'utf8',timeout:120000});assert.equal(build.status,0,build.stderr||build.stdout);
   assert.equal(existsSync(join(target,'dist','index.html')),true);console.log('Handover broker independent export npm ci/build passed.');
 }
}));
