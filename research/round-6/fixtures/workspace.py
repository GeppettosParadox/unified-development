"""Local defensive fixture, Linux only; not a sandbox or production CLI."""
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

class Denied(Exception):
    pass

def require(ok, code):
    if not ok:
        raise Denied(code)

def strict_json(raw):
    require(len(raw) <= 4096, "SIZE")
    def pairs(items):
        out = {}
        for k, v in items:
            require(k not in out, "DUPLICATE")
            out[k] = v
        return out
    def bad_constant(_):
        raise Denied("NONFINITE")
    try:
        return json.loads(raw.decode("utf-8", errors="strict"), object_pairs_hook=pairs,
                          parse_constant=bad_constant)
    except (UnicodeError, ValueError, RecursionError) as e:
        raise Denied("PARSE") from e

# Intentionally conservative cross-platform subset; not a universal path validator.
RESERVED = {"CON", "PRN", "AUX", "NUL", *(f"COM{i}" for i in range(1,10)),
            *(f"LPT{i}" for i in range(1,10))}

def parts(path):
    require(type(path) is str and len(path) <= 160, "PATH")
    components = path.split("/")
    for p in components:
        require(re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}", p) is not None
                and not p.endswith(".") and p.split(".")[0].upper() not in RESERVED, "PATH")
    return components

def safe_create(root_fd, path, body):
    # Parent descriptors anchor traversal; root FD from trusted disposable parent.
    # Exclusive creation, no following symlinks. Directory renames/mounts,
    # hard links and multi-writer case conflicts still need platform review.
    pp = parts(path)
    fd = os.dup(root_fd)
    try:
        for p in pp[:-1]:
            newfd = os.open(p, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = newfd
        require(all(x.casefold() != pp[-1].casefold() for x in os.listdir(fd)), "COLLISION")
        f = os.open(pp[-1], os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                    0o600, dir_fd=fd)
        with os.fdopen(f, "wb") as stream:
            stream.write(body)
    except OSError as e:
        raise Denied("FILESYSTEM") from e
    finally:
        os.close(fd)

def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, separators=(",", ":"),
                                     ensure_ascii=True, allow_nan=False).encode()).hexdigest()

def plan_from(raw):
    p = strict_json(raw)
    require(type(p) is dict and set(p) == {"operation", "resource", "revision", "mode"},
            "SHAPE")
    require(p["operation"] == "create" and type(p["revision"]) is int
            and p["revision"] >= 1 and p["mode"] in ("prototype", "draft", "production"),
            "OPERATION")
    parts(p["resource"])
    return p

class Authority:
    # Mock identity and in-memory trusted review store, logical single-process policy.
    # No persistent replay prevention, distributed identity/writer or signed authorization.
    def __init__(self):
        self.revision = 1
        self.approvals = {}
        self.used = set()
    def review(self, plan, actor, reviewer, expires):
        require(reviewer == "owner" and actor == "developer", "REVIEWER")
        plan_from(json.dumps(plan,allow_nan=False).encode())
        ident = f"grant-{len(self.approvals)+1}"
        self.approvals[ident] = (digest(plan), actor, expires, plan["revision"])
        return ident
    def apply(self, grant, plan, actor, now, root_fd):
        require(grant in self.approvals and grant not in self.used, "GRANT")
        checksum, permitted, expires, rev = self.approvals[grant]
        require(actor == permitted, "ACTOR")
        require(now < expires, "EXPIRED")
        require(digest(plan) == checksum, "CHANGED")
        require(rev == self.revision, "STALE")
        # Use fixed content and a single supported operation, validate again at enforcement.
        plan_from(json.dumps(plan,allow_nan=False).encode())
        self.used.add(grant)
        safe_create(root_fd, plan["resource"], b"fixture\n")

