import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, symlink, realpath, rm, lstat, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

// Lab only: fixed allowlisted profiles, trusted root, no arbitrary template input,
// no existing-project writes, no claim of race-safe filesystem sandbox.
const profiles = {
  static: { 'index.html': '<!doctype html><html lang="en"><meta charset="utf-8"><title>Lab</title><h1>Static fixture</h1></html>\n',
    'project.json': '{"profile":"static","roles":{"entry":"index.html"}}\n' },
  typed: { 'index.ts': 'const value: number = 42; console.log(value);\n',
    'package.json': '{"private":true,"type":"module","scripts":{"start":"node index.ts","build":"node --check index.ts"}}\n',
    'project.json': '{"profile":"typed","roles":{"entry":"index.ts","manifest":"package.json"}}\n' }
};
function plan(name, profile) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(name) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(name)) throw Error('invalid name');
  if (!Object.hasOwn(profiles, profile)) throw Error('unknown profile');
  return Object.entries(profiles[profile]).sort(([a],[b])=>a.localeCompare(b,'en')).map(([path,content])=>({path:name+'/'+path,content}));
}
async function generate(root,name,profile) {
  const writes=plan(name,profile);
  if ((await lstat(root)).isSymbolicLink()) throw Error('symlink root');
  const canonical=await realpath(root);
  const entries=await readdir(canonical);
  if(entries.some(x=>x.toLowerCase()===name.toLowerCase())) throw Error('name collision');
  // mkdir without recursive: refuses existing target including symlinks.
  await mkdir(join(canonical,name));
  for(const f of writes) await writeFile(join(canonical,f.path),f.content,{flag:'wx'});
  return writes;
}
const d=await mkdtemp(join(tmpdir(),'round3-generator-')); let passed=0;
const ok=(label)=>{passed++;console.log('PASS '+label)};
try {
  const ws=join(d,'workspace');await mkdir(ws);
  assert.deepEqual(plan('site','static'),plan('site','static'));assert.deepEqual(await readdir(ws),[]);ok('deterministic dry-run, no writes');
  await generate(ws,'site','static');assert.deepEqual((await readdir(join(ws,'site'))).sort(),['index.html','project.json']);ok('static profile only selected files');
  await generate(ws,'typed','typed');assert.equal(execFileSync(process.execPath,['index.ts'],{cwd:join(ws,'typed'),encoding:'utf8'}).trim(),'42');ok('typed native execution (not static type check)');
  const before=await readFile(join(ws,'site','index.html'),'utf8');await assert.rejects(generate(ws,'site','static'));assert.equal(await readFile(join(ws,'site','index.html'),'utf8'),before);ok('existing target preserved');
  for(const name of ['../escape','/absolute','CON','a\\b','site.','nul','UPPER']) assert.throws(()=>plan(name,'static'));assert.throws(()=>plan('bad','constructor'));ok('invalid names and unknown profile rejected');
  await mkdir(join(ws,'Collision'));await assert.rejects(generate(ws,'collision','static'));ok('case-insensitive collision rejected');
  const outside=join(d,'outside');await mkdir(outside);await symlink(outside,join(ws,'link'),'dir');await assert.rejects(generate(ws,'link','static'));assert.deepEqual(await readdir(outside),[]);ok('existing symlink target preserved');
  const standalone=join(d,'independent');await cp(join(ws,'typed'),standalone,{recursive:true});await rm(ws,{recursive:true});assert.equal(execFileSync(process.execPath,['index.ts'],{cwd:standalone,encoding:'utf8'}).trim(),'42');ok('copied typed fixture runs without workspace');
  console.log(JSON.stringify({checksPassed:passed,node:process.version,platform:process.platform,arch:process.arch}));
} finally {await rm(d,{recursive:true,force:true});}
