// Independent disposable filesystem experiment; does not import or enable the CLI writer.
// No user-supplied paths; every test allocates an OS temporary directory.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync,spawn}=require('node:child_process');
const {createHash}=require('node:crypto');

const OLD='{"members":[]}\n', NEXT='{"members":["site"]}\n';
const STALE='{"members":["external"]}\n';
const sha=s=>createHash('sha256').update(s).digest('hex');
const withRoot=fn=>async()=>{const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'ud-writer-lab-'));try{await fn(root);}finally{fs.rmSync(root,{recursive:true,force:true});}};
const p=(r,...parts)=>path.join(r,...parts);
const read=(r,...parts)=>fs.readFileSync(p(r,...parts),'utf8');
const exists=(r,...parts)=>fs.existsSync(p(r,...parts));
const setup=r=>{fs.mkdirSync(p(r,'workspace'));fs.mkdirSync(p(r,'workspace','projects'));fs.writeFileSync(p(r,'workspace','workspace.json'),OLD);};
const prepareExisting=r=>{fs.mkdirSync(p(r,'workspace','projects','site'));fs.writeFileSync(p(r,'workspace','projects','site','project.json'),'fixture\n');};
const evidence=(r,expected,staged=true)=>{
  assert.equal(read(r,'workspace','workspace.json'),expected);
  assert.equal(exists(r,'workspace','.ud-lock','operation.json'),true);
  assert.equal(exists(r,'workspace','.ud-lock','workspace.next.json'),staged);
  if(staged){
    assert.equal(read(r,'workspace','.ud-lock','workspace.next.json'),NEXT);
    assert.equal(fs.statSync(p(r,'workspace','.ud-lock','workspace.next.json'),{bigint:true}).dev,
      fs.statSync(p(r,'workspace','workspace.json'),{bigint:true}).dev);
  }
};

// Runs only as a subprocess in a fixture directory created by the tests below.
// It intentionally models narrow mutation primitives, NOT the production CLI,
// full schema/plan logic, recovery policy, or a platform-specific writer.
function worker(op,stop,reviewed,old,next,drift){
  const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
  const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
  const root=process.cwd(), ws=path.join(root,'workspace'), lock=path.join(ws,'.ud-lock');
  const manifest=path.join(ws,'workspace.json'), staged=path.join(lock,'workspace.next.json');
  const checkpoint=n=>{if(n===stop)process.exit(93);};
  const die=code=>{console.log(code);process.exitCode=1;};
  const create=(target,bytes)=>{const fd=fs.openSync(target,'wx');try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}};
  const freshTree=(target,entries)=>{fs.mkdirSync(target);checkpoint('directory-created');for(const [name,bytes] of entries){create(path.join(target,name),bytes);checkpoint('file:'+name);}};
  try{
    if(op==='init'){freshTree(path.join(root,'fresh'),[['workspace.json',old]]);return;}
    if(op==='export'){
      const src=path.join(root,'source','project.json');
      const bytes=fs.readFileSync(src);if(hash(bytes)!==reviewed)return die('PLAN_CHANGED');
      freshTree(path.join(root,'delivery'),[['project.json',bytes],['index.html','fixture html']]);return;
    }
    if(hash(fs.readFileSync(manifest))!==reviewed)return die('PLAN_CHANGED');
    fs.mkdirSync(lock);create(path.join(lock,'operation.json'),JSON.stringify({operation:op,reviewed}));
    if(stop==='hold-lock'){console.log('READY');setInterval(()=>{},1000);return;}
    checkpoint('lock-acquired');
    if(op==='create')freshTree(path.join(ws,'projects','site'),[['project.json','fixture\n'],['index.html','fixture html']]);
    else if(!fs.statSync(path.join(ws,'projects','site','project.json')).isFile())return die('FIXTURE_MISSING');
    checkpoint('project-ready');
    create(staged,next);checkpoint('membership-staged');
    // Simulated external change immediately before the final comparison.
    if(drift)fs.writeFileSync(manifest,drift);
    if(hash(fs.readFileSync(manifest))!==reviewed)return die('PLAN_CHANGED');
    fs.renameSync(staged,manifest);checkpoint('membership-committed');
    fs.unlinkSync(path.join(lock,'operation.json'));fs.rmdirSync(lock);
  }catch(e){die(e.code||e.name);}
}
const args=(op,stop='',reviewed=sha(OLD),drift='')=>['-e','('+worker.toString()+')('+[op,stop,reviewed,OLD,NEXT,drift].map(value=>JSON.stringify(value)).join(',')+')'];
function run(r,op,stop='',reviewed=sha(OLD),drift=''){
  const child=spawnSync(process.execPath,args(op,stop,reviewed,drift),{cwd:r,encoding:'utf8',timeout:10000});
  assert.ifError(child.error);return child;
}
const result=(child,exit,code)=>{assert.equal(child.status,exit,child.stderr||child.stdout);if(code)assert.equal(child.stdout.trim(),code);};

