// Public plan lifecycle, independent of the result envelope, descriptor and journal versions.
// A version is scoped to its operation, not globally interchangeable.
import { fail, hash } from './core.ts';

export const PLAN_VERSIONS=Object.freeze({
  init:3,create:4,register:4,export:3
} as const);
export type PlanOperation=keyof typeof PLAN_VERSIONS;
export type Identity={path:string;dev:string;ino:string};
type VersionedPlan={
  operation:PlanOperation;version:number;parent:Identity;workspace?:Identity|null;source?:Identity;digest:string;
};
export function checkPlanVersion(operation:PlanOperation,version:number):void{
  const current=PLAN_VERSIONS[operation];
  if(!Number.isSafeInteger(version)||version<1)fail('PLAN_VERSION_UNSUPPORTED',2,'Plan version must be a positive safe integer.');
  if(version<current)fail('PLAN_REGENERATION_REQUIRED',1,`Plan version ${version} is retired for ${operation}; run --plan again, review version ${current} and its new digest.`);
  if(version!==current)fail('PLAN_VERSION_UNSUPPORTED',1,`Plan version ${version} is not supported for ${operation}; this CLI emits version ${current}. Use a compatible CLI or regenerate and review.`);
}
// Compatibility is rejection-only: recognize the immediately preceding numeric
// identity payload if unchanged. Never accept a numeric fingerprint or write from it.
// A changed/older digest cannot be identified without its declared version.
function retiredFingerprint(plan:VersionedPlan):string|null{
  const {digest,...payload}=plan;
  if(plan.operation!=='init'){
    if('governance' in payload)return null; // no governed predecessor format
    return hash({...payload,version:plan.version-1});
  }
  const numeric=(identity:Identity)=>({path:identity.path,dev:Number(identity.dev),ino:Number(identity.ino)});
  return hash({...payload,version:plan.version-1,parent:numeric(plan.parent),
    ...('workspace' in plan?{workspace:plan.workspace?numeric(plan.workspace):null}:{}),
    ...('source' in plan&&plan.source?{source:numeric(plan.source)}:{})});
}
export function checkReviewedPlan(plan:VersionedPlan,reviewed:string):void{
  checkPlanVersion(plan.operation,plan.version);
  if(reviewed===plan.digest)return;
  if(reviewed===retiredFingerprint(plan))fail('PLAN_REGENERATION_REQUIRED',1,`Reviewed digest belongs to a retired plan version for ${plan.operation}; run --plan again, review version ${plan.version} and its new digest.`);
  fail('PLAN_CHANGED',1,'Digest does not match the current plan (changed or obsolete); regenerate with --plan and review the new digest.');
}
