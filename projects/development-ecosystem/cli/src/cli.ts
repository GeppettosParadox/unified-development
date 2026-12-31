import { canonical, Failure, fail, readDescriptorBytes, type Result } from './core.ts';
import { directory, inspect, makePlan, applyPlan, exportPlan, applyExport } from './workspace.ts';
import { dirname, resolve } from 'node:path';
import { admitSchema, validateData, SCHEMA_PROFILE, VALIDATOR_VERSION } from './schema-adapter.ts';
import { checkContractPins, admittedProject, readProjectContracts, trustedRegistry, selectTrustedPins, contractPath } from './contract-pins.ts';
import { checkPlanVersion, PLAN_VERSIONS, type PlanOperation } from './plan-versions.ts';
const HELP='ud local alpha 0.0.3\nUsage: ud init ID --plan | --apply [--plan-version N] --digest SHA256\n       ud create ID --profile static-web|react-ts [--workspace PATH] [--mode prototype|draft] --plan | --apply [--plan-version N] --digest SHA256\n       ud register ID --workspace PATH --plan | --apply [--plan-version N] --digest SHA256\n       ud export SOURCE --to DEST --plan | --apply [--plan-version N] --digest SHA256\n       ud inspect|validate|status PATH [--check-files] [--json]\n       ud contract-check PROJECT [--workspace PATH] [--json]\n       ud registry-check WORKSPACE --registry-digest SHA256 [--json]\n       ud contract-validate PROJECT --contract ID --data FILE --project-digest SHA256 [--workspace PATH --registry-digest SHA256] [--json]\n       ud capabilities --json\n       ud schema-admit SCHEMA [--json]\n       ud schema-validate SCHEMA --data FILE [--json]\nGoverned create: --workspace PATH --pins FILE --registry-digest SHA256; register: --registry-digest SHA256; export: --project-digest SHA256. Contract-check accepts the same trusted baseline flags. All commands accept --json. Plan/inspection read-only; writes Linux only, trusted local directories. No install, network or production admission.\n';
function fileBytes(path:string):Buffer {
  const absolute=resolve(path);
  directory(dirname(absolute));
  return readDescriptorBytes(absolute);
}
function schemaCommand(schemaPath:string,dataPath?:string):Result {
  const bytes=fileBytes(schemaPath);
  if(dataPath!==undefined)validateData(bytes,fileBytes(dataPath));
  else admitSchema(bytes);
  return {code:dataPath===undefined?'SCHEMA_ADMITTED':'DATA_VALID',detail:'Bounded development profile verified; no writes or production admission.',
    data:{profile:SCHEMA_PROFILE,validator:'ajv@'+VALIDATOR_VERSION,instance:dataPath===undefined?'not-checked':'valid'}};
}
function run(args:string[]):void {
  if(args.length===1&&args[0]==='--help'){process.stdout.write(HELP);return;}
  if(args.length===1&&args[0]==='--version'){console.log('0.0.3-alpha');return;}
  if(args[0]==='capabilities'&&(args.length===1||(args.length===2&&args[1]==='--json'))){
    console.log(JSON.stringify({format:1,exit:0,code:'CAPABILITIES',detail:'Local alpha interface; no production admission.',data:{
      interfaceVersion:1,cliVersion:'0.0.3-alpha',planVersions:PLAN_VERSIONS,profile:SCHEMA_PROFILE,validator:'ajv@'+VALIDATOR_VERSION,
      platform:process.platform,publicWrites:process.platform==='linux',governedWrites:process.platform==='linux',
      operations:['init','create','register','export','inspect','validate','status','contract-check','schema-admit','schema-validate','registry-check','contract-validate'],
      trust:{registry:'explicit-index-sha256',standalone:'explicit-project-descriptor-sha256'},approval:'reviewed-plan-digest',production:false}}));return;
  }
  const [command,target,...flags]=args;
  const json=flags.includes('--json');
  const seen=new Set<string>();
  let profile:string|undefined,workspace:string|undefined,mode:string|undefined,digest:string|undefined,destination:string|undefined,planVersion:number|undefined;
  let dataPath:string|undefined,pinsFile:string|undefined,registryDigest:string|undefined,projectDigest:string|undefined,contractId:string|undefined;
  let planned=false,apply=false,checkFiles=false;
  const mutation=['init','create','register','export'].includes(command);
  try {
    if(!target||target.startsWith('--')||!['init','create','register','export','inspect','validate','status','contract-check','schema-admit','schema-validate','registry-check','contract-validate'].includes(command))fail('USAGE',2,'Invalid command or missing target; use --help.');
    for(let i=0;i<flags.length;i++){
      const flag=flags[i];if(seen.has(flag))fail('USAGE',2,'Duplicate flag.');seen.add(flag);
      if(flag==='--json')continue;
      if(flag==='--plan'&&mutation){planned=true;continue;}
      if(flag==='--apply'&&mutation){apply=true;continue;}
      if(flag==='--check-files'&&['inspect','validate','status'].includes(command)){checkFiles=true;continue;}
      if(flags[i+1]&&!flags[i+1].startsWith('--')){
        if(flag==='--pins'&&command==='create'){pinsFile=flags[++i];continue;}
        if(flag==='--registry-digest'&&['create','register','registry-check','contract-check','contract-validate'].includes(command)){registryDigest=flags[++i];continue;}
        if(flag==='--project-digest'&&['contract-check','contract-validate','export'].includes(command)){projectDigest=flags[++i];continue;}
        if(flag==='--contract'&&command==='contract-validate'){contractId=flags[++i];continue;}
        if(flag==='--data'&&['schema-validate','contract-validate'].includes(command)){dataPath=flags[++i];continue;}
        if(flag==='--to'&&command==='export'){destination=flags[++i];continue;}
        if(flag==='--profile'&&command==='create'){profile=flags[++i];continue;}
        if(flag==='--workspace'&&['create','register','contract-check','contract-validate'].includes(command)){workspace=flags[++i];continue;}
        if(flag==='--mode'&&command==='create'){mode=flags[++i];continue;}
        if(flag==='--plan-version'&&mutation){const v=flags[++i];if(!/^[1-9][0-9]*$/.test(v)||!Number.isSafeInteger(Number(v)))fail('USAGE',2,'Plan version must be a positive safe integer.');planVersion=Number(v);continue;}
        if(flag==='--digest'&&mutation){digest=flags[++i];continue;}
      }
      fail('USAGE',2,'Unknown or unsupported flag.');
    }
    if(mutation&&(planned===apply||(!apply&&(digest||planVersion!==undefined))|| (apply&&!/^[0-9a-f]{64}$/.test(digest||''))))fail('USAGE',2,'Choose --plan or --apply with the exact reviewed --digest.');
    if(command==='register'&&!workspace)fail('USAGE',2,'Register requires --workspace PATH.');
    if(command==='export'&&!destination)fail('USAGE',2,'Export requires --to DEST.');
    if(apply&&planVersion!==undefined)checkPlanVersion(command as PlanOperation,planVersion);
    for(const anchor of [registryDigest,projectDigest])if(anchor!==undefined&&!/^[0-9a-f]{64}$/.test(anchor))fail('USAGE',2,'Expected exact lowercase SHA-256.');
    if(command==='registry-check'&&!registryDigest)fail('USAGE',2,'Registry verification requires --registry-digest.');
    if(['contract-check','contract-validate'].includes(command)&&registryDigest&&!workspace)fail('USAGE',2,'Registry verification requires --workspace.');
    if(command==='contract-validate'&&(!contractId||!dataPath||!projectDigest||(workspace&&!registryDigest)))fail('USAGE',2,'Contract validation requires contract, data and a trusted project descriptor digest; managed checks also require the trusted registry digest.');
    const options={command,name:target,profile,workspace,mode,pinsFile,registryDigest};
    let result:Result;
    if(command==='schema-validate'&&!dataPath)fail('USAGE',2,'Schema validation requires --data FILE.');
    if(command==='schema-admit'||command==='schema-validate')result=schemaCommand(target,dataPath);
    else if(command==='registry-check'){
      const baseline=trustedRegistry(target,registryDigest!);
      result={code:'REGISTRY_VALID',detail:'Reviewed registry index, closure, hashes and schema admission verified.',data:{indexSha256:baseline.digest,pins:baseline.pins}};
    }else if(command==='contract-check'||command==='contract-validate'){
      if(!registryDigest&&!projectDigest)result=checkContractPins(target,workspace);
      else{
        const state=admittedProject(target,projectDigest);
        if(!state.pins.length)fail('PIN_INVALID',1,'Trusted contract verification requires nonempty pins.');
        if(workspace){
          const member=readProjectContracts(target,workspace,projectDigest);
          if(member.descriptorDigest!==state.descriptorDigest)fail('PIN_STATE_CHANGED',1,'Project descriptor changed during verification.');
        }
        if(registryDigest){
          const expected=selectTrustedPins(workspace!,registryDigest,state.pins);
          for(const [path,bytes] of state.files)if(!bytes.equals(expected.get(path)!))fail('REGISTRY_INTEGRITY',1,'Project differs from reviewed registry.');
        }
        if(command==='contract-validate'){
          const pin=state.pins.find(p=>p.contractId===contractId);
          if(!pin)fail('PIN_INVALID',1,'Contract not pinned by project.');
          validateData(state.files.get(contractPath(pin))!,fileBytes(dataPath!));
        }
        result={code:command==='contract-validate'?'CONTRACT_DATA_VALID':'CONTRACT_BASELINE_VALID',detail:'Explicit trust anchor, exact pinned bytes and bounded admission verified; no production certification.',
          data:{projectId:state.descriptor.projectId,projectSha256:state.descriptorDigest,registrySha256:registryDigest??null,pins:state.pins,trust:projectDigest?'project-descriptor-anchored':'registry-only',contract:contractId??null,instance:command==='contract-validate'?'valid':'not-checked'}};
      }
    }
    else if(!mutation)result=inspect(target,checkFiles);
    else if(command==='export')result=apply?applyExport(target,destination!,digest!,undefined,projectDigest):{code:'PLAN_ONLY',detail:'Review source hashes, exclusions and destination; no files written.',data:exportPlan(target,destination!,projectDigest)};
    else if(apply)result=applyPlan(options,digest!);
    else result={code:'PLAN_ONLY',detail:'Review target, files, membership update and digest. No files written.',data:makePlan(options)};
    if(json)console.log(JSON.stringify({format:1,exit:0,...result}));
    else{console.log(result.code+': '+result.detail);if(result.data)console.log(canonical(result.data));}
  }catch(e){
    const f=e instanceof Failure?e:new Failure('IO_ERROR',3,'Local filesystem operation failed; inspect the selected path.');
    process.exitCode=f.exit;
    if(json&&f.code!=='USAGE')console.log(JSON.stringify({format:1,exit:f.exit,code:f.code,detail:f.message}));
    else console.error(f.code+': '+f.message);
  }
}
run(process.argv.slice(2));
