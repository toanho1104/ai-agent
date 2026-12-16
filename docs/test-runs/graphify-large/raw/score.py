import json,re,glob,os
def final(f):
    ev=[json.loads(l) for l in open(f)]
    return [e for e in ev if e['type']=='result'][-1]['result']
# T2 truth
T2={'utils.ts':[328],'animatedTrail.ts':[212],'clients.ts':[87,97],'App.text.ts':[332,1198],'App.tsx':[2176],'ConvertElementTypePopup.tsx':[266],
 'ElementCanvasButtons.tsx':[23],'UnlockPopup.tsx':[55],'Hyperlink.tsx':[421,511],'ExampleApp.tsx':[428,499,580],'arrowBinding.test.tsx':[285,292,386,390,426,430,469,473],'utils-intro.md':[265]}
T2extra={'utils-intro.md':range(262,282),'index.tsx':[474]}  # acceptable non-call refs
def refs(text):
    out=set()
    # find file mentions followed by :N or :N-M, then continuation ", :N" / "`:N`" lists
    for m in re.finditer(r'([\w.\-]+\.(?:tsx?|md))`?((?::\d+(?:[-–]\d+)?(?:`?,? ?(?:and )?`?)?)+)',text):
        f=m.group(1)
        for a,b in re.findall(r':(\d+)(?:[-–](\d+))?',m.group(2)):
            out.add((f,int(a),int(b or a)))
    return out
def t2(path):
    r=refs(final(path)); hit=set(); tp=0; fp=[]
    for f,a,b in r:
        ok=False
        for tl in T2.get(f,[]):
            if a<=tl<=b: hit.add((f,tl)); ok=True
        if f in T2extra and any(a<=x<=b for x in T2extra[f]): ok=True
        if not ok: fp.append((f,a,b))
    total=sum(len(v) for v in T2.values())
    return len(hit),total,fp
if __name__=='__main__':
    for p in sorted(glob.glob('out/*-T2-*.jsonl')): print(os.path.basename(p),t2(p))
