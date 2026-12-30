"""Golden test (T5.2): compare a generated scene with a reference scene.
Checks room proportions (scale-free), object category coverage, and that every object cites real evidence."""
import json,sys,math
g,r=(json.load(open(f)) for f in sys.argv[1:3])
area=lambda p:abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))/2
ga={x["id"]:area(x["poly"]) for x in g["rooms"]};ra={x["id"]:area(x["poly"]) for x in r["rooms"]}
k=math.sqrt(sum(ga.values())/sum(ra.values()));ok=True;print(f"overall linear scale vs reference: {k:.3f}")
for i in ra:
    e=(math.sqrt(ga.get(i,0))/math.sqrt(ra[i])/k-1)*100 if i in ga else float('nan');good=abs(e)<=10;ok&=good
    print(f"  {'✓' if good else '✗'} {i:8s} proportion error {e:+.1f}%")
ev={s["id"] for s in g["sources"] if s["kind"] in("photo","pano","video-frame","person")}
cats=lambda s:{o["type"] for o in s["objects"] if o["type"]!="box"}
cov=len(cats(g)&cats(r))/len(cats(r));ok&=cov>=.8;print(f"  {'✓' if cov>=.8 else '✗'} categories covered {cov:.0%} ({len(cats(g)&cats(r))}/{len(cats(r))})")
bad=[o["id"] for o in g["objects"] if not set(o["prov"]["src"])&ev];ok&=not bad
print(f"  {'✓' if not bad else '✗'} objects citing a photo, 360 or the person: {len(g['objects'])-len(bad)}/{len(g['objects'])}"+(f" missing: {bad}" if bad else ""))
print("PASS" if ok else "FAIL");sys.exit(0 if ok else 1)
