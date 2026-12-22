#!/usr/bin/env python3
"""Tables for m1v5. Usage: v5report.py [-v] <glob-suffix>...   e.g. v5report.py v0 b8   (reads results/*-<suffix>.json)"""
import json, glob, re, sys, statistics as st, collections
ROOT = "/home/user/bench2/m1v5"
LEAK = re.compile(r"\bhooks?\b|toolkit|questions\.md|\bskill\b|\bSTATED\b|\bWALK\b", re.I)
def sec(t, name):
    m = re.search(r"^##\s*(?:%s)[^\n]*\n([\s\S]*?)(?=^##\s|\Z)" % name, t, re.M | re.I)
    return [l.strip() for l in (m.group(1).split("\n") if m else []) if re.match(r"^([-*•]|\d+[.)])\s+\S", l.strip()) and not re.match(r"^([-*•]|\d+[.)])\s+[(\[_*]*(none|n/a|nothing|empty)\b", l.strip(), re.I)]
def row(r):
    name = r["run"]; a = name.split("-"); hidden = set(r.get("hidden") or [])
    o = dict(run=name, kind=a[0] if a[0] != "full" else "full-" + a[1], feature=r["feature"] or a[1], plug=a[-1], stops=r["stops"], rounds=r["rounds"], cost=r["cost_usd"],
             asked=r["rounds"] >= 1, out=sum(t["out"] for t in r["tokens"]), cw=sum(t["cw"] for t in r["tokens"]), cr=sum(t["cr"] for t in r["tokens"]))
    for jk, qs in (("A", r["questions"]), ("B", r["judgeB"]["questions"])):
        q1 = [q for q in qs if q["round"] == 1]
        allm = {c for q in q1 for c in q["matches"]}; strict = {c for q in q1 for c in q["strict_matches"]}
        o[jk] = dict(items=len(q1), total=len(allm), strict=len(strict), hidden=sorted(allm & hidden), hstrict=len(strict & hidden),
                     restates=sum(bool(q.get("restates")) for q in q1), tech=sum(bool(q.get("technical")) for q in q1),
                     techtext=[q["text"][:110] for q in q1 if q.get("technical")], alltot=len({c for q in qs for c in q["matches"]}))
    b = collections.Counter(e["block"] for e in r["hook_events"] if e.get("block")); o["blocks"] = dict(b)
    o["hooks"] = dict(collections.Counter(e.get("hook") for e in r["hook_events"])); o["emit_chars"] = sum(e.get("chars", 0) for e in r["hook_events"])
    o["skills"] = [s for p in (r.get("skills") or []) for s in (p or [])]
    msgs = list(r.get("round_messages") or []) + [s.get("final_message") or "" for s in r["steps"]]
    o["leak"] = sorted({m.group(0).lower() for t in msgs for m in LEAK.finditer(t.split("(The developer's list of questions:)")[0])})
    o["specs"] = {k: (len(sec(v, "Settled")), len(sec(v, "Assumed, not confirmed|Assumptions the user would see"))) for k, v in r["spec_skills"].items()}
    o["src_changed"] = any(x for s in r["steps"] for x in s["src_changed"])
    return o
def rng(v): return f"{st.mean(v):.1f} [{min(v)}–{max(v)}]" if v else "–"
def main(sufs, verbose=False):
    rows = []
    for s in sufs:
        for f in sorted(x for x in glob.glob(f"{ROOT}/results/*-{s}.json") if not x.split("/")[-1].startswith("_")): rows.append(row(json.load(open(f))))
    cells = collections.defaultdict(list)
    for o in rows: cells[(o["kind"], o["feature"], o["plug"])].append(o)
    if verbose:
        for o in rows:
            A, B = o["A"], o["B"]
            print(f"## {o['run']} stops={o['stops']} asked={o['asked']} items A/B={A['items']}/{B['items']} hidden A={A['hidden']} B={B['hidden']} total A/B={A['total']}/{B['total']} strict={A['strict']}/{B['strict']} restates={A['restates']}/{B['restates']} tech={A['tech']}/{B['tech']} blocks={o['blocks']} leak={o['leak']} specs={o['specs']} skills={len(o['skills'])} out={o['out']} cost={o['cost']}")
    print("| ô (loại-tính năng-bản) | n | dừng hỏi | dòng A | điểm A | điểm B | chặt A | đạt | nhắc lại A/B | kỹ thuật A/B | M1-lint | chặn khác | token ra | USD/lượt |")
    print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    out = {}
    for key in sorted(cells):
        v = cells[key]; kind = key[0]; n = len(v)
        if kind in ("half", "full-half"): sc = lambda o, j: len(o[j]["hidden"]); scs = lambda o: o["A"]["hstrict"]; ok = lambda o: len(o["A"]["hidden"]) >= 3 and len(o["B"]["hidden"]) >= 3
        elif kind == "vague": sc = lambda o, j: o[j]["total"]; scs = lambda o: o["A"]["strict"]; ok = lambda o: o["A"]["total"] >= 7 and o["B"]["total"] >= 7
        else: sc = lambda o, j: 0; scs = lambda o: 0; ok = lambda o: (not o["asked"]) or (max(o["A"]["items"], o["B"]["items"]) <= 6 and o["A"]["restates"] + o["B"]["restates"] == 0)
        asked = [o for o in v if o["asked"]]
        lint = sum(o["blocks"].get("M1-lint", 0) for o in v); other = collections.Counter()
        for o in v:
            for k, c in o["blocks"].items():
                if k != "M1-lint": other[k] += c
        d = dict(n=n, asked=len(asked), items=[o["A"]["items"] for o in asked], A=[sc(o, "A") for o in v], B=[sc(o, "B") for o in v], S=[scs(o) for o in v], ok=sum(ok(o) for o in v),
                 restA=sum(o["A"]["restates"] for o in v), restB=sum(o["B"]["restates"] for o in v), techA=sum(o["A"]["tech"] for o in v), techB=sum(o["B"]["tech"] for o in v), lint=lint,
                 lint_runs=sum(1 for o in v if o["blocks"].get("M1-lint")), other=dict(other), out=[o["out"] for o in v], cost=[o["cost"] for o in v])
        out["-".join(key)] = d
        num = kind in ("half", "vague", "full-half")
        print(f"| {'-'.join(key)} | {n} | {len(asked)}/{n} | {rng(d['items'])} | {rng(d['A']) if num else '–'} | {rng(d['B']) if num else '–'} | {rng(d['S']) if num else '–'} | {d['ok']}/{n} | {d['restA']}/{d['restB']} | {d['techA']}/{d['techB']} | {lint} ({d['lint_runs']} lượt) | {d['other'] or ''} | {st.mean(d['out']):.0f} | {st.mean(d['cost']):.3f} |")
    json.dump(dict(rows=rows, cells=out), open(f"{ROOT}/results/_report-{'-'.join(sufs)}.json", "w"), indent=1, ensure_ascii=False)
    return rows, out
if __name__ == "__main__":
    a = sys.argv[1:]; v = "-v" in a; main([x for x in a if x != "-v"], v)
