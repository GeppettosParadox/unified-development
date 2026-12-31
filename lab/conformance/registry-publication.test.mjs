// Integration fixture only: never accepts a workspace root or exposes a CLI.
// Uses the existing Linux writer and the M4.2 authoritative byte-map model.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync, fork} from 'node:child_process';
import {existsSync, lstatSync, mkdtempSync, readdirSync, realpathSync, rmSync,
  readFileSync, writeFileSync, symlinkSync, linkSync, mkdirSync, readSync, writeSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, basename} from 'node:path';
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

// The child receives only a parent-minted root and exact identity via IPC.
function bindFixture(root, rootStat) {
  if (process.platform !== 'linux') refuse('PLATFORM_UNVERIFIED');
  if (dirname(root) !== realpathSync(tmpdir()) || !/^ud-registry-lab-[A-Za-z0-9]{6}$/.test(basename(root))) refuse('FIXTURE_SCOPE');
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
    checkpoint('before-lock');
    writer.createDirectory(lock); writer.syncDirectory(root);
    checkpoint('lock-created');
    writer.writeExclusive(journal, JSON.stringify(approved) + '\n'); writer.syncDirectory(lock);
    if (!same(snapshot(true), before)) refuse('REGISTRY_PLAN_CHANGED');
    checkpoint('journal-durable');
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
    checkpoint('journal-removed');
    writer.removeLock(lock); writer.syncDirectory(root);
    return committed;
  };
  // Compare only against separately retained reviewed bytes, never trust the journal as
  // the authority. Classification reads evidence; it performs no repair.
  const classify = (before, approved, after) => {
    try {
      const observed = snapshot(true);
      if (read(journal) !== b64(Buffer.from(JSON.stringify(approved) + '\n'))) return 'AMBIGUOUS';
      const staged = readdirSync(lock).includes('registry.next.json');
      only(lock, staged ? ['operation.json', 'registry.next.json'] : ['operation.json']);
      if (staged && read(stage) !== after['registry.json']) return 'AMBIGUOUS';
      if (!staged && same(observed, after)) return 'NEW_AUTHORITY';
      if (!staged && same(observed, before)) return 'OLD_AUTHORITY';
      const unpublished = {...after, 'registry.json': before['registry.json']};
      if (same(observed, unpublished)) return 'OLD_AUTHORITY';
    } catch { return 'AMBIGUOUS'; }
    return 'AMBIGUOUS';
  };
  directory(root);
  return {root, contracts, index, lock, journal, stage, snapshot, plan, apply, classify, directory};
}

function fixture(run) {
  if (process.platform !== 'linux') refuse('PLATFORM_UNVERIFIED');
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'ud-registry-lab-'));
  const rootStat = lstatSync(root, {bigint: true});
  const f = bindFixture(root, rootStat);
  const cleanup = () => {
    f.directory(root);
    rmSync(root, {recursive: true});
    assert.equal(existsSync(root), false);
  };
  let result;
  try {
    writer.createDirectory(f.contracts);
    writeBytes(f.index, reference('empty')['registry.json']);
    writer.syncDirectory(root);
    result = run(f);
  } catch (error) {
    cleanup();
    throw error;
  }
  // Keep a parent-owned root alive for asynchronous process tests, too.
  if (result instanceof Promise) return result.finally(cleanup);
  cleanup();
  return result;
}

