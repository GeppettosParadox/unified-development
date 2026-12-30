// Read-only counterpart to windows-boundary-probe.ps1. No standalone writer.
// The parent owns and cleans a freshly created fixture. Only fixed child names
// are examined; private identities/paths are consumed by the parent, not logged.
const fs=require('node:fs');
const path=require('node:path');
if(process.platform!=='win32')throw Error('Native Windows required.');
const root=process.argv[2];
if(!root||!path.isAbsolute(root)||!/^ud-boundary-[0-9a-f]{32}$/.test(path.basename(root)))throw Error('Expected a native laboratory fixture.');
const identities={};
const inspect=name=>{
  const p=path.join(root,name);
  const l=fs.lstatSync(p,{bigint:true});
  identities[name||'root']={dev:l.dev.toString(),ino:l.ino.toString()};
  return {directory:l.isDirectory(),file:l.isFile(),symbolic:l.isSymbolicLink(),hasNativeTag:Object.hasOwn(l,'reparseTag')};
};
const rootStat=inspect(''),ordinary=inspect('ordinary'),file=inspect('ordinary/case-check.txt'),junction=inspect('junction');
const following=fs.statSync(path.join(root,'junction'),{bigint:true});
const alias=fs.existsSync(path.join(root,'ordinary','CASE-CHECK.TXT'));
const statfs=fs.statfsSync(root,{bigint:true});
process.stdout.write(JSON.stringify({node:process.version,root:rootStat,ordinary,file,junction,statfsType:statfs.type.toString(),
  statfsHasName:Object.hasOwn(statfs,'filesystemName'),caseAliasResolves:alias,
  junctionFollowMatchesTarget:following.ino.toString()===identities.ordinary.ino&&following.dev.toString()===identities.ordinary.dev,
  sameDevice:Object.values(identities).every(i=>i.dev===identities.root.dev),identities}));
