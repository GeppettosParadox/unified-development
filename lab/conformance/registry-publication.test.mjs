// Integration fixture only: never accepts a workspace root or exposes a CLI.
// Uses the existing Linux writer and the M4.2 authoritative byte-map model.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, lstatSync, mkdtempSync, readdirSync, realpathSync, rmSync,
  readFileSync, writeFileSync, symlinkSync, linkSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {nativeWriter as writer} from '../../projects/development-ecosystem/cli/src/writer-fs.ts';
import {readDescriptorBytes} from '../../projects/development-ecosystem/cli/src/core.ts';

const bridge = fileURLToPath(new URL('./registry_snapshot_reference.py', import.meta.url));
const schema = readFileSync(new URL('../fixtures/customer.schema.json', import.meta.url));
const order = readFileSync(new URL('../fixtures/customer-order.schema.json', import.meta.url));
const b64 = bytes => bytes.toString('base64');
const refuse = code => { throw new Error(code); };
const reference = (op, args = {}) => {
  const request = JSON.stringify({op, ...args});
  if (Buffer.byteLength(request) > 1024 * 1024) refuse('FIXTURE_LIMIT');
  const child = spawnSync(process.env.UD_SCHEMA_PYTHON || 'python3', ['-B', bridge], {
    input: request, encoding: 'utf8', timeout: 15000, maxBuffer: 1024 * 1024
  });
  if (child.error || child.status !== 0) refuse('FIXTURE_REFERENCE_FAILED');
  const result = JSON.parse(child.stdout);
  if (!result.ok) refuse(result.code);
  return result.data;
};
const writeBytes = (path, encoded) => {
  const bytes = Buffer.from(encoded, 'base64');
  const text = bytes.toString('utf8');
  if (!Buffer.from(text).equals(bytes)) refuse('FIXTURE_ENCODING');
  writer.writeExclusive(path, text);
};
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const linuxTest = (name, fn) => test(name, {skip: process.platform !== 'linux'}, fn);
const only = (path, entries) => {
  if (JSON.stringify(readdirSync(path).sort()) !== JSON.stringify([...entries].sort())) refuse('FIXTURE_LAYOUT');
};

