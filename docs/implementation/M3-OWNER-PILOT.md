# First-use owner pilot — M2 alpha

Date: 2026-12-28. M2 merged (PR #15), but Windows native writes and M3 owner acceptance remain outstanding. This is a proposed, low-effort manual trial, not evidence of an executed trial. Node 24; package version 0.0.3-alpha, private and not published to npm. No new services or paid tools required.

For this updated protocol, use a checkout that includes the approved [plan versioning change](M3-PLAN-VERSIONING-REPORT.md) (the draft branch until merged; main after merge). Versions in the examples refer to the plan payload, not the CLI package version. Regenerate all previously reviewed plans.

## Start here on Windows 11

Use Git and Node 24 (check installed versions first). Open PowerShell in a local disposable development folder. If already cloned, update your existing clone using the ordinary Git workflow; do not overwrite or discard local modifications. Alternatively download the repository's main ZIP from GitHub and extract into a new folder. Only one copy is needed.

```powershell
git --version
node --version
npm.cmd --version
git clone https://github.com/GeppettosParadox/unified-development.git
Set-Location unified-development
$cli = (Resolve-Path 'projects/development-ecosystem/cli/src/cli.ts').Path
node $cli --version
node $cli --help
```

From the clone, pick a separate empty temporary parent. Use normal local storage, not a cloud-synced or network folder. Commands below generate plans only, not project files.

```powershell
$trial = Join-Path $env:TEMP ("ud-pilot-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $trial | Out-Null
Push-Location $trial
node $cli init demo --plan
node $cli create landing --profile static-web --plan
node $cli create ui --profile react-ts --mode draft --plan
Pop-Location
```

Expected: version 0.0.3-alpha; plans list version 3, target, proposed files/directories, decimal-string directory identities, digest and `applySupported: false` on Windows. No CLI output files written. The PowerShell setup itself creates the trial directory. If a plan fails, record the error and environment; do not work around the platform restriction. Native Windows and macOS apply/export writes are deliberately disabled, so **do not attempt to enable them or manually materialize an apply plan as a substitute for verification**. No npm package install is needed to run these CLI plan commands.

Optional native CLI typecheck and functional tests (explicit npm install; network/cache required):

```powershell
Set-Location projects/development-ecosystem/cli
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run typecheck
npm.cmd test
```

Native Windows CLI and disposable writer-candidate regression results are recorded in the plan versioning report. Linux-only public write checks are skipped on Windows. The owner pilot itself remains unexecuted; record pass, fail, skip counts. No requirement to install tools, change PowerShell policy or configure remote access solely for the pilot.

### Optional owner-observed internal Windows verification

After M3.13 is reviewed and merged, the owner may independently run the selected-root tests and native smoke from a clone containing that revision. These are **test harnesses**, not public writer commands and not instructions to select an existing personal project. They mint their own disposable roots under OS temp and clean up their owned test parents. The smoke initially obtains pinned npm packages in its isolated cache, then rebuilds the relocated export offline. No elevation, system configuration, or global install is needed.

```powershell
# From the repository root, with native Windows and Node 24:
node --test projects/development-ecosystem/cli/test/windows-writer-pilot.test.mjs
node projects/development-ecosystem/cli/test/windows-native-smoke.mjs --selected-pilot
```

Record exact revision, Node version, pass/fail/skip counts and any confusing diagnostic or unexpected behavior. If a test fails, stop and retain sanitized error details; don't remove a real workspace lock, disable admission, or alter policies to make it pass. The optional smoke starts a temporary loopback HTTP server, then stops it. Automated runs do not count as owner acceptance unless separately observed and reported by the owner. See the [selected-root recovery report](M3-WINDOWS-SELECTED-PILOT-RECOVERY-REPORT.md).

## Full generate/build/export trial on Linux

If a trusted native Linux machine is already available with Node 24 and npm, use a disposable locally owned directory. WSL with the Linux filesystem under its own home may be a candidate, but WSL has not been independently verified and no Windows filesystem/reparse support is implied. Avoid /mnt/c, synced folders and shared/network drives for writer trials. No WSL installation is required for this first-use exercise.

From a Linux clone root:

```sh
CLI="$(pwd)/projects/development-ecosystem/cli/src/cli.ts"
TRIAL="$(mktemp -d)"
cd "$TRIAL"
node "$CLI" init demo --plan
```

Review the printed files and digest. Substitute the exact digest for DIGEST (new digest for each respective plan; do not blindly pipe into apply).

```sh
node "$CLI" init demo --apply --plan-version 3 --digest DIGEST
node "$CLI" create landing --profile static-web --workspace demo --plan
node "$CLI" create landing --profile static-web --workspace demo --apply --plan-version 3 --digest DIGEST
node "$CLI" create ui --profile react-ts --workspace demo --mode draft --plan
node "$CLI" create ui --profile react-ts --workspace demo --mode draft --apply --plan-version 3 --digest DIGEST
node "$CLI" status demo --check-files
node "$CLI" validate demo/projects/ui --check-files
```

Then use the generated application normally:

```sh
cd demo/projects/ui
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run build
npm run dev
```

Open the URL printed by Vite in a browser (local only); the initial heading is New project. Edit the heading in src/main.tsx, save and see the change. Stop the dev server (Ctrl+C). Return to the trial parent, review and apply a source export, then rebuild it without relying on the original source directory:

```sh
cd "$TRIAL"
node "$CLI" export demo/projects/ui --to delivered-ui --plan
node "$CLI" export demo/projects/ui --to delivered-ui --apply --plan-version 2 --digest DIGEST
cd delivered-ui
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run preview
```

Stop the preview server after viewing. The export currently supports only known canonical profile paths and configuration; extra files or config drift are refused. No production, contract lifecycle enforcement or broad export closure claims. Inspect before cleaning up; retain any partial files according to the [CLI recovery instructions](../../projects/development-ecosystem/cli/README.md). Do not test with real client data or credentials.

## Report what happened

A short low-pressure exercise is enough. Do the initial task without AI guidance if comfortable; consult the documentation, ask for help if needed, and record the point where help was necessary. Do not treat the exercise as a test of personal competence.

| Item | Record |
| --- | --- |
| Environment | Windows / Linux / WSL, Node/npm versions, source revision |
| Task | plan / generate / edit / build / export / recovery |
| Outcome | passed, failed, blocked, skipped, not attempted |
| Time and friction | approximate duration, unclear commands, surprises, errors |
| Maintainability | could locate and edit entry point, understand output, reproduce build? |
| Desired improvement | missing role, preferred profile, UI or test need; distinguish necessity from preference |
| Evidence | safe redacted logs/screenshots if useful; don't post private paths, credentials or source |

The owner trial is a decision input, not a requirement to complete a full real application. Next: review trial findings, prioritize Windows native filesystem tests and writer design, and address usability gaps before recommending routine use. Do not implement additional UI/agent subsystems just to make the trial appear successful. See [M2 evidence](M2-REPORT.md) and [supplementary research](../../research/supplementary/HUMAN-CENTRIC-ENGINEERING.md).
