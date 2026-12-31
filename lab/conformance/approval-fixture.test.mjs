import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync,readFileSync,writeFileSync,renameSync,mkdirSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {directory,hash} from '../../projects/development-ecosystem/cli/src/core.ts';
import {mintAuthority,reviewFixture,claimFixture,reviewedBinding} from './approval-fixture.mjs';
const linux=(name,fn)=>test(name,{skip:process.platform!=='linux'},fn);
const now=1700000000000,registry='a'.repeat(64);
const code=x=>e=>e?.code===x;
const planObject=(scope,extra={})=>{const payload={version:4,operation:'create',target:join(scope.path,'workspace','projects','site'),workspace:{path:join(scope.path,'workspace')},governance:{registryDigest:registry},files:[{path:'project.json',content:'{}\n'}],...extra};return {...payload,digest:hash(payload)};};
function fixture(fn){
 const root=mkdtempSync(join(realpathSync(tmpdir()),'ud-approval-task-')),scope=directory(root),authority=mintAuthority();
 try{return fn({root,scope,authority,plan:planObject(scope)});}finally{rmSync(root,{recursive:true,force:true});rmSync(authority.path,{recursive:true,force:true});}
}
const actors={requester:'fixture-agent',reviewer:'fixture-reviewer',ttlMs:1000};
const issue=f=>reviewFixture(f.authority,f.scope,f.plan,actors,now);
const claim=(f,receipt,plan=f.plan,requester=actors.requester,at=now)=>claimFixture(f.authority,f.scope,plan,requester,receipt,at);
test('approval writes remain Linux-only', {skip:process.platform==='linux'},()=>assert.throws(()=>mintAuthority(),code('PLATFORM_UNVERIFIED')));
linux('separately retained exact receipt, persisted exclusive claim and reopened authority replay refusal',()=>fixture(f=>{
 const receipt=issue(f);const b=reviewedBinding(f.plan,f.scope);
 const stored=JSON.parse(readFileSync(join(f.authority.path,receipt.id+'.approval.json'),'utf8'));assert.deepEqual(stored.binding,b);
 assert.notEqual(f.scope.path,f.authority.path);
 assert.equal(claim(f,receipt).claimed,true);
 const reopened={...f.authority};
 assert.throws(()=>claimFixture(reopened,f.scope,f.plan,actors.requester,receipt,now),code('APPROVAL_REPLAY'));
}));
linux('missing, unknown, forged receipt and self-approval are refused',()=>fixture(f=>{
 assert.throws(()=>claim(f,null),code('APPROVAL_REQUIRED'));
 const receipt=issue(f);
 assert.throws(()=>claim(f,{...receipt,id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}),code('APPROVAL_UNAVAILABLE'));
 assert.throws(()=>claim(f,{...receipt,receiptSha256:'0'.repeat(64)}),code('APPROVAL_TAMPERED'));
 assert.throws(()=>reviewFixture(f.authority,f.scope,f.plan,{...actors,reviewer:actors.requester},now),code('APPROVAL_ACTORS'));
}));
linux('tamper, stale plan, wrong requester, retired plan, wrong scope and expired approval refuse before claim',()=>fixture(f=>{
 const receipt=issue(f);
 for(const [p,c] of [
  [planObject(f.scope,{target:join(f.root,'different')}),'APPROVAL_MISMATCH'],
  [planObject(f.scope,{governance:{registryDigest:'b'.repeat(64)}}),'APPROVAL_MISMATCH'],
  [planObject(f.scope,{files:[{path:'project.json',content:'{"changed":true}'}]}),'APPROVAL_MISMATCH'],
  [planObject(f.scope,{version:3}),'APPROVAL_PLAN_VERSION'],
  [planObject(f.scope,{target:join(f.root,'..','other')}),'APPROVAL_SCOPE'],
  [{...f.plan,target:join(f.root,'changed')},'APPROVAL_PLAN_CHANGED']
 ])assert.throws(()=>claim(f,receipt,p),code(c));
 assert.throws(()=>claim(f,receipt,f.plan,'different-agent'),code('APPROVAL_MISMATCH'));
 assert.throws(()=>claim(f,receipt,f.plan,actors.requester,now+1000),code('APPROVAL_EXPIRED'));
 assert.throws(()=>claim(f,receipt,f.plan,actors.requester,now-1),code('APPROVAL_EXPIRED'));
 const path=join(f.authority.path,receipt.id+'.approval.json'),raw=readFileSync(path);
 writeFileSync(path,Buffer.concat([raw,Buffer.from('\n')]));
 assert.throws(()=>claim(f,receipt),code('APPROVAL_TAMPERED'));writeFileSync(path,raw);
 assert.equal(claim(f,receipt).claimed,true);
}));
linux('authority disappearance, replacement and linked receipt fail closed',()=>fixture(f=>{
 const receipt=issue(f),path=join(f.authority.path,receipt.id+'.approval.json'),saved=path+'.saved';
 renameSync(path,saved);symlinkSync(saved,path);
 assert.throws(()=>claim(f,receipt),code('APPROVAL_UNAVAILABLE'));
 rmSync(path);renameSync(saved,path);
 const relocated=f.authority.path+'-old';renameSync(f.authority.path,relocated);mkdirSync(f.authority.path,{mode:0o700});
 try{assert.throws(()=>claim(f,receipt),code('APPROVAL_AUTHORITY'));}finally{rmSync(f.authority.path,{recursive:true});renameSync(relocated,f.authority.path);}
 assert.equal(claim(f,receipt).claimed,true);
}));
