#!/usr/bin/env bash
set -eu
# Local disposable proof: no network registry or external packages required.
node --version
pnpm --version
LAB=$(mktemp -d); trap 'rm -rf "$LAB"' EXIT
cd "$LAB"
cat > type-boundary.ts <<'EOF'
function total(x: {amount: number}): number { return x.amount + 1 }
const input = JSON.parse('{"amount":"10"}') as {amount:number}
const result = total(input)
console.log(JSON.stringify({typedResult:result,resultType:typeof result,runtimeGuard:typeof input.amount==="number"}))
if (typeof result !== "string" || typeof input.amount === "number") throw Error("unexpected runtime result")
EOF
node type-boundary.ts
mkdir -p packages/shared packages/app packages/standalone out
printf 'packages:\n  - "packages/*"\n' > pnpm-workspace.yaml
printf '{"name":"round2-lab","private":true}' > package.json
printf '{"name":"@round2-lab/shared","version":"1.0.0","type":"module","exports":"./index.js"}' > packages/shared/package.json
printf 'export const value=42;\n' > packages/shared/index.js
printf '{"name":"@round2-lab/app","version":"1.0.0","type":"module","dependencies":{"@round2-lab/shared":"workspace:*"},"scripts":{"start":"node index.js"}}' > packages/app/package.json
printf 'import {value} from "@round2-lab/shared"; if(value!==42) throw Error("bad import"); console.log(value);\n' > packages/app/index.js
printf '{"name":"round2-standalone","version":"1.0.0","private":true,"type":"module","scripts":{"start":"node index.js"}}' > packages/standalone/package.json
printf 'console.log("standalone-ok");\n' > packages/standalone/index.js
pnpm install --offline --ignore-scripts
pnpm --filter @round2-lab/app start
(cd packages/app && pnpm pack --pack-destination "$LAB/out")
tar -xOf out/*.tgz package/package.json
mkdir "$LAB/isolated"; cp packages/standalone/{index.js,package.json} "$LAB/isolated/"
(cd "$LAB/isolated" && node index.js)
node -e 'const {execSync}=require("node:child_process");const p=JSON.parse(execSync("tar -xOf out/*.tgz package/package.json"));if(p.dependencies["@round2-lab/shared"]!=="1.0.0")process.exit(1);console.log("packed dependency is versioned, not bundled");'
if tar -tf out/*.tgz | grep -q "node_modules"; then echo "Unexpected bundled dependency"; exit 1; fi
