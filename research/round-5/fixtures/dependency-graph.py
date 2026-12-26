"""Synthetic local npm graph. No registry downloads or project files modified."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

npm = shutil.which("npm")
if npm is None:
    raise SystemExit("npm required")


def command(args, cwd):
    result = subprocess.run([npm, *args], cwd=cwd, capture_output=True,
                            text=True, timeout=60, check=True)
    return result.stdout


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj), encoding="utf-8")


def pack(root, name, dependencies=None):
    src = root / name
    write(src / "package.json", {"name": name, "version": "1.0.0",
                                 "dependencies": dependencies or {}})
    (src / "index.js").write_text("module.exports = 1;\n", encoding="utf-8")
    command(["pack", "--offline", "--ignore-scripts", "--pack-destination", str(root)], src)
    return root / f"{name}-1.0.0.tgz"


def run():
    with tempfile.TemporaryDirectory(prefix="ud-graph-") as tmp:
        root = Path(tmp)
        shared = pack(root, "ud-demo-leaf")
        left = pack(root, "ud-demo-left", {"ud-demo-leaf": f"file:{shared}"})
        right = pack(root, "ud-demo-right", {"ud-demo-leaf": f"file:{shared}"})
        app = root / "app"
        write(app / "package.json", {"name": "ud-demo-app", "version": "1.0.0",
                                     "private": True, "dependencies": {
                                         "ud-demo-left": f"file:{left}",
                                         "ud-demo-right": f"file:{right}"}})
        command(["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund",
                 "--cache", str(root / "cache")], app)
        tree = json.loads(command(["ls", "--all", "--json"], app))
        direct = sorted(tree["dependencies"])
        edges = []
        unique = set()
        def walk(node, parent):
            for name, child in sorted(node.get("dependencies", {}).items()):
                ident = (name, child.get("version"))
                unique.add(ident)
                edges.append((parent, name))
                walk(child, name)
        walk(tree, tree["name"])
        sbom = json.loads(command(["sbom", "--sbom-format=cyclonedx"], app))
        components = sorted((c["name"], c.get("version")) for c in sbom.get("components", [])
                            if c["name"].startswith("ud-demo-"))
        installed = [p for p in (app / "node_modules").rglob("package.json")
                     if json.loads(p.read_text())["name"] == "ud-demo-leaf"]
        result = {"npm": command(["--version"], app).strip(), "direct": direct,
                  "unique_name_version_pairs": sorted(unique), "logical_edges": edges,
                  "physical_leaf_copies": len(installed), "sbom_components": components,
                  "method": "local tarballs, offline, lifecycle scripts disabled, temporary directory"}
        assert direct == ["ud-demo-left", "ud-demo-right"]
        assert len(unique) == 3 and len(edges) == 4
        assert len(installed) == 1
        assert all((name, "1.0.0") in components for name, _ in unique)
        return result


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Do not disable assertions")
    print(json.dumps(run(), indent=2))
