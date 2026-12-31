import { canonical, Failure, fail, readDescriptorBytes, type Result } from './core.ts';
import { directory, inspect, makePlan, applyPlan, exportPlan, applyExport } from './workspace.ts';
import { dirname, resolve } from 'node:path';
import { admitSchema, validateData, SCHEMA_PROFILE, VALIDATOR_VERSION } from './schema-adapter.ts';
import { checkContractPins } from './contract-pins.ts';
import { checkPlanVersion, type PlanOperation } from './plan-versions.ts';
const HELP='ud local alpha 0.0.3\nUsage: ud init ID --plan | --apply [--plan-version N] --digest SHA256\n       ud create ID --profile static-web|react-ts [--workspace PATH] [--mode prototype|draft] --plan | --apply [--plan-version N] --digest SHA256\n       ud register ID --workspace PATH --plan | --apply [--plan-version N] --digest SHA256\n       ud export SOURCE --to DEST --plan | --apply [--plan-version N] --digest SHA256\n       ud inspect|validate|status PATH [--check-files] [--json]\n       ud contract-check PROJECT [--workspace PATH] [--json]\n       ud schema-admit SCHEMA [--json]\n       ud schema-validate SCHEMA --data FILE [--json]\nAll commands accept --json. Plan/inspection read-only; writes Linux only, trusted local directories. No install, network or production admission.\n';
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
  const [command,target,...flags]=args;
  const json=flags.includes('--json');
  const seen=new Set<string>();
  let profile:string|undefined,workspace:string|undefined,mode:string|undefined,digest:string|undefined,destination:string|undefined,planVersion:number|undefined;
  let dataPath:string|undefined;
  let planned=false,apply=false,checkFiles=false;
  const mutation=['init','create','register','export'].includes(command);
  try {
    if(!target||target.startsWith('--')||!['init','create','register','export','inspect','validate','status','contract-check','schema-admit','schema-validate'].includes(command))fail('USAGE',2,'Invalid command or missing target; use --help.');
    for(let i=0;i<flags.length;i++){
      const flag=flags[i];if(seen.has(flag))fail('USAGE',2,'Duplicate flag.');seen.add(flag);
      if(flag==='--json')continue;
      if(flag==='--plan'&&mutation){planned=true;continue;}
      if(flag==='--apply'&&mutation){apply=true;continue;}
      if(flag==='--check-files'&&['inspect','validate','status'].includes(command)){checkFiles=true;continue;}
      if(flags[i+1]&&!flags[i+1].startsWith('--')){
        if(flag==='--data'&&command==='schema-validate'){dataPath=flags[++i];continue;}
        if(flag==='--to'&&command==='export'){destination=flags[++i];continue;}
        if(flag==='--profile'&&command==='create'){profile=flags[++i];continue;}
        if(flag==='--workspace'&&['create','register','contract-check'].includes(command)){workspace=flags[++i];continue;}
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
    const options={command,name:target,profile,workspace,mode};
    let result:Result;
    if(command==='schema-validate'&&!dataPath)fail('USAGE',2,'Schema validation requires --data FILE.');
    if(command==='schema-admit'||command==='schema-validate')result=schemaCommand(target,dataPath);
    else if(command==='contract-check')result=checkContractPins(target,workspace);
    else if(!mutation)result=inspect(target,checkFiles);
    else if(command==='export')result=apply?applyExport(target,destination!,digest!):{code:'PLAN_ONLY',detail:'Review source hashes, exclusions and destination; no files written.',data:exportPlan(target,destination!)};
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