function fixture(run) {
  if (process.platform !== 'linux') refuse('PLATFORM_UNVERIFIED');
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'ud-registry-lab-'));
  const rootStat = lstatSync(root, {bigint: true});
  const contracts = join(root, 'contracts'), index = join(root, 'registry.json');
  const lock = join(root, '.ud-lock'), journal = join(lock, 'operation.json'), stage = join(lock, 'registry.next.json');
  const directory = path => {
    const stat = lstatSync(path, {bigint: true});
    if (!stat.isDirectory() || stat.isSymbolicLink() || stat.dev !== rootStat.dev ||
        realpathSync(path) !== path || stat.ino === 0n ||
        (path === root && stat.ino !== rootStat.ino)) refuse('FIXTURE_UNSAFE_DIRECTORY');
  };
  const read = path => {
    const stat = lstatSync(path, {bigint: true});
    if (stat.dev !== rootStat.dev) refuse('FIXTURE_UNSAFE_FILE');
    return b64(readDescriptorBytes(path));
  };
  const snapshot = (held = false) => {
    directory(root);
    const names = readdirSync(root);
    if (names.includes('.ud-lock') && !held) refuse('REGISTRY_LOCKED');
    only(root, held ? ['registry.json', 'contracts', '.ud-lock'] : ['registry.json', 'contracts']);
    if (held) directory(lock);
    directory(contracts);
    const files = {'registry.json': read(index)};
    for (const id of readdirSync(contracts)) {
      if (!/^[a-z][a-z0-9-]{0,47}$/.test(id)) refuse('FIXTURE_LAYOUT');
      const parent = join(contracts, id); directory(parent);
      const versions = readdirSync(parent);
      if (!versions.length) refuse('FIXTURE_LAYOUT');
      for (const version of versions) {
        if (!/^(0|[1-9][0-9]{0,5})(\.(0|[1-9][0-9]{0,5})){2}$/.test(version)) refuse('FIXTURE_LAYOUT');
        const dir = join(parent, version); directory(dir); only(dir, ['schema.json']);
        if (Object.keys(files).length >= 17) refuse('FIXTURE_LIMIT');
        files[`contracts/${id}/${version}/schema.json`] = read(join(dir, 'schema.json'));
      }
    }
    return files;
  };
  const args = (files, id, version, bytes) => ({files, id, version, schema: b64(bytes)});
  const plan = (id, version, bytes = schema) => reference('plan', args(snapshot(), id, version, bytes));
  const apply = (id, version, bytes, digest, checkpoint = () => {}) => {
    const before = snapshot();
    const request = args(before, id, version, bytes);
    const after = reference('review', {...request, digest}); // no mutation on refusal
    if (Object.keys(after).length > 17 ||
        Buffer.byteLength(JSON.stringify({op: 'verify', files: after})) > 1024 * 1024) refuse('FIXTURE_LIMIT');
    const approved = reference('plan', request);
    const parent = join(contracts, id), target = join(parent, version);
    writer.preflightDirectory(root);
    writer.preflightDirectory(contracts);
    if (existsSync(parent)) { directory(parent); writer.preflightDirectory(parent); }
    writer.createDirectory(lock); writer.syncDirectory(root);
    writer.writeExclusive(journal, JSON.stringify(approved) + '\n'); writer.syncDirectory(lock);
    if (!same(snapshot(true), before)) refuse('REGISTRY_PLAN_CHANGED');
    if (!existsSync(parent)) { writer.createDirectory(parent); writer.syncDirectory(contracts); }
    writer.createDirectory(target); writer.syncDirectory(parent);
    writeBytes(join(target, 'schema.json'), after[approved.schemaPath]); writer.syncDirectory(target);
    checkpoint('schema-written');
    writeBytes(stage, after['registry.json']); writer.syncDirectory(lock);
    checkpoint('registry-staged');
    only(lock, ['operation.json', 'registry.next.json']);
    if (!same(snapshot(true), {...after, 'registry.json': before['registry.json']}) ||
        read(stage) !== after['registry.json'] ||
        read(journal) !== b64(Buffer.from(JSON.stringify(approved) + '\n'))) refuse('REGISTRY_PLAN_CHANGED');
    writer.replaceManifest(stage, index);
    writer.syncDirectory(root); writer.syncDirectory(lock);
    checkpoint('registry-committed');
    only(lock, ['operation.json']);
    const committed = snapshot(true);
    if (!same(committed, after)) refuse('REGISTRY_PLAN_CHANGED');
    reference('verify', {files: committed});
    if (read(journal) !== b64(Buffer.from(JSON.stringify(approved) + '\n'))) refuse('REGISTRY_PLAN_CHANGED');
    writer.removeJournal(journal); writer.syncDirectory(lock);
    writer.removeLock(lock); writer.syncDirectory(root);
    return committed;
  };
  try {
    writer.createDirectory(contracts);
    writeBytes(index, reference('empty')['registry.json']);
    writer.syncDirectory(root);
    run({root, contracts, index, lock, journal, stage, snapshot, plan, apply});
  } finally {
    // Only erase the self-minted test root, never an externally selected path.
    directory(root);
    rmSync(root, {recursive: true});
  }
}

linuxTest('reviewed filesystem publications preserve every pinned byte and fixed vector', () => fixture(f => {
  const before = f.snapshot();
  const p = f.plan('customer', '1.0.0');
  assert.equal(p.digest, '763ee5e4bbcf2179ab9d5a5893e6936f5adf90cb4154fe4069782ebc20034300');
  assert.deepEqual(f.snapshot(), before);
  const published = f.apply('customer', '1.0.0', schema, p.digest);
  assert.equal(published[p.schemaPath], b64(schema));
  const alternate = Buffer.concat([schema, Buffer.from('\n')]);
  const next = f.plan('customer', '1.0.1', alternate);
  f.apply('customer', '1.0.1', alternate, next.digest);
  const other = f.plan('order', '1.0.0', order);
  f.apply('order', '1.0.0', order, other.digest);
  assert.equal(f.snapshot()[next.schemaPath], b64(alternate));
  assert.equal(f.snapshot()[other.schemaPath], b64(order));
  assert.equal(f.snapshot()[p.schemaPath], published[p.schemaPath]);
  assert.equal(reference('verify', {files: f.snapshot()}), 3);
  assert.equal(existsSync(f.lock), false);
}));