// No path/operation flags: only the test runner's explicit IPC child mode.
// The parent retains the root and controls checkpoints via a single-byte pipe.
const childMode = process.argv[2] === '--registry-test-child' && typeof process.send === 'function';
if (childMode) {
  process.once('message', message => {
    try {
      const f = bindFixture(message.root, {dev: BigInt(message.dev), ino: BigInt(message.ino)});
      f.apply(message.id, message.version, Buffer.from(message.schema, 'base64'), message.digest, phase => {
        if (phase === message.killAt) {
          writeSync(1, 'KILL:' + phase + '\n');
          process.kill(process.pid, 'SIGKILL');
        }
        if (message.pauseAt?.includes(phase)) {
          writeSync(1, phase + '\n');
          const gate = Buffer.alloc(1);
          if (readSync(0, gate, 0, 1) !== 1 || gate[0] !== 1) refuse('FIXTURE_GATE');
        }
      });
      writeSync(1, 'APPLIED\n');
      process.exit(0);
    } catch (error) {
      writeSync(1, 'REFUSED:' + (error.code || error.message) + '\n');
      process.exit(1);
    }
  });
} else {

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

// Child gates are deterministic (no sleep-based ordering). A bounded watchdog
// kills only the child spawned by this test if it stops progressing.
function childPublisher(f, approved, bytes, options = {}) {
  const stat = lstatSync(f.root, {bigint: true});
  const child = fork(fileURLToPath(import.meta.url), ['--registry-test-child'], {
    execArgv: [], stdio: ['pipe', 'pipe', 'pipe', 'ipc']
  });
  let stdout = '', stderr = '';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdin.on('error', () => {}); // failed gate on exited child is observed in result
  const deadline = Date.now() + 30000;
  const watchdog = setTimeout(() => child.kill('SIGKILL'), 30000);
  const done = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => {
      clearTimeout(watchdog);
      resolve({code, signal, stdout, stderr});
    });
  });
  child.send({root: f.root, dev: String(stat.dev), ino: String(stat.ino),
    id: approved.entry.contractId, version: approved.entry.version,
    digest: approved.digest, schema: b64(bytes), killAt: options.killAt, pauseAt: options.pauseAt});
  return {
    done,
    async at(phase) {
      while (!stdout.split('\n').includes(phase)) {
        if (child.exitCode !== null || child.signalCode !== null || Date.now() > deadline)
          throw new Error('Child did not reach ' + phase + ': ' + stdout + stderr);
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    },
    resume() { child.stdin.write(Buffer.from([1])); },
    async stop() { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); await done; }
  };
}
const expectedAfter = (before, plan, bytes) => reference('review', {
  files: before, id: plan.entry.contractId, version: plan.entry.version,
  schema: b64(bytes), digest: plan.digest
});
const pin = (files, entry) => reference('resolve', {files, id: entry.contractId, version: entry.version, sha256: entry.sha256});
const baseline = (trusted, files) => reference('baseline', {trusted, files});

for (const [phase, kind] of [
  ['lock-created', 'AMBIGUOUS'],
  ['journal-durable', 'OLD_AUTHORITY'],
  ['schema-written', 'OLD_AUTHORITY'],
  ['registry-staged', 'OLD_AUTHORITY'],
  ['registry-committed', 'NEW_AUTHORITY'],
  ['journal-removed', 'AMBIGUOUS']
]) {
  linuxTest('SIGKILL at ' + phase + ' classifies ' + kind + ' without rewriting evidence', () => fixture(async f => {
    const first = f.plan('customer', '1.0.0');
    const before = f.apply('customer', '1.0.0', schema, first.digest);
    const approved = f.plan('order', '1.0.0', order);
    const after = expectedAfter(before, approved, order);
    const child = childPublisher(f, approved, order, {killAt: phase});
    try {
      const exit = await child.done;
      assert.equal(exit.signal, 'SIGKILL', exit.stdout + exit.stderr);
      // Watchdog kill cannot stand in for the named checkpoint: exact directory
      // evidence and an explicit phase receipt must both match.
      assert.equal(exit.stdout, 'KILL:' + phase + '\n');
      const evidence = f.snapshot(true);
      assert.equal(f.classify(before, approved, after), kind);
      assert.deepEqual(f.snapshot(true), evidence);
      assert.equal(evidence[first.schemaPath], b64(schema));
      assert.equal(evidence['registry.json'], ['registry-committed', 'journal-removed'].includes(phase)
        ? after['registry.json'] : before['registry.json']);
      assert.equal(existsSync(f.journal), !['lock-created', 'journal-removed'].includes(phase));
      assert.equal(existsSync(f.stage), phase === 'registry-staged');
      assert.equal(Object.hasOwn(evidence, approved.schemaPath), !['lock-created', 'journal-durable'].includes(phase));
      assert.throws(() => f.plan('another', '1.0.0'), /REGISTRY_LOCKED/);
      if (kind === 'NEW_AUTHORITY') {
        assert.equal(baseline(before, evidence), 1);
        assert.equal(pin(evidence, first.entry), b64(schema));
        assert.equal(pin(evidence, approved.entry), b64(order));
      }
    } finally { await child.stop(); }
  }));
}

