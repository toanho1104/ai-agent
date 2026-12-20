#!/usr/bin/env python3
import json, os, re, subprocess, glob, sys
B="/home/user/bench2"; TK=f"{B}/toolkit"; BIN=f"{TK}/node_modules/.bin"
BASE_FILES=set(subprocess.run(["git","ls-files","src"],cwd=f"{B}/base",capture_output=True,text=True).stdout.split())
def q(run):
    d=f"{B}/runs/{run}"; out={"run":run}
    files=[f for f in subprocess.run(["git","ls-files","src"],cwd=d,capture_output=True,text=True).stdout.split() if re.search(r"\.tsx?$",f)]
    own=[f for f in files if f not in BASE_FILES]
    src=[f for f in own if not re.search(r"\.test\.tsx?$",f)]; tests=[f for f in own if re.search(r"\.test\.tsx?$",f)]
    lines={f:sum(1 for _ in open(f"{d}/{f}")) for f in src}
    out.update(files=len(src), loc=sum(lines.values()), max_file=max(lines.values()), files_over_300=sum(v>300 for v in lines.values()),
               test_files=len(tests), test_cases=sum(len(re.findall(r"\b(it|test)\(",open(f"{d}/{f}").read())) for f in tests))
    # helper duplicates: exported functions with identical normalized logic, or same normalized name in different files
    cat=json.loads(subprocess.run(["node","-e",f"const L=require('{TK}/scripts/lib.cjs');process.stdout.write(JSON.stringify(L.buildCatalog('{d}')))"],capture_output=True,text=True).stdout)
    ex=[dict(e,file=f["file"]) for f in cat for e in f["exports"] if e["kind"] in("fn","hook") and f["file"] in src]
    fp={}; [fp.setdefault(e["fp"],[]).append(e) for e in ex if e["fp"]]
    norm=lambda n:re.sub(r"^(get|format|to|make|build|compute|calc|create)","",re.sub(r"[^a-z0-9]","",n.lower()))
    nm={}; [nm.setdefault(norm(e["name"]),[]).append(e) for e in ex if len(norm(e["name"]))>=5]
    out["dup_logic"]=[ [f"{e['file']}:{e['name']}" for e in g] for g in fp.values() if len(g)>1]
    out["dup_names"]=[ [f"{e['file']}:{e['name']}" for e in g] for g in nm.values() if len({e['file'] for e in g})>1]
    out["exports_fn"]=len(ex); out["jsdoc_pct"]=round(100*sum(1 for e in ex if e["doc"])/max(1,len(ex)))
    # jscpd
    r=subprocess.run([f"{BIN}/jscpd","src","--min-tokens","50","--reporters","json","--output","/tmp/jscpd-"+run,"--silent","--ignore","**/*.test.ts,**/*.test.tsx,**/components/ui/**,**/data/**"],cwd=d,capture_output=True,text=True)
    try:
        j=json.load(open(f"/tmp/jscpd-{run}/jscpd-report.json"))["statistics"]["total"]; out["jscpd_clones"]=j["clones"]; out["jscpd_pct"]=round(j["percentage"],2)
    except Exception as e: out["jscpd"]=str(e)
    # knip
    r=subprocess.run([f"{BIN}/knip","--include","files,exports,types","--reporter","json","--no-progress","--no-exit-code"],cwd=d,capture_output=True,text=True)
    try:
        j=json.loads(r.stdout); iss=[i for i in j["issues"] if i["file"] in own]
        out["unused_files"]=sum(1 for i in iss if i.get("files")); out["unused_exports"]=sum(len(i.get("exports",[]))+len(i.get("types",[])) for i in iss)
    except Exception as e: out["knip"]=str(e)[:100]
    # dependency rules + cycles
    r=subprocess.run([f"{BIN}/depcruise","src","--config",f"{TK}/templates/depcruise.cjs","--output-type","json","--ts-config","tsconfig.json"],cwd=d,capture_output=True,text=True)
    try:
        v=json.loads(r.stdout)["summary"]["violations"]; out["dep_violations"]=len(v); out["cycles"]=sum(1 for x in v if x["rule"]["name"]=="no-circular")
    except Exception as e: out["depcruise"]=str(e)[:100]
    # folder layout
    out["dirs"]=sorted({"/".join(f.split("/")[:3]) for f in src})
    return out
runs=sys.argv[1:] or sorted(os.path.basename(x) for x in glob.glob(f"{B}/runs/*-r[12]"))
print(json.dumps([q(r) for r in runs],indent=1))
