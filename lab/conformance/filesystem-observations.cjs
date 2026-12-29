// Disposable filesystem observations; this is not a Windows writer or certification.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ud-fs-probe-'));
const p = name => path.join(root, name);
const results = [];
function observe(name, run) {
  try { results.push({ name, ...run() }); }
  catch (e) { results.push({ name, error: e.code || e.name }); }
}
function attempt(fn) {
  try { fn(); return 'allowed'; } catch (e) { return e.code || e.name; }
}
try {
  observe('exclusive-file-create', () => {
    fs.writeFileSync(p('exclusive'), 'original', { flag: 'wx' });
    return { second: attempt(() => fs.writeFileSync(p('exclusive'), 'replacement', { flag: 'wx' })), preserved: fs.readFileSync(p('exclusive'), 'utf8') === 'original' };
  });
  observe('case-alias-directory', () => {
    fs.mkdirSync(p('Example'));
    return { alias: attempt(() => fs.mkdirSync(p('example'))), originalExists: fs.existsSync(p('Example')) };
  });
  observe('directory-identity', () => {
    const a = fs.statSync(p('Example'), { bigint: true });
    fs.renameSync(p('Example'), p('moved'));
    const b = fs.statSync(p('moved'), { bigint: true });
    return { nonzeroInode: a.ino !== 0n, sameAfterRename: a.ino === b.ino && a.dev === b.dev };
  });
  observe('junction-or-symlink', () => {
    fs.mkdirSync(p('target'));
    const created = attempt(() => fs.symlinkSync(p('target'), p('alias'), process.platform === 'win32' ? 'junction' : 'dir'));
    if (created !== 'allowed') return { created };
    try {
      return { created, lstatLink: fs.lstatSync(p('alias')).isSymbolicLink(), resolvesToTarget: fs.realpathSync(p('alias')) === fs.realpathSync(p('target')), statDirectory: fs.statSync(p('alias')).isDirectory() };
    } finally { fs.unlinkSync(p('alias')); }
  });
  observe('hard-link-alias', () => {
    const created = attempt(() => fs.linkSync(p('exclusive'), p('hard')));
    if (created !== 'allowed') return { created };
    const a = fs.statSync(p('exclusive'), { bigint: true });
    const b = fs.statSync(p('hard'), { bigint: true });
    return { created, sameIdentity: a.ino === b.ino && a.dev === b.dev, linkCountAtLeastTwo: a.nlink >= 2n };
  });
  observe('staged-replace', () => {
    fs.writeFileSync(p('manifest'), 'old');
    const fd = fs.openSync(p('staged'), 'wx');
    try { fs.writeFileSync(fd, 'new'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    const before = fs.readFileSync(p('manifest'), 'utf8') === 'old';
    const renamed = attempt(() => fs.renameSync(p('staged'), p('manifest')));
    return { before, renamed, finalNew: fs.readFileSync(p('manifest'), 'utf8') === 'new' };
  });
  observe('open-handle-replace', () => {
    fs.writeFileSync(p('held'), 'old');
    fs.writeFileSync(p('held-next'), 'new');
    const fd = fs.openSync(p('held'), 'r');
    try {
      const renamed = attempt(() => fs.renameSync(p('held-next'), p('held')));
      return { renamed, pathNew: fs.readFileSync(p('held'), 'utf8') === 'new', oldHandlePreserved: fs.readFileSync(fd, 'utf8') === 'old' };
    } finally { fs.closeSync(fd); }
  });
  observe('cooperative-lock', () => {
    fs.mkdirSync(p('lock'));
    return { second: attempt(() => fs.mkdirSync(p('lock'))), lockRemains: fs.existsSync(p('lock')) };
  });
} finally {
  // Only the freshly allocated synthetic probe directory, never a user project.
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(JSON.stringify({platform:process.platform,node:process.version,results},null,2));
