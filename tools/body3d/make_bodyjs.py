"""Turns tools/body3d/traced.json (from trace.py) into src/body.js for build.py.
Pipeline: render.html + rend.js render ID maps of the BodyParts3D/Z-Anatomy model (anatomy.glb, skeleton.glb from
github.com/JohanBellander/BodyExplorer public/) -> trace.py traces each muscle with potrace -> this script."""
import json,re,os
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(os.path.dirname(here))
r=json.load(open(os.path.join(here,'traced.json')))
def nums(d):
    v=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',d)];return list(zip(v[0::2],v[1::2]))
def bbox(pts):
    xs=[p[0] for p in pts];ys=[p[1] for p in pts];return min(xs),min(ys),max(xs),max(ys)
def f(v):return ('%.1f'%v).rstrip('0').rstrip('.')
def crop(d):
    pts=nums(d);left=[p for p in pts if p[0]<100] or pts
    x0,y0,x1,y1=bbox(left)
    if x1>95: x0,y0,x1,y1=bbox(pts)
    sz=max(x1-x0,y1-y0)*1.45;sz=max(sz,44);cx=(x0+x1)/2;cy=(y0+y1)/2
    return f"{f(cx-sz/2)} {f(cy-sz/2)} {f(sz)} {f(sz)}"
ORDER=["traps","front delts","side delts","rear delts","chest","upper back","lats","lower back","biceps","triceps","forearms","obliques","abs","hip flexors","glutes","adductors","quads","hamstrings","calves"]
def lst(v):
    mus=r[v]['mus'];return '['+',\n'.join(f'["{k}","{mus[k]}"]' for k in ORDER if k in mus)+']'
def sil(v):return f'<path d="{r[v]["sil"]}"/>'+(f'<g class="nx"><path d="{r[v]["mus"]["nx"]}"/></g>' if "nx" in r[v]["mus"] else '')
BACKPREF={"traps","triceps","calves","upper back","lats","lower back","glutes","hamstrings","rear delts"}
mico={}
for k in ORDER:
    v="back" if (k in BACKPREF and k in r["back"]["mus"]) or k not in r["front"]["mus"] else "front"
    mico[k]=[v,crop(r[v]["mus"][k])]
ab=bbox(nums(r["front"]["mus"]["abs"]))
mico["deep core"]=["front",crop(r["front"]["mus"]["abs"])]
cx,cy=(ab[0]+ab[2])/2,(ab[1]+ab[3])/2;rx,ry=(ab[2]-ab[0])*0.32,(ab[3]-ab[1])*0.42
src=f"const BSIL={{front:`{sil('front')}`,back:`{sil('back')}`}};\n\nconst BM={{front:{lst('front')},\nback:{lst('back')}}};\n"
src+='\nconst MICO={'+','.join(f'"{k}":["{a}","{b}"]' for k,(a,b) in mico.items())+'};\n'
src+=f'//DC cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}"\n//VB 14 0 172 400\n'
open(os.path.join(root,'src','body.js'),'w').write(src);print(len(src),src[-200:])