linuxTest('missing, stale, invalid and duplicate review fail before lock or target', () => fixture(f => {
  const a = f.plan('customer', '1.0.0'), b = f.plan('order', '1.0.0');
  const before = f.snapshot();
  assert.throws(() => f.apply('customer', '1.0.0', schema, null), /REGISTRY_REVIEW_REQUIRED/);
  assert.throws(() => f.plan('../escape', '1.0.0'), /REGISTRY_ID/);
  assert.throws(() => f.plan('customer', '1.0.0', Buffer.from('{}')), /REGISTRY_SCHEMA/);
  assert.deepEqual(f.snapshot(), before);
  f.apply('customer', '1.0.0', schema, a.digest);
  const after = f.snapshot();
  assert.throws(() => f.apply('order', '1.0.0', schema, b.digest), /REGISTRY_PLAN_CHANGED/);
  assert.throws(() => f.apply('customer', '1.0.0', schema, a.digest), /REGISTRY_ALREADY_PUBLISHED/);
  assert.deepEqual(f.snapshot(), after);
  assert.equal(existsSync(f.lock), false);
}));

linuxTest('unindexed files, linked directories and hardlinked index refuse', () => fixture(f => {
  const rogue = join(f.contracts, 'rogue'); mkdirSync(rogue);
  mkdirSync(join(rogue, '1.0.0')); writeFileSync(join(rogue, '1.0.0', 'schema.json'), schema);
  assert.throws(() => f.plan('customer', '1.0.0'), /REGISTRY_UNINDEXED/);
  rmSync(rogue, {recursive: true});
  symlinkSync(f.root, rogue, 'dir');
  assert.throws(() => f.plan('customer', '1.0.0'), /FIXTURE_UNSAFE_DIRECTORY/);
  rmSync(rogue);
  const alias = join(f.root, 'alias'); linkSync(f.index, alias);
  assert.throws(() => f.plan('customer', '1.0.0'), /FIXTURE_LAYOUT/);
  // Calls the existing bounded reader directly; root layout rejects extra aliases first.
  assert.throws(() => readDescriptorBytes(f.index), /regular file/);
  rmSync(alias);
  assert.equal(existsSync(f.lock), false);
}));

for (const phase of ['schema-written', 'registry-staged', 'registry-committed']) {
  linuxTest(`interruption at ${phase} retains evidence and blocks a fresh review`, () => fixture(f => {
    const before = f.snapshot(), p = f.plan('customer', '1.0.0');
    assert.throws(() => f.apply('customer', '1.0.0', schema, p.digest, at => {
      if (at === phase) refuse('INJECTED_STOP');
    }), /INJECTED_STOP/);
    assert.equal(JSON.parse(readFileSync(f.journal, 'utf8')).digest, p.digest);
    assert.equal(b64(readFileSync(join(f.root, p.schemaPath))), b64(schema));
    assert.equal(existsSync(f.stage), phase === 'registry-staged');
    const expected = reference('review', {files: before, id: 'customer', version: '1.0.0', schema: b64(schema), digest: p.digest});
    assert.equal(b64(readFileSync(f.index)), phase === 'registry-committed' ? expected['registry.json'] : before['registry.json']);
    assert.throws(() => f.plan('order', '1.0.0'), /REGISTRY_LOCKED/);
  }));
}

linuxTest('changed staging bytes refuse before replacing authoritative index', () => fixture(f => {
  const prior = f.snapshot(), p = f.plan('customer', '1.0.0');
  assert.throws(() => f.apply('customer', '1.0.0', schema, p.digest, at => {
    if (at === 'registry-staged') writeFileSync(f.stage, 'tampered');
  }), /REGISTRY_PLAN_CHANGED/);
  assert.equal(b64(readFileSync(f.index)), prior['registry.json']);
  assert.equal(readFileSync(f.stage, 'utf8'), 'tampered');
  assert.equal(existsSync(f.journal), true);
}));
