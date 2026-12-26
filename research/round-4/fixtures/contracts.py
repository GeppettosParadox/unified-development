"""Round 4 disposable contract fixture; not a general JSON Schema implementation."""
import json, hashlib, subprocess, tempfile, sqlite3, copy, sys
from pathlib import Path
from importlib.metadata import version
from jsonschema import Draft202012Validator
from pydantic import BaseModel, ValidationError

SCHEMA={"$schema":"https://json-schema.org/draft/2020-12/schema","type":"object",
        "properties":{"id":{"type":"integer","minimum":1,"maximum":9007199254740991},
                      "name":{"type":"string","minLength":1,"maxLength":4},
                      "note":{"type":["string","null"]},
                      "status":{"type":"string","enum":["open","closed"]}},
        "required":["id","name","status"],"additionalProperties":False}
BASE={"id":1,"name":"A","status":"open"}
cases=[
("valid",BASE,True),("optional absent",BASE,True),("nullable",{**BASE,"note":None},True),
("optional string",{**BASE,"note":"x"},True),("missing required",{"id":1,"status":"open"},False),
("null required",{**BASE,"name":None},False),("string integer",{**BASE,"id":"1"},False),
("boolean integer",{**BASE,"id":True},False),("fraction",{**BASE,"id":1.5},False),
("integer-valued float",{**BASE,"id":1.0},True),("zero",{**BASE,"id":0},False),
("safe maximum",{**BASE,"id":9007199254740991},True),("unsafe maximum",{**BASE,"id":9007199254740992},False),
("unicode points",{**BASE,"name":"😀😀😀😀"},True),("too long unicode",{**BASE,"name":"😀😀😀😀😀"},False),
("empty",{**BASE,"name":""},False),("unknown field",{**BASE,"internal":True},False),
("prototype named extra",{**BASE,"__proto__":{}},False),("enum",{**BASE,"status":"other"},False),
("wrong optional",{**BASE,"note":2},False),("not object",[],False),("null object",None,False)]
def assert_subset(schema):
    if set(schema)!={"$schema","type","properties","required","additionalProperties"} or schema["type"]!="object" or schema["additionalProperties"] is not False: raise ValueError("unsupported top-level schema")
    if schema["$schema"]!="https://json-schema.org/draft/2020-12/schema": raise ValueError("dialect")
    for k, field in schema["properties"].items():
        if not k.isascii() or not k.isidentifier() or k in ("__proto__","constructor","prototype"): raise ValueError("unsupported property")
        t=field.get("type")
        allowed={"type"}
        if t=="integer": allowed|={"minimum","maximum"}
        elif t=="string": allowed|={"minLength","maxLength","enum"}
        elif t!=["string","null"]: raise ValueError("unsupported type")
        if not set(field)<=allowed: raise ValueError("unsupported keyword")
        if t=="integer" and not (isinstance(field.get("minimum"),int) and isinstance(field.get("maximum"),int) and -9007199254740991<=field["minimum"]<=field["maximum"]<=9007199254740991): raise ValueError("explicit safe integer bounds required")
        if t=="string":
            for limit in ("minLength","maxLength"):
                if limit in field and (type(field[limit]) is not int or field[limit]<0): raise ValueError("unsupported length")
            if "enum" in field and not all(isinstance(x,str) for x in field["enum"]): raise ValueError("string enum only")
    Draft202012Validator.check_schema(schema)
def generate(schema):
    assert_subset(schema)
    checks=["if (v===null || typeof v!=='object' || Array.isArray(v)) return false;"]
    fields=schema["properties"]
    checks.append("if(Object.keys(v).some(k=>!"+json.dumps(list(fields))+".includes(k)))return false;")
    ts=[]
    for name,f in fields.items():
        p="v["+json.dumps(name)+"]"
        own="Object.hasOwn(v,"+json.dumps(name)+")"
        t=f["type"]
        if name in schema["required"]: checks.append(f"if(!{own})return false;")
        if t=="integer":
            expr=f"Number.isSafeInteger({p}) && {p}>={f['minimum']} && {p}<={f['maximum']}"
            typ="number"
        elif t=="string":
            expr=f"typeof {p}==='string'"
            if "minLength" in f: expr+=f" && Array.from({p}).length>={f['minLength']}"
            if "maxLength" in f: expr+=f" && Array.from({p}).length<={f['maxLength']}"
            if "enum" in f: expr+=" && "+json.dumps(f["enum"])+f".includes({p})"
            typ=" | ".join(json.dumps(x) for x in f["enum"]) if "enum" in f else "string"
        else:
            expr=f"({p}===null || typeof {p}==='string')";typ="string | null"
        checks.append(f"if({own} && !({expr}))return false;")
        ts.append(f"  {name}{'' if name in schema['required'] else '?'}: {typ};")
    js="export function validate(v){\n"+"\n".join(checks)+"\nreturn true;\n}\n"
    return js,"export interface RecordContract {\n"+"\n".join(ts)+"\n}\n"

