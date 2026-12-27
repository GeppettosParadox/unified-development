#!/usr/bin/env python3
"""Read-only experimental role discovery CLI; not Project A implementation."""
import argparse, hashlib, json, sys
from pathlib import Path

ROLES = ('entry', 'contract', 'test', 'config')
class PolicyError(Exception): pass

class Reader:
    def __init__(self): self.reads = self.bytes = 0
    def read(self, path):
        data = path.read_bytes(); self.reads += 1; self.bytes += len(data); return data


def resolve(root, role, reader):
    manifest = json.loads(reader.read(root / 'roles.json'))
    if not isinstance(manifest, dict) or manifest.get('format') != 1 or not isinstance(manifest.get('roles'), dict):
        raise ValueError('invalid manifest format')
    record = manifest['roles'].get(role)
    if record is None: raise PolicyError('ROLE_MISSING')
    if not isinstance(record, dict) or not isinstance(record.get('path'), str) or not isinstance(record.get('sha256'), str):
        raise ValueError('invalid role record')
    raw = Path(record['path']); target = (root / raw).resolve()
    if raw.is_absolute() or not target.is_relative_to(root.resolve()) or '..' in raw.parts:
        raise PolicyError('PATH_OUTSIDE_ROOT')
    if not target.is_file(): raise PolicyError('ROLE_TARGET_MISSING')
    data = reader.read(target)
    if hashlib.sha256(data).hexdigest() != record['sha256']: raise PolicyError('ROLE_STALE')
    return raw.as_posix()


def main():
    parser = argparse.ArgumentParser(description='Round 7 read-only CLI experiment')
    parser.add_argument('--version', action='version', version='round7-fixture 0.1')
    sub = parser.add_subparsers(dest='command', required=True)
    for name in ('inspect', 'validate'):
        p = sub.add_parser(name); p.add_argument('path', type=Path); p.add_argument('--role', choices=ROLES, required=True); p.add_argument('--json', action='store_true')
    p = sub.add_parser('create'); p.add_argument('path', type=Path); p.add_argument('--profile', choices=['static-web','ts-node'], required=True); p.add_argument('--plan', action='store_true', required=True); p.add_argument('--json', action='store_true')
    args = parser.parse_args(); reader = Reader(); code = 0
    try:
        if args.command == 'create':
            result = {'code':'PLAN_ONLY','path':str(args.path),'profile':args.profile,'writes':0}
        else:
            result = {'code':'OK','role':args.role,'path':resolve(args.path,args.role,reader)}
    except PolicyError as e: code = 1; result = {'code':str(e),'role':args.role}
    except (ValueError, TypeError, KeyError): code = 2; result = {'code':'INVALID_MANIFEST'}
    except OSError: code = 3; result = {'code':'IO_ERROR'}
    result.update({'format':1,'exit':code,'reads':reader.reads,'bytes':reader.bytes})
    if args.json: print(json.dumps(result,sort_keys=True))
    else: print(result['code'] + (': '+result.get('path',result.get('role','')) if 'path' in result or 'role' in result else ''))
    return code

if __name__ == '__main__': sys.exit(main())
