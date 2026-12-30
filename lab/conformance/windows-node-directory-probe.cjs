// Native Windows Node-only comparison; no user path or CLI integration.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const os=require('node:os');
const path=require('node:path');
if(process.platform!=='win32')throw Error('Native Windows required');
const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'ud-node-dir-flush-'));
const result=[];
try{
  const directory=path.join(root,'directory');
  fs.mkdirSync(directory);
  const control=path.join(directory,'file');
  fs.writeFileSync(control,'fixture',{flag:'wx'});
  function observe(name,target,flags){
    let fd,phase='open',code=null;
    try{fd=fs.openSync(target,flags);phase='sync';fs.fsyncSync(fd);}
    catch(e){code=e.code||e.name;}
    finally{
      if(fd!==undefined){try{fs.closeSync(fd);}catch(e){phase='close';code=e.code||e.name;}}
    }
    result.push({name,phase:code?phase:'complete',code,succeeded:code===null});
  }
  observe('file-write-control',control,fs.constants.O_WRONLY);
  if(!result[0].succeeded)throw Error('Regular file control failed');
  observe('directory-read',directory,fs.constants.O_RDONLY);
  observe('directory-write',directory,fs.constants.O_WRONLY);
  observe('directory-read-write',directory,fs.constants.O_RDWR);
  if(typeof fs.constants.O_SYNC==='number'&&fs.constants.O_SYNC!==0){
    observe('directory-write-sync',directory,fs.constants.O_WRONLY|fs.constants.O_SYNC);
    observe('directory-read-write-sync',directory,fs.constants.O_RDWR|fs.constants.O_SYNC);
  }
  // Rehearse existing writer checkpoint ordering with native Node directory
  // flushes. Not the actual CLI or a power-loss experiment. Identity check
  // prevents using a mismatched handle in this cooperative fixture only.
  const checkpoints=[];
  function flushDir(dir,label){
    const before=fs.lstatSync(dir,{bigint:true});
    assert.ok(before.isDirectory()&&!before.isSymbolicLink()&&before.ino!==0n);
    const fd=fs.openSync(dir,fs.constants.O_WRONLY);
    try{
      const opened=fs.fstatSync(fd,{bigint:true});
      assert.ok(opened.isDirectory()&&opened.dev===before.dev&&opened.ino===before.ino);
      fs.fsyncSync(fd);
    }finally{fs.closeSync(fd);}
    checkpoints.push(label);
  }
  function writeExclusive(file,bytes){
    const fd=fs.openSync(file,'wx');
    try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  }
  let sequence='not-attempted';
  if(result.find(r=>r.name==='directory-write').succeeded){
    const ws=path.join(root,'workspace'),lock=path.join(ws,'.ud-lock'),projects=path.join(ws,'projects');
    const manifest=path.join(ws,'workspace.json'),stage=path.join(lock,'workspace.next.json'),journal=path.join(lock,'operation.json');
    fs.mkdirSync(ws);flushDir(root,'workspace-created');
    fs.mkdirSync(projects);writeExclusive(manifest,'old');flushDir(projects,'projects-created');flushDir(ws,'workspace-created-content');
    fs.mkdirSync(lock);flushDir(ws,'lock-created');
    writeExclusive(journal,'journal');flushDir(lock,'journal-created');
    const site=path.join(projects,'site');fs.mkdirSync(site);flushDir(projects,'project-created');
    writeExclusive(path.join(site,'project.json'),'fixture');flushDir(site,'project-content');
    writeExclusive(stage,'new');flushDir(lock,'stage-created');
    assert.equal(fs.readFileSync(manifest,'utf8'),'old');
    fs.renameSync(stage,manifest);flushDir(ws,'manifest-replaced');flushDir(lock,'stage-removed');
    assert.equal(fs.readFileSync(manifest,'utf8'),'new');assert.equal(fs.existsSync(stage),false);
    fs.unlinkSync(journal);fs.rmdirSync(lock);flushDir(ws,'lock-removed');
    assert.equal(fs.readFileSync(path.join(site,'project.json'),'utf8'),'fixture');
    assert.equal(fs.existsSync(lock),false);sequence='completed';
  }
  console.log(JSON.stringify({platform:process.platform,node:process.version,observations:result,count:result.length,sequence,checkpoints,writerEnabled:false},null,2));
}finally{fs.rmSync(root,{recursive:true,force:true});}
