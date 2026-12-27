// Explicit opt-in native integration. No CLI command installs or executes tools.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
if(process.platform!=='linux')throw Error('Native writer smoke is Linux-only until Windows writer support is verified.');
const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const root=mkdtempSync(join(tmpdir(),'ud-native-')),relocation=mkdtempSync(join(tmpdir(),'ud-relocation-'));
const offline=process.env.UD_OFFLINE==='1';
const browser=process.env.UD_CHROMIUM||'chromium';
const skipBrowser=process.env.UD_SKIP_BROWSER==='1';
const run=(cwd,cmd,args,expected=0)=>{
 const r=spawnSync(cmd,args,{cwd,encoding:'utf8',timeout:120000,maxBuffer:2*1024*1024});
 assert.equal(r.status,expected,(r.error?.message||'')+'\n'+r.stdout+'\n'+r.stderr);return r.stdout;
};
const command=(args)=>JSON.parse(run(root,process.execPath,[cli,...args,'--json'])).data;
const create=(name,profile)=>{const a=['create',name,'--profile',profile],p=command([...a,'--plan']);return command([...a,'--apply','--digest',p.digest]).target;};
const install=dir=>run(dir,'npm',['ci','--ignore-scripts','--no-audit','--no-fund',...(offline?['--offline']:[])]);
const build=dir=>run(dir,'npm',['run','build']);
async function freePort(){
 const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));return port;
}
// Use local DevTools protocol rather than --dump-dom (headless-shell lacks that CLI behavior).
async function render(url,profile){
 const port=await freePort(), endpoint='http://127.0.0.1:'+port;
 const proc=spawn(browser,['--headless','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--user-data-dir='+join(root,'chromium-'+profile),'--remote-debugging-port='+port,...(process.env.UD_CHROMIUM_NO_SANDBOX==='1'?['--no-sandbox','--no-zygote']:[]),url],{stdio:['ignore','ignore','pipe']});
 let diagnostics='';proc.stderr.on('data',c=>diagnostics+=c);proc.on('error',e=>diagnostics+=e.message);
 let ws;
 try{
  let page;
  for(let i=0;i<100;i++){try{const pages=await (await fetch(endpoint+'/json/list')).json();page=pages.find(p=>p.type==='page');if(page)break;}catch{}if(proc.exitCode!==null)break;await new Promise(r=>setTimeout(r,100));}
  assert.ok(page,diagnostics||'Chromium DevTools unavailable');
  ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  let id=0;
  async function evaluate(){
    const n=++id;
    return await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{ws.removeEventListener('message',receive);reject(Error('Browser evaluation timed out'));},5000);
      function receive(event){const x=JSON.parse(event.data);if(x.id!==n)return;clearTimeout(timer);ws.removeEventListener('message',receive);if(x.error)reject(Error(x.error.message));else resolve(x.result.result.value);}
      ws.addEventListener('message',receive);
      ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression:'document.querySelector("h1")?.textContent',returnByValue:true}}));
    });
  }
  for(let i=0;i<60;i++){if(await evaluate()==='New project')return 'New project';await new Promise(r=>setTimeout(r,100));}
  throw Error('Expected browser heading not rendered');
 }finally{
  ws?.close();if(proc.pid&&proc.exitCode===null){const exited=once(proc,'exit');proc.kill();await exited;}
 }
}
let child;
try{
 const staticSite=create('static','static-web');
 if(!skipBrowser){assert.equal(await render(pathToFileURL(join(staticSite,'index.html')).href,'static'),'New project');console.log('PASS static browser smoke');}
 else console.log('SKIP static browser smoke (explicit opt-out)');
 const site=create('typed','react-ts');assert.equal(existsSync(join(site,'node_modules')),false);install(site);
 console.log('PASS pinned npm ci (scripts disabled)');
 const compiler=run(site,process.execPath,['node_modules/typescript/bin/tsc','--version']).trim();
 assert.equal(compiler,'Version 5.9.3');run(site,'npm',['run','check']);
 const file=join(site,'src/main.tsx'),original=readFileSync(file,'utf8');
 writeFileSync(file,original.replace("const title: string = 'New project'","const title: string = 123"));
 try{assert.match(run(site,'npm',['run','check'],2),/TS2322/);}finally{writeFileSync(file,original);}
 console.log('PASS native tsc positive and intentional TS2322 negative');
 build(site);assert.ok(existsSync(join(site,'dist/index.html')));console.log('PASS native Vite build');
 const dest=join(relocation,'exported'),a=['export',site,'--to',dest],p=command([...a,'--plan']);
 command([...a,'--apply','--digest',p.digest]);assert.equal(existsSync(join(dest,'node_modules')),false);assert.equal(existsSync(join(dest,'dist')),false);
 // Remove original, ensuring source export cannot accidentally resolve its dependencies.
 rmSync(site,{recursive:true,force:true});install(dest);build(dest);
 console.log('PASS relocated fresh npm ci/build after original removed');
 const port=await freePort();
 child=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:dest,stdio:['ignore','pipe','pipe']});
 let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const url='http://127.0.0.1:'+port;
 let ready=false;
 for(let i=0;i<100;i++){try{const res=await fetch(url);if(res.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.ok(ready,output);console.log('PASS relocated native HTTP preview');
 if(!skipBrowser){assert.equal(await render(url,'react'),'New project');console.log('PASS relocated React browser smoke');}
 else console.log('SKIP relocated React browser smoke (explicit opt-out)');
}finally{
 if(child&&child.exitCode===null){child.kill();await once(child,'exit');}
 rmSync(root,{recursive:true,force:true});rmSync(relocation,{recursive:true,force:true});
}
