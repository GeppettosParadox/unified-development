const {test}=require('node:test');
const assert=require('node:assert/strict');
const {classifyBoundaryEvidence:check}=require('./windows-boundary-evidence.cjs');
const obj=(dir)=>({reparse:false,directory:dir,tag:'0x00000000',caseFlags:dir?0:null,caseError:dir?0:null,idError:0,idHighZero:true,filesystem:'NTFS',volumeError:0});
const observed=()=>({
  platform:'win32',mountError:0,driveType:3,nativeSameVolume:true,
  native:{root:obj(true),ordinary:obj(true),file:obj(false),junction:{...obj(true),reparse:true,tag:'0xA0000003'}},
  node:{root:{directory:true,file:false,symbolic:false},ordinary:{directory:true,file:false,symbolic:false},file:{directory:false,file:true,symbolic:false},junction:{symbolic:true},statfsType:'0',statfsHasName:false,caseAliasResolves:true,junctionFollowMatchesTarget:true,sameDevice:true},
  exactIdMatchesNative:{root:true,ordinary:true,file:true,junction:true}
});
test('positive narrow fixed NTFS fixture evidence never authorizes a writer',()=>{
  assert.deepEqual(check(observed()),{eligibleFixtureEvidence:true,failures:[],writerEnabled:false,status:'observations-only'});
});
for(const [label,alter,expected] of [
  ['Node-only observations',x=>delete x.native,'FILESYSTEM_UNVERIFIED:root'],
  ['unknown drive classification',x=>delete x.driveType,'NOT_VERIFIED_FIXED_DRIVE'],
  ['remote drive',x=>x.driveType=4,'NOT_VERIFIED_FIXED_DRIVE'],
  ['non-NTFS',x=>x.native.root.filesystem='ReFS','FILESYSTEM_UNVERIFIED:root'],
  ['volume API refusal',x=>x.native.file.volumeError=5,'FILESYSTEM_UNVERIFIED:file'],
  ['cross-volume',x=>x.nativeSameVolume=false,'VOLUME_IDENTITY_UNVERIFIED'],
  ['Node device mismatch',x=>x.node.sameDevice=false,'VOLUME_IDENTITY_UNVERIFIED'],
  ['reparse tag even when Node says ordinary',x=>{x.native.ordinary.reparse=true;x.native.ordinary.tag='0x80000000';},'REPARSE_UNVERIFIED:ordinary'],
  ['unknown tag',x=>delete x.native.root.tag,'REPARSE_UNVERIFIED:root'],
  ['case-sensitive directory',x=>x.native.ordinary.caseFlags=1,'CASE_MODE_UNVERIFIED:ordinary'],
  ['case query unavailable',x=>{x.native.ordinary.caseError=87;x.native.ordinary.caseFlags=null;},'CASE_MODE_UNVERIFIED:ordinary'],
  ['Node case behavior inconsistent',x=>x.node.caseAliasResolves=false,'CASE_CONTROL_MISMATCH'],
  ['native ID wider than Node demonstrated width',x=>x.native.root.idHighZero=false,'EXACT_ID_UNVERIFIED:root'],
  ['native and Node ID mismatch',x=>x.exactIdMatchesNative.file=false,'EXACT_ID_UNVERIFIED:file'],
  ['native ID query unavailable',x=>x.native.file.idError=5,'EXACT_ID_UNVERIFIED:file'],
  ['junction control missing',x=>delete x.native.junction,'JUNCTION_CONTROL_UNVERIFIED'],
  ['junction target comparison fails',x=>x.node.junctionFollowMatchesTarget=false,'JUNCTION_CONTROL_UNVERIFIED'],
  ['file reported as directory',x=>x.node.file.directory=true,'OBJECT_TYPE_UNVERIFIED:file'],
  ['platform mismatch',x=>x.platform='linux','PLATFORM_UNKNOWN']
]){
  test('negative evidence: '+label,()=>{const x=observed();alter(x);const result=check(x);assert.equal(result.eligibleFixtureEvidence,false);assert.equal(result.writerEnabled,false);assert.ok(result.failures.includes(expected),result.failures.join(','));});
}
test('empty evidence is rejected without throwing',()=>{const r=check(null);assert.equal(r.eligibleFixtureEvidence,false);assert.equal(r.writerEnabled,false);});