linuxTest('two reviewed processes race at exclusive lock; occupied reader and stale loser refuse', () => fixture(async f => {
  const before = f.snapshot();
  const winner = f.plan('customer', '1.0.0'), loser = f.plan('order', '1.0.0', order);
  const a = childPublisher(f, winner, schema, {pauseAt: ['before-lock', 'registry-staged']});
  const b = childPublisher(f, loser, order, {pauseAt: ['before-lock']});
  try {
    await Promise.all([a.at('before-lock'), b.at('before-lock')]);
    a.resume(); await a.at('registry-staged');
    assert.throws(() => f.plan('third', '1.0.0'), /REGISTRY_LOCKED/);
    b.resume();
    const lost = await b.done;
    assert.equal(lost.code, 1, lost.stdout + lost.stderr);
    assert.match(lost.stdout, /REFUSED:EEXIST/);
    assert.equal(existsSync(join(f.contracts, 'order')), false);
    a.resume();
    const won = await a.done;
    assert.equal(won.code, 0, won.stdout + won.stderr);
    const committed = f.snapshot();
    assert.deepEqual(committed, expectedAfter(before, winner, schema));
    assert.throws(() => f.apply('order', '1.0.0', order, loser.digest), /REGISTRY_PLAN_CHANGED/);
    assert.deepEqual(f.snapshot(), committed);
    assert.equal(pin(committed, winner.entry), b64(schema));
  } finally { await Promise.all([a.stop(), b.stop()]); }
}));

linuxTest('independent pinned bytes detect coherent rewrite and permit fresh manual salvage without touching original', () => fixture(async f => {
  const first = f.plan('customer', '1.0.0');
  const before = f.apply('customer', '1.0.0', schema, first.digest);
  const next = f.plan('order', '1.0.0', order);
  const after = expectedAfter(before, next, order);
  const child = childPublisher(f, next, order, {killAt: 'registry-staged'});
  try {
    const exit = await child.done;
    assert.equal(exit.signal, 'SIGKILL');
    assert.equal(exit.stdout, 'KILL:registry-staged\n');
    assert.equal(f.classify(before, next, after), 'OLD_AUTHORITY');
    const evidence = f.snapshot(true);
    const journalBytes = readFileSync(f.journal);
    const stageBytes = readFileSync(f.stage);
    // Tampering both old source and its self-reported index hash can be coherent,
    // but a consumer retains its independently captured exact pin and baseline.
    const altered = Buffer.concat([schema, Buffer.from('\n')]);
    const empty = reference('empty');
    const alternate = reference('plan', {files: empty, id: 'customer', version: '1.0.0', schema: b64(altered)});
    const forged = expectedAfter(empty, alternate, altered);
    assert.equal(reference('verify', {files: forged}), 1);
    assert.throws(() => pin(forged, first.entry), /REGISTRY_PIN_CHANGED/);
    assert.throws(() => baseline(before, forged), /REGISTRY_BASELINE_CHANGED/);
    // Only salvage already-reviewed old bytes into a separately minted fixture.
    // The interrupted root and its unpublished candidate are not consumed.
    const retained = Object.fromEntries(Object.keys(before).map(path => [path, evidence[path]]));
    assert.deepEqual(retained, before);
    assert.equal(baseline(before, retained), 0);
    fixture(fresh => {
      const trustedBytes = Buffer.from(pin(retained, first.entry), 'base64');
      const reviewed = fresh.plan(first.entry.contractId, first.entry.version, trustedBytes);
      const salvaged = fresh.apply(first.entry.contractId, first.entry.version, trustedBytes, reviewed.digest);
      assert.deepEqual(salvaged, before);
      assert.equal(pin(salvaged, first.entry), b64(schema));
    });
    assert.deepEqual(f.snapshot(true), evidence);
    assert.deepEqual(readFileSync(f.journal), journalBytes);
    assert.deepEqual(readFileSync(f.stage), stageBytes);
    // Deliberate evidence corruption cannot be treated as old or new authority.
    writeFileSync(f.stage, 'changed');
    assert.equal(f.classify(before, next, after), 'AMBIGUOUS');
    assert.deepEqual(f.snapshot(true), evidence);
    assert.equal(readFileSync(f.stage, 'utf8'), 'changed');
  } finally { await child.stop(); }
}));
}