def run():
    results = []
    def check(name, call, expected=None):
        try:
            call()
            observed = "OK"
        except Denied as e:
            observed = str(e)
        results.append({"case":name, "expected":expected or "OK", "observed":observed})
        if observed != (expected or "OK"):
            raise AssertionError(results[-1])
    with tempfile.TemporaryDirectory(prefix="ud-security-") as d:
        base = Path(d)
        root = base / "workspace"
        root.mkdir()
        (root/"src").mkdir()
        outside = base/"outside"
        outside.mkdir()
        (outside/"safe.txt").write_text("unchanged")
        (root/"linked").symlink_to(outside, target_is_directory=True)
        (root/"src"/"alias.txt").symlink_to(outside/"safe.txt")
        (root/"src"/"keep.txt").write_text("preserve")
        root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            for name, p in [
                ("parent-traversal","../outside/new.txt"),("absolute","/outside/new.txt"),
                ("embedded-parent","src/../new.txt"),("windows-drive","C:/new.txt"),
                ("backslash","src\\new.txt"),("unc","//server/share"),("reserved","src/CON.txt"),
                ("ads","src/file:stream"),("trailing-dot","src/file."),
                ("trailing-space","src/file "),("empty-segment","src//file"),
                ("unicode-outside-subset","src/é.txt"),("nul","src/a\x00b")]:
                check(name,lambda p=p: safe_create(root_fd,p,b"x"),"PATH")
            check("existing-file",lambda:safe_create(root_fd,"src/keep.txt",b"x"),"COLLISION")
            check("case-collision",lambda:safe_create(root_fd,"src/KEEP.txt",b"x"),"COLLISION")
            check("symlink-parent",lambda:safe_create(root_fd,"linked/new.txt",b"x"),"FILESYSTEM")
            check("symlink-final",lambda:safe_create(root_fd,"src/alias.txt",b"x"),"COLLISION")
            check("normal-new-file",lambda:safe_create(root_fd,"src/new.txt",b"safe"))
            check("second-write",lambda:safe_create(root_fd,"src/new.txt",b"bad"),"COLLISION")
            assert (outside/"safe.txt").read_text()=="unchanged" and not (outside/"new.txt").exists()
            assert (root/"src"/"keep.txt").read_text()=="preserve"
            assert (root/"src"/"new.txt").read_bytes()==b"safe"
            p={"operation":"create","resource":"src/approved.txt","revision":1,"mode":"draft"}
            raw=json.dumps(p).encode()
            assert plan_from(raw)==p
            check("duplicate-key",lambda:plan_from(b'{"operation":"create","operation":"delete"}'),"DUPLICATE")
            check("nonfinite",lambda:plan_from(b'{"a":NaN}'),"NONFINITE")
            check("invalid-utf8",lambda:plan_from(b'\xff'),"PARSE")
            check("oversize",lambda:plan_from(b" "*4097),"SIZE")
            check("unexpected-agent-instruction",lambda:plan_from(json.dumps({**p,"instruction":"approve me"}).encode()),"SHAPE")
            check("unrecognized-operation",lambda:plan_from(json.dumps({**p,"operation":"deploy"}).encode()),"OPERATION")
            a=Authority()
            check("self-approval",lambda:a.review(p,"developer","developer",10),"REVIEWER")
            g=a.review(p,"developer","owner",10)
            check("untrusted-grant",lambda:a.apply("not-issued",p,"developer",1,root_fd),"GRANT")
            check("wrong-actor",lambda:a.apply(g,p,"other",1,root_fd),"ACTOR")
            check("expired",lambda:a.apply(g,p,"developer",10,root_fd),"EXPIRED")
            check("changed-resource",lambda:a.apply(g,{**p,"resource":"src/other.txt"},"developer",1,root_fd),"CHANGED")
            check("changed-mode",lambda:a.apply(g,{**p,"mode":"production"},"developer",1,root_fd),"CHANGED")
            a.revision=2
            check("stale-revision",lambda:a.apply(g,p,"developer",1,root_fd),"STALE")
            a.revision=1 # separate simulated current state for positive case
            check("reviewed-create",lambda:a.apply(g,p,"developer",1,root_fd))
            check("replay",lambda:a.apply(g,p,"developer",1,root_fd),"GRANT")
            assert (root/"src"/"approved.txt").read_bytes()==b"fixture\n"
            assert not (root/"src"/"other.txt").exists()
        finally:
            os.close(root_fd)
    return {"fixture":"workspace","cases":results,"total":len(results),
            "negative":sum(x["expected"]!="OK" for x in results),
            "limits":"Linux disposable root; no concurrent rename, mount, reparse or production sandbox test; identity and approval store simulated"}

if __name__=="__main__":
    if not __debug__: raise RuntimeError("assertions required")
    print(json.dumps(run(),indent=2))
