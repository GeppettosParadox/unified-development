"""Use OpenSSL for test-only signing and verification; all keys ephemeral."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

def run():
    cases=[]
    def record(name,got,expected):
        cases.append({"case":name,"observed":got,"expected":expected})
        assert got==expected,cases[-1]
    with tempfile.TemporaryDirectory(prefix="ud-provenance-") as tmp:
        p=Path(tmp)
        def call(*args,check=True):
            return subprocess.run(["openssl",*args],cwd=p,check=check,
                                  capture_output=True,timeout=15)
        def sign(key,manifest,out):
            call("dgst","-sha256","-sign",key,"-out",out,manifest)
        def verify(public,manifest,sig):
            return call("dgst","-sha256","-verify",public,"-signature",sig,manifest,check=False).returncode==0
        for ident in ("trusted","other"):
            call("genpkey","-algorithm","RSA","-pkeyopt","rsa_keygen_bits:2048","-out",ident+".pem")
            call("pkey","-in",ident+".pem","-pubout","-out",ident+".pub")
        artifact=b"synthetic artifact\n"
        h=hashlib.sha256(artifact).hexdigest()
        def manifest(path,rev,digest):
            (p/path).write_text(json.dumps({"revision":rev,"sha256":digest},sort_keys=True),encoding="ascii")
        manifest("manifest.json",2,h)
        sign("trusted.pem","manifest.json","signature.bin")
        record("trusted-signature",verify("trusted.pub","manifest.json","signature.bin"),True)
        record("wrong-pinned-key",verify("other.pub","manifest.json","signature.bin"),False)
        record("artifact-digest-match",hashlib.sha256(artifact).hexdigest()==h,True)
        record("changed-artifact-digest",hashlib.sha256(artifact+b"changed").hexdigest()==h,False)
        manifest("changed.json",2,"0"*64)
        record("manifest-altered",verify("trusted.pub","changed.json","signature.bin"),False)
        sign("other.pem","changed.json","other.sig")
        record("replacement-signed-by-untrusted-key",verify("trusted.pub","changed.json","other.sig"),False)
        manifest("old.json",1,h)
        sign("trusted.pem","old.json","old.sig")
        record("old-valid-signature-alone",verify("trusted.pub","old.json","old.sig"),True)
        record("old-revision-rejected-by-separate-policy",json.loads((p/"old.json").read_text())["revision"]>=2,False)
        record("current-revision-allowed-by-separate-policy",json.loads((p/"manifest.json").read_text())["revision"]>=2,True)
        version=call("version").stdout.decode().strip()
    return {"fixture":"provenance","openssl":version,"total":len(cases),"cases":cases,
            "limits":"temporary test keys, exact raw bytes, simulated pinned trusted key and minimum revision; not canonical JSON, actual distribution identity, key lifecycle, timestamping, SLSA, TUF or secure update implementation"}

if __name__=="__main__":
    if not __debug__:raise RuntimeError("assertions required")
    print(json.dumps(run(),indent=2))
