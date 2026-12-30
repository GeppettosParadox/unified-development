// Native Windows Node-only comparison; no user path or CLI integration.
const fs=require('node:fs');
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
  console.log(JSON.stringify({platform:process.platform,node:process.version,observations:result,count:result.length,writerEnabled:false},null,2));
}finally{fs.rmSync(root,{recursive:true,force:true});}
