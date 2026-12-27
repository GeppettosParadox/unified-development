import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, readdirSync, mkdirSync, symlinkSync, linkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const cli=fileURLToPath(new URL('../src/cli.ts',import.meta.url));
const linux={skip:process.platform!=='linux'};
const withRoot=fn=>{const root=mkdtempSync(join(tmpdir(),'ud-m2-'));try{return fn(root);}finally{rmSync(root,{recursive:true,force:true});}};
const run=(root,args)=>spawnSync(process.execPath,[cli,...args,'--json'],{cwd:root,encoding:'utf8',timeout:10000});
function response(root,args,exit=0,code='PLAN_ONLY'){
 const r=run(root,args);assert.equal(r.status,exit,r.stderr||r.stdout);
 const x=JSON.parse(r.stdout);assert.equal(x.code,code);return x.data;
}
const create=(root,profile='react-ts',name='site',extra=[])=>{const a=['create',name,'--profile',profile,...extra];const p=response(root,[...a,'--plan']);return response(root,[...a,'--apply','--digest',p.digest],0,'APPLIED').target;};
const exp=(root,src,dst)=>['export',src,'--to',dst];
const plan=(r,a)=>response(r,[...a,'--plan']);
const apply=(r,a,d)=>response(r,[...a,'--apply','--digest',d],0,'EXPORTED');
test('typed plan deterministic with exact profile, npm lock and no writes',()=>withRoot(r=>{
 const a=['create','site','--profile','react-ts'];const p=plan(r,a);assert.deepEqual(p,plan(r,a));
 assert.deepEqual(p.directories,['src']);assert.equal(p.files.length,7);assert.deepEqual(readdirSync(r),[]);
 const files=Object.fromEntries(p.files.map(f=>[f.path,f.content]));
 const pkg=JSON.parse(files['package.json']),lock=JSON.parse(files['package-lock.json']);
 assert.deepEqual(Object.keys(pkg.dependencies),['react','react-dom']);assert.equal(lock.name,'site');
 assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies);assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies);
 for(const v of Object.values({...pkg.dependencies,...pkg.devDependencies}))assert.match(v,/^\d+\.\d+\.\d+$/);
 assert.ok(Object.entries(lock.packages).filter(([k])=>k).every(([,v])=>v.integrity&&v.resolved.startsWith('https://registry.npmjs.org/')));
 assert.equal(p.applySupported,process.platform==='linux');
}));
test('typed managed creation checks all roles and preserves other project',linux,()=>withRoot(r=>{
 const a=['init','workspace'];const p=plan(r,a);response(r,[...a,'--apply','--digest',p.digest],0,'APPLIED');
 const w=join(r,'workspace');create(r,'static-web','static',['--workspace',w]);const site=create(r,'react-ts','typed',['--workspace',w,'--mode','draft']);
 response(r,['validate',w,'--check-files'],0,'FILES_VALID');
 assert.equal(JSON.parse(readFileSync(join(site,'project.json'))).mode,'draft');
 assert.equal(existsSync(join(site,'node_modules')),false);
 rmSync(join(site,'package-lock.json'));response(r,['validate',site,'--check-files'],1,'ROLE_MISSING');
}));
test('export exact bytes, no content in plan, secrets and cache excluded',linux,()=>withRoot(r=>{
 const src=create(r),dst=join(r,'exported');const body=readFileSync(join(src,'src/main.tsx'),'utf8').replace('New project','Edited project');writeFileSync(join(src,'src/main.tsx'),body);
 writeFileSync(join(src,'.env'),'SENTINEL_PRIVATE_VALUE');mkdirSync(join(src,'node_modules'));writeFileSync(join(src,'node_modules','sentinel'),'secret');
 mkdirSync(join(src,'dist'));writeFileSync(join(src,'dist','asset'),'generated');writeFileSync(join(src,'src','.env.local'),'nested-secret');
 const a=exp(r,src,dst),p=plan(r,a);assert.equal(existsSync(dst),false);
 assert.ok(p.files.every(f=>!Object.hasOwn(f,'content')));assert.ok(!JSON.stringify(p).includes('SENTINEL_PRIVATE_VALUE'));
 assert.deepEqual(p.excluded,['.env','dist','node_modules','src/.env.local']);
 apply(r,a,p.digest);assert.equal(readFileSync(join(dst,'src/main.tsx'),'utf8'),body);
 for(const f of p.files)assert.deepEqual(readFileSync(join(src,f.path)),readFileSync(join(dst,f.path)));
 for(const name of p.excluded)assert.equal(existsSync(join(dst,name)),false);
 response(r,['validate',dst,'--check-files'],0,'FILES_VALID');
}));
test('static export supports canonical profile without npm',linux,()=>withRoot(r=>{
 const src=create(r,'static-web'),dst=join(r,'copy'),a=exp(r,src,dst),p=plan(r,a);apply(r,a,p.digest);
 assert.deepEqual(readdirSync(dst),['index.html','project.json']);
}));
test('source drift invalidates reviewed export',linux,()=>withRoot(r=>{
 const src=create(r),dst=join(r,'copy'),a=exp(r,src,dst),p=plan(r,a);writeFileSync(join(src,'src/main.tsx'),'export {};');
 response(r,[...a,'--apply','--digest',p.digest],1,'PLAN_CHANGED');assert.equal(existsSync(dst),false);
}));
test('unknown source files and unsafe config fail closed',linux,()=>withRoot(r=>{
 const src=create(r),dst=join(r,'copy'),a=exp(r,src,dst);
 writeFileSync(join(src,'src/helper.ts'),'export {}');response(r,[...a,'--plan'],1,'EXPORT_UNKNOWN_PATH');
 rmSync(join(src,'src/helper.ts'));const f=join(src,'package.json');writeFileSync(f,readFileSync(f,'utf8')+'\n');
 response(r,[...a,'--plan'],1,'EXPORT_CONFIG_DRIFT');assert.equal(existsSync(dst),false);
}));
test('missing closure and wrong export layout fail',linux,()=>withRoot(r=>{
 const src=create(r),dst=join(r,'copy'),a=exp(r,src,dst);
 rmSync(join(src,'package-lock.json'));response(r,[...a,'--plan'],1,'ROLE_MISSING');
 const staticSrc=create(r,'static-web','static');const manifest=join(staticSrc,'project.json');const d=JSON.parse(readFileSync(manifest));d.roles.entry='other.html';writeFileSync(manifest,JSON.stringify(d));writeFileSync(join(staticSrc,'other.html'),'hello');
 response(r,[...exp(r,staticSrc,dst),'--plan'],1,'EXPORT_LAYOUT');
}));
test('export prohibits existing or nested destination',linux,()=>withRoot(r=>{
 const src=create(r),a=exp(r,src,join(src,'copy'));response(r,[...a,'--plan'],1,'EXPORT_SCOPE');mkdirSync(join(r,'copy'));writeFileSync(join(r,'copy','sentinel'),'keep');
 response(r,[...exp(r,src,join(r,'copy')),'--plan'],1,'TARGET_EXISTS');assert.equal(readFileSync(join(r,'copy','sentinel'),'utf8'),'keep');
}));
test('linked source or destination ancestor denied',linux,()=>withRoot(r=>{
 const src=create(r),dst=join(r,'copy'),a=exp(r,src,dst);const html=join(src,'index.html');rmSync(html);const privateFile=join(r,'private');writeFileSync(privateFile,'private');symlinkSync(privateFile,html);
 response(r,[...a,'--plan'],1,'ROLE_UNSAFE');rmSync(html);linkSync(privateFile,html);response(r,[...a,'--plan'],1,'ROLE_UNSAFE');
 rmSync(html);writeFileSync(html,'safe');mkdirSync(join(r,'real'));symlinkSync(join(r,'real'),join(r,'alias'));response(r,[...exp(r,src,join(r,'alias','copy')),'--plan'],1,'PATH_UNSAFE');
}));
test('export without reviewed digest is refused',()=>withRoot(r=>{
 const x=run(r,['export','site','--to','copy','--apply']);assert.equal(x.status,2);assert.deepEqual(readdirSync(r),[]);
}));
test('platform gate is explicit and non-Linux apply does not create anything',()=>withRoot(r=>{
 const a=['create','site','--profile','react-ts'],p=plan(r,a);
 if(process.platform==='linux'){assert.equal(p.applySupported,true);}
 else{assert.equal(p.applySupported,false);response(r,[...a,'--apply','--digest',p.digest],1,'PLATFORM_UNVERIFIED');}
 assert.deepEqual(readdirSync(r),[]);
}));
