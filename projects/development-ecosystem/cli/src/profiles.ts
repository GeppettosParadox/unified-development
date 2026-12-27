import { readFileSync } from 'node:fs';
import { canonical } from './core.ts';

export type FileEntry={path:string;content:string};
import { PROFILES, type ProfileId } from './catalog.ts';
export function profileFiles(profile:ProfileId,name:string,mode:string):{files:FileEntry[];directories:string[]} {
  const spec=PROFILES[profile], files:FileEntry[]=[],directories:string[]=[];
  if(profile==='static-web'){
    files.push({path:'index.html',content:'<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>New project</title><main><h1>New project</h1></main></html>\n'});
  }else{
    directories.push('src');
    // Reviewed npm v3 lock template; project name is its only substitution.
    const lock=JSON.parse(readFileSync(new URL('./react-lock.json',import.meta.url),'utf8'));
    const pkg={name,version:'0.0.0',private:true,type:'module',
      scripts:{dev:'vite',check:'tsc --noEmit',build:'tsc --noEmit && vite build',preview:'vite preview'},
      dependencies:lock.packages[''].dependencies,devDependencies:lock.packages[''].devDependencies};
    lock.name=name;lock.packages[''].name=name;
    files.push(
      {path:'index.html',content:'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New project</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n'},
      {path:'src/main.tsx',content:"import { createRoot } from 'react-dom/client';\n\nfunction App() {\n  const title: string = 'New project';\n  return <main><h1>{title}</h1></main>;\n}\n\nconst root = document.getElementById('root');\nif (!root) throw new Error('Root element missing');\ncreateRoot(root).render(<App />);\n"},
      {path:'package.json',content:canonical(pkg)},
      {path:'package-lock.json',content:canonical(lock)},
      {path:'tsconfig.json',content:canonical({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',jsx:'react-jsx',strict:true,noEmit:true,lib:['ES2022','DOM','DOM.Iterable'],types:['vite/client']},include:['src']})},
      {path:'.gitignore',content:'node_modules/\ndist/\n.env\n.env.*\n'}
    );
  }
  files.push({path:'project.json',content:canonical({manifestVersion:1,projectId:name,profileId:profile,profileRevision:spec.revision,roles:spec.roles,capabilities:spec.capabilities,mode,contractPins:[]})});
  return {files,directories};
}