print("Python",sys.version.split()[0],"jsonschema",version("jsonschema"),"pydantic",version("pydantic"),"SQLite",sqlite3.sqlite_version)
v=Draft202012Validator(SCHEMA)
with tempfile.TemporaryDirectory(prefix="r4-contract-") as tmp:
    root=Path(tmp); js,ts=generate(SCHEMA)
    (root/"validator.mjs").write_text(js);(root/"contract.ts").write_text(ts)
    (root/"run.mjs").write_text("import {validate} from './validator.mjs';import {readFileSync} from 'node:fs';console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(validate)));")
    result=json.loads(subprocess.check_output(["node",str(root/"run.mjs")],input=json.dumps([x[1] for x in cases]),text=True))
    for (label,value,expected),observed in zip(cases,result,strict=True):
        assert v.is_valid(value)==observed==expected,label
    assert "note?: string | null" in ts and '"open" | "closed"' in ts
    print("PASS",len(cases),"reference/candidate/matched expectations (generated TS text, not type-checked)")
    unsupported=copy.deepcopy(SCHEMA);unsupported["properties"]["name"]["pattern"]="^A"
    try: generate(unsupported);raise AssertionError("accepted unsupported keyword")
    except ValueError: print("PASS unsupported keyword rejected")

# Boundary checks: schema is not authentication, authorization, decoding or database policy.
class Num(BaseModel):
    amount:int
assert Num.model_validate({"amount":"10"}).amount==10
try: Num.model_validate({"amount":"10"},strict=True);raise AssertionError("strict accepted")
except ValidationError: print("PASS coercion difference (Pydantic default vs strict)")
def no_duplicates(pairs):
    obj={}
    for k,val in pairs:
        if k in obj: raise ValueError("duplicate JSON key")
        obj[k]=val
    return obj
try: json.loads('{"id":1,"id":2}',object_pairs_hook=no_duplicates);raise AssertionError("duplicates")
except ValueError: print("PASS duplicate key rejected at parse boundary")
# JSON Schema defaults, readOnly and format are not authorization/mutation.
assert Draft202012Validator({"type":"string","format":"email"}).is_valid("not-email")
assert Draft202012Validator({"type":"integer","readOnly":True}).is_valid(1)
data={}
assert Draft202012Validator({"type":"object","properties":{"x":{"default":7}}}).is_valid(data) and data=={}
print("PASS annotation behavior (default, readOnly, format without checker)")
# Compatibility witnesses are directional, not full schema containment proofs.
new=copy.deepcopy(SCHEMA);new["required"].append("note")
assert v.is_valid(BASE) and not Draft202012Validator(new).is_valid(BASE)
expanded=copy.deepcopy(SCHEMA);expanded["properties"]["status"]["enum"].append("pending")
future={**BASE,"status":"pending"}
assert Draft202012Validator(expanded).is_valid(future) and not v.is_valid(future)
print("PASS two directional breaking-change witnesses")

# Local DB only, parameterized data, separate reviewed DDL.
db=sqlite3.connect(":memory:"); db.execute("PRAGMA foreign_keys=ON")
db.executescript("CREATE TABLE owner(id INTEGER PRIMARY KEY) STRICT; CREATE TABLE item(id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES owner(id), name TEXT NOT NULL UNIQUE CHECK(length(name) BETWEEN 1 AND 4), status TEXT NOT NULL CHECK(status IN ('open','closed')), internal TEXT NOT NULL) STRICT; INSERT INTO owner VALUES(1);")
def insert(id,owner,name,status,internal):
    db.execute("INSERT INTO item VALUES(?,?,?,?,?)",(id,owner,name,status,internal))
insert(1,1,"A","open","private")
for row in [(2,1,"A","open","x"),(3,99,"B","open","x"),(4,1,"abcde","open","x"),(5,1,"B","other","x")]:
    try: insert(*row);raise AssertionError("constraint accepted")
    except sqlite3.IntegrityError: pass
assert v.is_valid({"id":2,"name":"A","status":"open"})
print("PASS four DB-only/dialect integrity checks; valid shape may violate uniqueness")
db.row_factory=sqlite3.Row; row=dict(db.execute("SELECT * FROM item WHERE id=?",(1,)).fetchone())
public={k:row[k] for k in ("id","name","status")}
assert v.is_valid(public) and not v.is_valid(row) and "internal" not in public
assert row["owner_id"]!=99 # caller 99 would be rejected by separate ownership rule
print("PASS explicit public projection and separate ownership predicate")
db.commit();db.execute("BEGIN");db.execute("ALTER TABLE item ADD COLUMN proposed TEXT")
assert any(r[1]=="proposed" for r in db.execute("PRAGMA table_info(item)"))
db.rollback(); assert not any(r[1]=="proposed" for r in db.execute("PRAGMA table_info(item)"))
assert db.execute("SELECT COUNT(*) FROM item").fetchone()[0]==1
print("PASS disposable migration rollback; not general rollback guarantee")
db.close()

# Lifecycle evidence: pin immutable snapshot; draft edits do not rewrite it.
# Deterministic ASCII fixture encoding, NOT RFC 8785 general canonicalization.
def digest(x): return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()).hexdigest()
approved=copy.deepcopy(SCHEMA);pin=digest(approved)
draft=copy.deepcopy(approved);draft["properties"]["note"]["type"]="string"
assert digest(approved)==pin!=digest(draft)
tampered=copy.deepcopy(approved);tampered["required"].append("note")
assert digest(tampered)!=pin
print("PASS draft isolation and digest drift detection (not authenticity or compatibility proof)")
