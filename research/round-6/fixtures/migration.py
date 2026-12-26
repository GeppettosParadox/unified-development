"""Reviewed migration demo using only disposable in-memory SQLite databases."""
import hashlib
import json
import sqlite3

def state(db):
    return list(db.execute("SELECT name, sql FROM sqlite_schema WHERE type='table' ORDER BY name"))

def digest(obj):
    return hashlib.sha256(json.dumps(obj,sort_keys=True).encode()).hexdigest()

def build(label):
    db=sqlite3.connect(":memory:",isolation_level=None)
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("CREATE TABLE tasks(id INTEGER PRIMARY KEY, title TEXT NOT NULL)")
    db.execute("INSERT INTO tasks VALUES(1,'synthetic')")
    db.execute("CREATE TABLE fixture_target(id TEXT PRIMARY KEY)")
    db.execute("INSERT INTO fixture_target VALUES(?)",(label,))
    return db

SQL="ALTER TABLE tasks ADD COLUMN done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))"
def proposal(db):
    return {"target":db.execute("SELECT id FROM fixture_target").fetchone()[0],
            "base":digest(state(db)),"operation":SQL,"scope":"local-fixture"}
def apply(db,plan,approval,inject_failure=False):
    # Only fixed reviewed statement is allowed, no arbitrary SQL from manifest.
    if approval != digest(plan): return "NO_APPROVAL"
    if plan.get("operation")!=SQL or plan.get("scope")!="local-fixture": return "SCOPE"
    db.execute("BEGIN IMMEDIATE")
    try:
        if db.execute("SELECT id FROM fixture_target").fetchone()[0]!=plan["target"]:
            db.execute("ROLLBACK"); return "TARGET"
        if digest(state(db))!=plan["base"]:
            db.execute("ROLLBACK"); return "STALE"
        db.execute(SQL)
        if inject_failure:
            db.execute("UPDATE tasks SET done=2")
        assert not list(db.execute("PRAGMA foreign_key_check"))
        assert db.execute("PRAGMA integrity_check").fetchone()==("ok",)
        db.execute("COMMIT"); return "OK"
    except sqlite3.IntegrityError:
        db.execute("ROLLBACK"); return "ROLLED_BACK"
    except Exception:
        db.execute("ROLLBACK"); raise

def run():
    cases=[]
    def record(name,observed,expected):
        cases.append({"case":name,"observed":observed,"expected":expected})
        assert observed==expected,cases[-1]
    db,other,backup,restored=(build("A"),build("B"),sqlite3.connect(":memory:"),sqlite3.connect(":memory:"))
    try:
        base=state(db); plan=proposal(db); approved=digest(plan)
        record("plan-is-read-only",state(db)==base,True)
        record("no-separate-migration-review",apply(db,plan,None),"NO_APPROVAL")
        record("changed-sql",apply(db,{**plan,"operation":"SELECT 1"},approved),"NO_APPROVAL")
        record("wrong-target",apply(other,plan,approved),"TARGET")
        db.execute("CREATE TABLE pending(id INTEGER)")
        record("stale-schema",apply(db,plan,approved),"STALE")
        db.execute("DROP TABLE pending")
        db.backup(backup)
        record("constraint-failure",apply(db,plan,approved,True),"ROLLED_BACK")
        record("schema-preserved-on-rollback",state(db)==base,True)
        record("data-preserved-on-rollback",db.execute("SELECT * FROM tasks").fetchall()==[(1,"synthetic")],True)
        record("approved-expansion",apply(db,plan,approved),"OK")
        record("backfilled-default",db.execute("SELECT * FROM tasks").fetchall()==[(1,"synthetic",0)],True)
        record("reapply-stale",apply(db,plan,approved),"STALE")
        backup.backup(restored)
        record("backup-restore-schema",state(restored)==base,True)
        record("backup-restore-data",restored.execute("SELECT * FROM tasks").fetchall()==[(1,"synthetic")],True)
    finally:
        for conn in (db,other,backup,restored):conn.close()
    return {"fixture":"migration","sqlite":sqlite3.sqlite_version,"total":len(cases),"cases":cases,
            "limits":"simulated trusted approval digest, synthetic target identity, single in-memory database per connection; no real backup durability, production access, live lock load, crash recovery or other DB dialect"}

if __name__=="__main__":
    if not __debug__:raise RuntimeError("assertions required")
    print(json.dumps(run(),indent=2))
