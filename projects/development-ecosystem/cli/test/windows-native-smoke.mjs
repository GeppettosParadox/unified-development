// Explicit opt-in: fresh Windows fixture or separately selected disposable pilot; no public CLI apply.
// npm cache, install and build output live in disposable fixture scope.
// Initial npm registry access only for pinned fixture packages; relocated reinstall is offline.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,rmSync,readdirSync,mkdtempSync,mkdirSync,realpathSync,renameSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {withWindowsWriterFixture,withWindowsWriterPilot,inspect} from '../src/workspace.ts';
import {PILOT_ACK} from '../src/windows-writer-fixture.ts';
if(process.platform!=='win32')throw Error('Windows native smoke requires native Windows.');
const npmCli=process.env.UD_NPM_CLI||join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');
assert.ok(existsSync(npmCli),'npm-cli.js not found; set UD_NPM_CLI to your installed npm CLI.');
function run(cwd,args,expected=0){
  const proc=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:120000,maxBuffer:2*1024*1024});
  // Avoid emitting user-specific paths from subprocess traces.
  if(proc.status!==expected){
    const code=(proc.stdout+'\n'+proc.stderr).match(/\b(?:ENOTCACHED|EAI_AGAIN|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|E404|EINTEGRITY|EPERM|EACCES|TS\d{4})\b/)?.[0];
    throw Error('Native subprocess failed: status='+proc.status+' code='+(code||proc.error?.code||'UNKNOWN'));
  }
  return proc.stdout+'\n'+proc.stderr;
}
const args=process.argv.slice(2);
if(args.length>1||(args.length===1&&args[0]!=='--selected-pilot'))throw Error('Expected no arguments or --selected-pilot.');
function generate(f,cache){
  const create=(name,profile)=>{const o={command:'create',name,profile};const p=f.plan(o);assert.equal(f.apply(o,p.digest).code,'APPLIED');return join(f.root,name);};
  const npm=(dir,args,expected=0)=>run(dir,[npmCli,...args,'--cache',cache],expected);
  const install=dir=>npm(dir,['ci','--ignore-scripts','--no-audit','--no-fund','--fetch-retries=0','--fetch-timeout=15000']);
  const site=create('static','static-web');
  assert.match(readFileSync(join(site,'index.html'),'utf8'),/<h1>New project<\/h1>/);assert.equal(inspect(site,true).code,'FILES_VALID');
  console.log('PASS native static generation and role checks');
  const typed=create('typed','react-ts');assert.equal(existsSync(join(typed,'node_modules')),false);
  install(typed);console.log('PASS pinned npm ci with scripts disabled');
  assert.match(run(typed,['node_modules/typescript/bin/tsc','--version']),/Version 5\.9\.3/);
  npm(typed,['run','check']);
  const entry=join(typed,'src','main.tsx'),original=readFileSync(entry,'utf8');
  writeFileSync(entry,original.replace("const title: string = 'New project'","const title: string = 123"));
  try{assert.match(npm(typed,['run','check'],2),/TS2322/);}finally{writeFileSync(entry,original);}
  console.log('PASS native tsc positive and deliberate TS2322 negative');
  npm(typed,['run','build']);assert.ok(existsSync(join(typed,'dist','index.html')));console.log('PASS native Vite build');
  const dest=join(f.root,'delivered'),p=f.exportPlan(typed,dest);
  assert.equal(f.export(typed,dest,p.digest).code,'EXPORTED');
  for(const file of p.files)assert.deepEqual(readFileSync(join(typed,file.path)),readFileSync(join(dest,file.path)));
  assert.equal(existsSync(join(dest,'node_modules')),false);assert.equal(existsSync(join(dest,'dist')),false);
  return {typed,dest};
}
function rebuild(dest,cache){
  const npm=(dir,args,expected=0)=>run(dir,[npmCli,...args,'--cache',cache],expected);
  // Reuse only the isolated cache; no dependency files from the original.
  npm(dest,['ci','--offline','--ignore-scripts','--no-audit','--no-fund']);npm(dest,['run','build']);
  assert.ok(existsSync(join(dest,'dist','index.html')));assert.equal(inspect(dest,true).code,'FILES_VALID');
  assert.ok(readdirSync(join(dest,'dist','assets')).some(n=>n.endsWith('.js')));
  console.log('PASS independent relocated offline npm ci/build after original path unavailable');
  // No browser execution is claimed. Probe the real Vite HTTP preview and JS asset
  // in a child so the outer fixture lifetime remains strictly synchronous.
  const code=`
    import {spawn} from 'node:child_process'; import {createServer} from 'node:net'; import {once} from 'node:events'; import assert from 'node:assert/strict';
    const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));
    const p=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'ignore'});
    try {
      const url='http://127.0.0.1:'+port;let html='';
      for(let i=0;i<100;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(1000)});if(r.ok){html=await r.text();break;}}catch{}if(p.exitCode!==null)break;await new Promise(r=>setTimeout(r,100));}
      assert.match(html,/<div id="root"><\\/div>/);const asset=html.match(/src="(\\/assets\\/[^"]+\\.js)"/)?.[1];assert.ok(asset);
      const js=await fetch(url+asset,{signal:AbortSignal.timeout(3000)});assert.equal(js.status,200);assert.ok((await js.text()).length>0);
    }finally{if(p.exitCode===null){const done=once(p,'exit');p.kill();await done;}}
  `;
  run(dest,['--input-type=module','--eval',code]);console.log('PASS relocated native HTTP preview and JS asset');
}

if(args.length===0){
  withWindowsWriterFixture(f=>{
    const cache=join(f.root,'npm-cache'),{typed,dest}=generate(f,cache);
    rmSync(typed,{recursive:true,force:true});assert.equal(existsSync(typed),false);
    rebuild(dest,cache);
  });
}else{
  // Test harness owns the parent and archive; the pilot API itself never
  // removes, renames or reopens the selected root. No user workspace is used.
  const parent=mkdtempSync(join(realpathSync(tmpdir()),'ud-pilot-smoke-'));
  try{
    const root=join(parent,'ud-win-pilot-native-smoke'),cache=join(parent,'npm-cache');
    mkdirSync(root);
    const {typed,dest}=withWindowsWriterPilot(root,PILOT_ACK,f=>{
      assert.equal(f.root,root);return generate(f,cache);
    });
    // Physically relocate delivery outside the original workspace and make
    // the old source path unavailable; preserve the complete original as archive.
    const delivery=join(parent,'relocated-delivery'),archive=join(parent,'original-archive');
    renameSync(dest,delivery);renameSync(root,archive);
    assert.equal(existsSync(root),false);assert.equal(existsSync(typed),false);
    assert.equal(existsSync(join(archive,'typed','src','main.tsx')),true);
    assert.equal(existsSync(join(delivery,'node_modules')),false);
    assert.equal(existsSync(join(delivery,'dist')),false);
    rebuild(delivery,cache);
    console.log('PASS selected-pilot relocated outside original root; archive preserved');
  }finally{rmSync(parent,{recursive:true,force:true});}
}
