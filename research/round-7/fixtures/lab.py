#!/usr/bin/env python3
"""Synthetic comparison; counts actual bytes/read calls, no latency or token claims."""
import hashlib, json, subprocess, sys, tempfile
from pathlib import Path
from role_cli import Reader, resolve, PolicyError, ROLES

LAYOUTS = {
    'native-web': ['src/main.ts','src/contracts/user.json','tests/user.test.ts','vite.config.ts'],
    'legacy': ['app/start.js','shared/models/person.json','qa/spec.js','settings/build.js'],
    'nested': ['packages/site/src/index.ts','packages/shared/schema.json','packages/site/spec/main.spec.ts','tooling/site.toml'],
}

def write(path,data): path.parent.mkdir(parents=True,exist_ok=True); path.write_bytes(data)
def digest(data): return hashlib.sha256(data).hexdigest()

def fixture(root,paths):
    roles = {}
    for role, relative in zip(ROLES,paths):
        data = f'role:{role}\n'.encode()+b'x'*256
        write(root/relative,data); roles[role]={'path':relative,'sha256':digest(data)}
    for i in range(24): write(root/f'src/modules/mod{i:02}.txt',b'generic module\n'+b'x'*512)
    write(root/'dist/main.ts',b'role:entry\n'+b'x'*4096) # excluded generated content
    write(root/'roles.json',json.dumps({'format':1,'roles':roles},sort_keys=True).encode())
    return roles

def discover(root,role,reader,early):
    # Native search aware of excluded generated output and target marker.
    paths = sorted(p for p in root.rglob('*') if p.is_file() and p.name != 'roles.json' and 'dist' not in p.relative_to(root).parts)
    hits = []
    for p in paths:
        if reader.read(p).startswith(f'role:{role}\n'.encode()):
            hits.append(p.relative_to(root).as_posix())
            if early: break
    assert len(hits)==1, hits
    return hits[0]

def run(args):
    proc = subprocess.run([sys.executable,str(Path(__file__).with_name('role_cli.py')),*map(str,args)],capture_output=True,text=True,timeout=5)
    return proc.returncode,proc.stdout,proc.stderr

def main():
    rows=[]; checks={}
    with tempfile.TemporaryDirectory() as d:
        root=Path(d)
        for name,paths in LAYOUTS.items():
            project=root/name; records=fixture(project,paths)
            for role in ROLES:
                row={'layout':name,'role':role}
                for method in ('full_scan','early_scan','role_map'):
                    r=Reader(); found=resolve(project,role,r) if method=='role_map' else discover(project,role,r,method=='early_scan')
                    assert found==records[role]['path']; row[method]={'reads':r.reads,'bytes':r.bytes}
                rows.append(row)
        p=root/'native-web'; manifest=p/'roles.json'; original=manifest.read_bytes()
        def expect(name,args,exit,code=None):
            actual,out,err=run(args); assert actual==exit,(name,actual,out,err)
            if code: assert json.loads(out)['code']==code and not err,(name,out,err)
            checks[name]=True; return out,err
        expect('help',['--help'],0); expect('version',['--version'],0)
        base=['inspect',p,'--role','entry','--json']
        a,_=expect('json_success',base,0,'OK'); b,_=expect('deterministic',base,0,'OK'); assert a==b
        out,_=expect('human_success',base[:-1],0); assert out.startswith('OK:') and '\x1b' not in out
        expect('validate',['validate',p,'--role','entry','--json'],0,'OK')
        _,err=expect('unknown_command',['nonsense'],2); assert err
        expect('unsupported_profile',['create',p,'--profile','unknown','--plan'],2)
        expect('apply_not_implemented',['create',p,'--profile','static-web','--apply'],2)
        future=root/'new'; before={q.relative_to(p):q.read_bytes() for q in p.rglob('*') if q.is_file()}
        expect('plan_no_write',['create',future,'--profile','static-web','--plan','--json'],0,'PLAN_ONLY'); assert not future.exists(); assert before=={q.relative_to(p):q.read_bytes() for q in p.rglob('*') if q.is_file()}
        write(manifest,b'{'); expect('invalid_json',base,2,'INVALID_MANIFEST')
        expect('missing_manifest',['inspect',root/'absent','--role','entry','--json'],3,'IO_ERROR')
        m=json.loads(original); del m['roles']['entry']; write(manifest,json.dumps(m).encode()); expect('missing_role',base,1,'ROLE_MISSING')
        m=json.loads(original); m['roles']['entry']['path']='../legacy/app/start.js'; write(manifest,json.dumps(m).encode()); out,_=expect('outside_root',base,1,'PATH_OUTSIDE_ROOT'); assert json.loads(out)['reads']==1
        m=json.loads(original); m['roles']['entry']['path']='nonexistent.ts'; write(manifest,json.dumps(m).encode()); expect('missing_target',base,1,'ROLE_TARGET_MISSING')
        write(manifest,original); target=p/LAYOUTS['native-web'][0]; old=target.read_bytes(); write(target,b'changed'); expect('stale_digest',base,1,'ROLE_STALE'); write(target,old)
        # Equivalent paths for distinct roles are a semantic policy decision, not silently rejected here.
        assert before=={q.relative_to(p):q.read_bytes() for q in p.rglob('*') if q.is_file()}; checks['original_restored']=True
    totals={m:{k:sum(r[m][k] for r in rows) for k in ('reads','bytes')} for m in ('full_scan','early_scan','role_map')}
    print(json.dumps({'format':1,'tasks':len(rows),'checks':checks,'totals':totals,'rows':rows},indent=2,sort_keys=True))
if __name__=='__main__': main()
