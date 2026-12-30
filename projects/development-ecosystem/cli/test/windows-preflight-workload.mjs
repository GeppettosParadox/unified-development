// Shared, exact four-operation fixture workload for correctness and paired timing.
// No host configuration changes; only self-minted disposable writer roots.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {withWindowsWriterFixture,applyPlan,inspect} from '../src/workspace.ts';
import {nativePreflight} from '../src/windows-native-preflight.ts';
import {canonical,hash} from '../src/core.ts';

export function runNativeWorkload(mode){
  if(mode!=='serial'&&mode!=='batched')throw Error('Unknown workload mode.');
  const expected=mode==='serial'?[1,3,3,2]:[1,2,2,1];
  return withWindowsWriterFixture(f=>{
    const start=performance.now(),deltas=[];
    const read=(...parts)=>readFileSync(join(...parts),'utf8');
    const reviewed=(o)=>{
      const before=f.nativeStats().calls,p=f.plan(o);
      assert.equal(f.nativeStats().calls,before);
      assert.equal(f.apply(o,p.digest).code,'APPLIED');
      deltas.push(f.nativeStats().calls-before);
    };
    const o={command:'init',name:'workspace'},p=f.plan(o);
    assert.deepEqual(f.nativeStats(),{calls:0,checks:0,elapsedMs:0});
    assert.throws(()=>applyPlan(o,p.digest,()=>{},f.writer),e=>e.code==='PLATFORM_UNVERIFIED');
    reviewed(o);const ws=join(f.root,'workspace');
    reviewed({command:'create',name:'site',profile:'static-web',workspace:ws});
    const site=join(ws,'projects','site'),existing=join(ws,'projects','existing');mkdirSync(existing);
    writeFileSync(join(existing,'project.json'),canonical({manifestVersion:1,projectId:'existing',profileId:'static-web',profileRevision:0,roles:{entry:'index.html'},capabilities:['static-web'],mode:'prototype',contractPins:[]}));
    writeFileSync(join(existing,'index.html'),'fixture');
    const existingBefore=[read(existing,'project.json'),read(existing,'index.html')];
    reviewed({command:'register',name:'existing',workspace:ws});
    assert.deepEqual([read(existing,'project.json'),read(existing,'index.html')],existingBefore);
    const dest=join(f.root,'delivery'),before=f.nativeStats().calls,ep=f.exportPlan(site,dest);
    assert.equal(f.nativeStats().calls,before);assert.equal(f.export(site,dest,ep.digest).code,'EXPORTED');
    deltas.push(f.nativeStats().calls-before);
    assert.equal(inspect(ws,true).code,'FILES_VALID');assert.equal(inspect(dest,true).code,'FILES_VALID');
    assert.equal(read(site,'index.html'),read(dest,'index.html'));
    assert.equal(read(site,'project.json'),read(dest,'project.json'));
    assert.equal(existsSync(join(ws,'.ud-lock')),false);
    assert.deepEqual(deltas,expected);
    assert.throws(()=>nativePreflight(f.root,[{path:join(f.root,'..','outside'),kind:'directory'}]),e=>e.code==='PATH_OUTSIDE_FIXTURE');
    const stats=f.nativeStats();assert.ok(stats.checks>stats.calls);assert.ok(stats.elapsedMs>0);
    return {mode,calls:stats.calls,checks:stats.checks,nativeMs:Math.round(stats.elapsedMs),wallMs:Math.round(performance.now()-start),deltas,
      fingerprint:hash([read(ws,'workspace.json'),read(site,'project.json'),read(site,'index.html'),...existingBefore,read(dest,'project.json'),read(dest,'index.html')])};
  },{nativePreflight:mode==='serial'?true:'batched'});
}
