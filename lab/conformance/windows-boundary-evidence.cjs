// Laboratory evidence classifier only. Never imported into the public writer.
// A passing control set is not permission to write or proof of a safe path.
const fs=require('node:fs');
function classifyBoundaryEvidence(value){
  const evidence=value&&typeof value==='object'?value:{};
  const native=evidence.native??{},node=evidence.node??{},ids=evidence.exactIdMatchesNative??{};
  const failures=[];
  const requireFact=(condition,code)=>{if(!condition)failures.push(code);};
  requireFact(evidence.platform==='win32','PLATFORM_UNKNOWN');
  requireFact(evidence.mountError===0&&evidence.driveType===3,'NOT_VERIFIED_FIXED_DRIVE');
  requireFact(evidence.nativeSameVolume===true&&node.sameDevice===true,'VOLUME_IDENTITY_UNVERIFIED');
  for(const key of ['root','ordinary','file']){
    const n=native[key]??{},s=node[key]??{};
    requireFact(n.volumeError===0&&n.filesystem==='NTFS','FILESYSTEM_UNVERIFIED:'+key);
    requireFact(n.reparse===false&&n.tag==='0x00000000'&&s.symbolic===false,'REPARSE_UNVERIFIED:'+key);
    requireFact(n.directory===(key!=='file')&&s.directory===(key!=='file')&&s.file===(key==='file'),'OBJECT_TYPE_UNVERIFIED:'+key);
    requireFact(n.idError===0&&n.idHighZero===true&&ids[key]===true,'EXACT_ID_UNVERIFIED:'+key);
    if(key!=='file')requireFact(n.caseError===0&&n.caseFlags===0,'CASE_MODE_UNVERIFIED:'+key);
  }
  requireFact(node.caseAliasResolves===true,'CASE_CONTROL_MISMATCH');
  // Junction is a known deliberately unsupported control, never an eligible
  // mutation directory. Confirm that native and Node observations agree.
  const j=native.junction??{},js=node.junction??{};
  requireFact(j.reparse===true&&j.tag==='0xA0000003'&&js.symbolic===true&&node.junctionFollowMatchesTarget===true,'JUNCTION_CONTROL_UNVERIFIED');
  requireFact(j.idError===0&&j.idHighZero===true&&ids.junction===true,'EXACT_ID_UNVERIFIED:junction');
  return {eligibleFixtureEvidence:failures.length===0,failures,writerEnabled:false,status:'observations-only'};
}
module.exports={classifyBoundaryEvidence};
if(require.main===module){
  const input=fs.readFileSync(0,'utf8');
  if(Buffer.byteLength(input)>65536)throw Error('Boundary report exceeds limit.');
  process.stdout.write(JSON.stringify(classifyBoundaryEvidence(JSON.parse(input))));
}
