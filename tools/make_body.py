"""Builds src/body.js (silhouette, muscle paths, icon crops) from tools/body_shapes.py.
Shapes are traced in a 1036x1324 reference frame (centre X=732) and mapped to the app's 0-200 x 0-400 frame."""
import re,os,sys
sys.path.insert(0,os.path.dirname(__file__))
from body_shapes import OUT,FRONT,BACK,DC
S=0.462
def tx(x,y):return (100+(x-732)*S,4+(y-272)*S)
def f(v):return ('%.1f'%v).rstrip('0').rstrip('.')
def P(p):return f(tx(*p)[0])+' '+f(tx(*p)[1])
def outline():
    segs=OUT[1:];d='M'+P(OUT[0][0])
    for s in segs:d+=' C'+' '.join(P(p) for p in s)
    starts=[OUT[0][0]]+[s[2] for s in segs[:-1]]
    m=lambda p:(2*732-p[0],p[1])
    for st,s in reversed(list(zip(starts,segs))):d+=' C'+' '.join(P(m(p)) for p in (s[1],s[0],st))
    return d+'Z'
def tp(d):return re.sub(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',lambda m:P((float(m.group(1)),float(m.group(2)))).replace(' ',','),d).replace(' ','')
def tp(d):
    out=re.sub(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',lambda m:P((float(m.group(1)),float(m.group(2)))),d)
    return re.sub(r'\s*([MCLZ])\s*',r'\1',out).strip()
def bbox(d):
    pts=[tx(float(a),float(b)) for a,b in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',d)]
    xs=[p[0] for p in pts];ys=[p[1] for p in pts];return min(xs),min(ys),max(xs),max(ys)
def crop(d):
    x0,y0,x1,y1=bbox(d)
    if x1>92: x0=min(x0,200-x1);x1=200-x0
    sz=max(x1-x0,y1-y0)*1.7;sz=max(sz,84);cx=(x0+x1)/2;cy=(y0+y1)/2
    return f"{f(cx-sz/2)} {f(cy-sz/2)} {f(sz)} {f(sz)}"
def js_list(M):return '[\n'+',\n'.join(f'["{k}","{tp(v)}"]' for k,v in M.items())+']'
cx,cy=tx(DC[0],DC[1]);rx,ry=DC[2]*S,DC[3]*S
mico={}
for k,v in FRONT.items():mico[k]=["front",crop(v)]
for k,v in BACK.items():
    if k not in mico or k in("traps","triceps","calves"):mico[k]=["back",crop(v)]
mico["deep core"]=["front",crop(FRONT["abs"])]
mico["side delts"]=["front",crop(FRONT["side delts"])]
src=f'''const BSIL=`<path d="{outline()}"/>`;

const BM={{front:{js_list(FRONT)},
back:{js_list(BACK)}}};
'''
mic='const MICO={'+','.join(f'"{k}":["{a}","{b}"]' for k,(a,b) in mico.items())+'};'
dc=f'cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}"'
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
open(os.path.join(root,'src','body.js'),'w').write(src+'\n'+mic+'\n//DC '+dc+'\n')
print(dc)