test('directory fsync native observation (not a durability assertion)',withRoot(r=>{
  let fd, outcome;
  try{fd=fs.openSync(r,fs.constants.O_RDONLY);fs.fsyncSync(fd);outcome='succeeded';}
  catch(e){outcome=e.code||e.name;}
  finally{if(fd!==undefined)fs.closeSync(fd);}
  console.log('OBS directory-fsync '+process.platform+' '+outcome);
  assert.ok(typeof outcome==='string'&&outcome.length>0);
}));
test('exclusive file create and case aliases: native no-clobber evidence',withRoot(r=>{
  const original=p(r,'Existing.txt');
  const fd=fs.openSync(original,'wx');try{fs.writeFileSync(fd,'original');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  assert.throws(()=>fs.writeFileSync(original,'replacement',{flag:'wx'}),{code:'EEXIST'});
  let aliasOutcome;
  try{fs.writeFileSync(p(r,'existing.txt'),'alias',{flag:'wx'});aliasOutcome='allowed';}
  catch(e){assert.equal(e.code,'EEXIST');aliasOutcome=e.code;}
  console.log('OBS case-alias-file '+process.platform+' '+aliasOutcome);
  assert.equal(fs.readFileSync(original,'utf8'),'original');
}));
test('same-volume stage and manifest replacement; existing directory no clobber',withRoot(r=>{
  setup(r);result(run(r,'create'),0);
  assert.equal(read(r,'workspace','workspace.json'),NEXT);
  assert.equal(read(r,'workspace','projects','site','project.json'),'fixture\n');
  assert.equal(exists(r,'workspace','.ud-lock'),false);
  result(run(r,'create','',sha(NEXT)),1,'EEXIST');
  assert.equal(read(r,'workspace','projects','site','project.json'),'fixture\n');
  assert.equal(read(r,'workspace','workspace.json'),NEXT);
}));
test('init abrupt exit preserves partial target; retry refuses existing directory',withRoot(r=>{
  result(run(r,'init','directory-created'),93);
  assert.equal(exists(r,'fresh'),true);assert.equal(exists(r,'fresh','workspace.json'),false);
  result(run(r,'init'),1,'EEXIST');assert.deepEqual(fs.readdirSync(p(r,'fresh')),[]);
}));
test('managed create abrupt exit before descriptor completion retains lock and old authority',withRoot(r=>{
  setup(r);result(run(r,'create','file:project.json'),93);
  evidence(r,OLD,false);assert.equal(read(r,'workspace','projects','site','project.json'),'fixture\n');
  assert.equal(exists(r,'workspace','projects','site','index.html'),false);
  result(run(r,'create'),1,'EEXIST');evidence(r,OLD,false);
}));
test('managed create abrupt exit after stage retains complete stage and old authority',withRoot(r=>{
  setup(r);result(run(r,'create','membership-staged'),93);
  evidence(r,OLD);assert.equal(read(r,'workspace','projects','site','index.html'),'fixture html');
}));
test('register abrupt exit before replacement preserves preexisting project and stage',withRoot(r=>{
  setup(r);prepareExisting(r);result(run(r,'register','membership-staged'),93);
  evidence(r,OLD);assert.equal(read(r,'workspace','projects','site','project.json'),'fixture\n');
}));
test('register abrupt exit after replacement preserves committed authority and journal',withRoot(r=>{
  setup(r);prepareExisting(r);result(run(r,'register','membership-committed'),93);
  evidence(r,NEXT,false);assert.equal(read(r,'workspace','projects','site','project.json'),'fixture\n');
  result(run(r,'register','',sha(NEXT)),1,'EEXIST');evidence(r,NEXT,false);
}));
test('export abrupt exit preserves source and partial destination; no overwrite retry',withRoot(r=>{
  fs.mkdirSync(p(r,'source'));fs.writeFileSync(p(r,'source','project.json'),'source bytes');
  result(run(r,'export','file:project.json',sha('source bytes')),93);
  assert.equal(read(r,'source','project.json'),'source bytes');
  assert.equal(read(r,'delivery','project.json'),'source bytes');
  assert.equal(exists(r,'delivery','index.html'),false);
  result(run(r,'export','',sha('source bytes')),1,'EEXIST');
  assert.equal(read(r,'delivery','project.json'),'source bytes');
}));
test('stale reviewed manifest refuses before lock; stale export source refuses before destination',withRoot(r=>{
  setup(r);fs.writeFileSync(p(r,'workspace','workspace.json'),STALE);
  result(run(r,'create'),1,'PLAN_CHANGED');assert.equal(read(r,'workspace','workspace.json'),STALE);
  assert.equal(exists(r,'workspace','.ud-lock'),false);
  fs.mkdirSync(p(r,'source'));fs.writeFileSync(p(r,'source','project.json'),'changed bytes');
  result(run(r,'export','',sha('original bytes')),1,'PLAN_CHANGED');assert.equal(exists(r,'delivery'),false);
}));
test('external edit after stage refuses replacement; old reviewed stage retained',withRoot(r=>{
  setup(r);result(run(r,'create','',sha(OLD),STALE),1,'PLAN_CHANGED');
  evidence(r,STALE);
}));
test('held-open destination native replacement outcome preserves either authority and appropriate stage',withRoot(r=>{
  setup(r);prepareExisting(r);
  const held=fs.openSync(p(r,'workspace','workspace.json'),'r');
  try{
    const child=run(r,'register');
    if(child.status===0){
      assert.equal(read(r,'workspace','workspace.json'),NEXT);
      assert.equal(exists(r,'workspace','.ud-lock'),false);
      assert.equal(fs.readFileSync(held,'utf8'),OLD);
      console.log('OBS held-open-replace '+process.platform+' allowed');
    }else{
      result(child,1);assert.match(child.stdout.trim(),/^(EPERM|EACCES|EBUSY)$/);
      evidence(r,OLD);assert.equal(fs.readFileSync(held,'utf8'),OLD);
      console.log('OBS held-open-replace '+process.platform+' '+child.stdout.trim());
    }
  }finally{fs.closeSync(held);}
}));
test('live competing writer denied; forced child termination retains journal',withRoot(async r=>{
  setup(r);
  const child=spawn(process.execPath,args('create','hold-lock'),{cwd:r,stdio:['ignore','pipe','pipe']});
  const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
  try{
    await new Promise((resolve,reject)=>{
      let output='';const timer=setTimeout(()=>reject(new Error('child readiness timeout')),5000);
      const finish=fn=>v=>{clearTimeout(timer);fn(v);};
      child.once('error',finish(reject));child.once('close',finish(()=>reject(new Error('child exited before ready'))));
      child.stdout.on('data',buf=>{output+=buf;if(output.includes('READY')){clearTimeout(timer);resolve();}});
    });
    result(run(r,'create'),1,'EEXIST');evidence(r,OLD,false);
  }finally{child.kill();const end=await closed;assert.ok(end.signal||end.code!==0,'held child unexpectedly exited normally');}
  evidence(r,OLD,false);result(run(r,'create'),1,'EEXIST');
}));
test('native identity, hardlink and junction/symlink observations on fixture volume',withRoot(r=>{
  setup(r);const original=p(r,'workspace'),moved=p(r,'moved');
  const before=fs.statSync(original,{bigint:true});fs.renameSync(original,moved);
  const after=fs.statSync(moved,{bigint:true});assert.equal(before.dev,after.dev);assert.equal(before.ino,after.ino);assert.notEqual(after.ino,0n);
  const originalManifest=p(r,'moved','workspace.json'),hard=p(r,'hard.json'),alias=p(r,'alias');
  fs.linkSync(originalManifest,hard);assert.ok(fs.lstatSync(originalManifest).nlink>=2);
  fs.symlinkSync(moved,alias,process.platform==='win32'?'junction':'dir');
  try{assert.equal(fs.lstatSync(alias).isSymbolicLink(),true);assert.equal(fs.realpathSync(alias),fs.realpathSync(moved));}
  finally{fs.unlinkSync(alias);}
}));
