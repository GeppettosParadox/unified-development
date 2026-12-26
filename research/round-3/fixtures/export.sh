#!/usr/bin/env bash
set -eu
# Disposable fixture, no external packages or registry requests.
node --version; pnpm --version
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
mkdir -p "$L/ws"/packages/{app,shared,dev,unused}
cd "$L/ws"
printf 'packages:\n  - packages/*\ninjectWorkspacePackages: true\n' > pnpm-workspace.yaml
printf '{"name":"r3-fixture-root","private":true}' > package.json
for p in shared dev unused; do printf '{"name":"r3-%s","version":"1.0.0","type":"module","exports":"./index.js"}' "$p" > packages/$p/package.json; printf 'export const value="%s";\n' "$p" > packages/$p/index.js; done
printf '{"name":"r3-app","version":"1.0.0","type":"module","dependencies":{"r3-shared":"workspace:*"},"devDependencies":{"r3-dev":"workspace:*"},"scripts":{"start":"node index.js","build":"node --check index.js"}}' > packages/app/package.json
printf 'import {value} from "r3-shared"; if(value!=="shared") throw Error("bad provider"); console.log(value);\n' > packages/app/index.js
pnpm install --offline --ignore-scripts --store-dir "$L/store"
pnpm --filter r3-app start
pnpm --filter r3-app deploy --prod "$L/deployed" --offline --ignore-scripts --store-dir "$L/store"
test ! -e "$L/deployed/node_modules/r3-dev"; test ! -e "$L/deployed/node_modules/r3-unused"
node -e 'const p=require(process.argv[1]); console.log("deploy dependency:",p.dependencies["r3-shared"]); if(!p.dependencies["r3-shared"].includes("file:")) process.exit(1)' "$L/deployed/package.json"
# Prepare a separate source export with a relative vendored artifact.
mkdir -p "$L/source/vendor"
(cd packages/shared && pnpm pack --pack-destination "$L/source/vendor")
cp packages/app/index.js "$L/source/index.js"
printf '{"name":"r3-source-export","version":"1.0.0","type":"module","dependencies":{"r3-shared":"file:vendor/r3-shared-1.0.0.tgz"},"scripts":{"start":"node index.js","build":"node --check index.js"}}' > "$L/source/package.json"
cd "$L"
mv ws ws-away; mv store store-away
(cd deployed && node index.js)
echo 'PASS runnable deploy after moving workspace/store'
# Move the deployed node_modules away and try clean install with fresh store.
mv deployed/node_modules deployed/node_modules-away
if (cd deployed && pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir "$L/deploy-fresh-store") > "$L/deploy-rebuild.log" 2>&1; then
  echo 'Unexpected: deploy clean install succeeded; inspect version behavior'; exit 1
else
  echo 'EXPECTED FAIL deployed manifest cannot rebuild after source moved'
  grep -E 'ERR_PNPM|ENOENT|not found' "$L/deploy-rebuild.log" | head -3 || true
fi
(cd source && pnpm install --offline --ignore-scripts --store-dir "$L/source-store" && pnpm run build && pnpm start)
test ! -e source/node_modules/r3-dev; test ! -e source/node_modules/r3-unused
# Copy only source manifest, lock, source and artifact into unrelated folder.
mkdir -p relocated/vendor
cp source/{package.json,pnpm-lock.yaml,index.js} relocated/
cp source/vendor/*.tgz relocated/vendor/
mv source source-away; mv source-store source-store-away
(cd relocated && pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir "$L/relocated-fresh-store" && pnpm run build && pnpm start)
echo 'PASS source export rebuild from relative vendored tarball and fresh store'
