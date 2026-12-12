import json,sys,time,numpy as np;sys.path.insert(0,'/tmp/r3');from cats import cat
from PIL import Image
from scipy import ndimage as nd
import potrace
m=json.load(open('meta.json'));ids=m['ids'];W,H=m['W'],m['H']
S=390/(H-40)
def T(p,y=None):
    x,y=(p.x,p.y) if y is None else (p,y)
    return (100+(x-W/2)*S, 4+(y-20)*S)
OURS=["traps","front delts","side delts","rear delts","chest","biceps","triceps","forearms","lats","upper back","lower back","abs","obliques","hip flexors","glutes","quads","adductors","hamstrings","calves"]
NEUTRAL={"neck","other"}
def load(k):
    a=np.array(Image.open(k+'.png').convert('RGB')).astype(np.int32);return a[...,0]+a[...,1]*256,a[...,2]
def disk(r):
    y,x=np.ogrid[-r:r+1,-r:r+1];return x*x+y*y<=r*r
def fmt(v):return ('%.1f'%v).rstrip('0').rstrip('.')
def trace(mask,turd=60):
    bm=potrace.Bitmap(~mask);pl=bm.trace(turdsize=turd,turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,alphamax=1.0,opticurve=True,opttolerance=0.4)
    d=[]
    for c in pl:
        x,y=T(c.start_point);d.append(f"M{fmt(x)} {fmt(y)}")
        for s in c.segments:
            if s.is_corner:
                p1=T(s.c);p2=T(s.end_point);d.append(f"L{fmt(p1[0])} {fmt(p1[1])}L{fmt(p2[0])} {fmt(p2[1])}")
            else:
                a=T(s.c1);b=T(s.c2);e=T(s.end_point);d.append(f"C{fmt(a[0])} {fmt(a[1])} {fmt(b[0])} {fmt(b[1])} {fmt(e[0])} {fmt(e[1])}")
        d.append("Z")
    return "".join(d)
res={}
for view,B,take in [("front","frontB",{"abs"}),("back","backB",set())]:
    t0=time.time()
    idA,blA=load(view);idB,blB=load(B)
    catA=np.array(["bg"]+[cat(n) for n in ids],dtype=object)
    # composite
    cb=np.zeros(idB.shape,bool)
    for i in np.unique(idB[blB==1]):
        if cat(ids[i-1]) in take: cb|=(idB==i)&(blB==1)
    idm=np.where(cb,idB,np.where(blA==1,idA,0))
    # silhouette
    sil=blA>0
    sil=nd.binary_closing(sil,disk(5),iterations=1);sil=nd.binary_fill_holes(sil);sil=nd.binary_opening(sil,disk(2))
    lab,n=nd.label(sil);sz=nd.sum(sil,lab,range(1,n+1));sil=lab==(1+int(np.argmax(sz)))
    sil=nd.binary_fill_holes(sil)
    out={"sil":trace(sil,200)}
    keepcat=np.array([False]+[(cat(n) in OURS or cat(n) in NEUTRAL) for n in ids])
    idk=np.where(keepcat[idm],idm,0)
    # clean the composited lower back / abs: drop specks
    # fill thin gaps (sternum, bones, deep bits) with the nearest muscle so only fine lines remain
    dist,(iy,ix)=nd.distance_transform_edt(idk==0,return_indices=True)
    blockcat=np.array([False]+[cat(n) in ("hands","feet","face") for n in ids])
    blocked=nd.binary_dilation(blockcat[idm]&(blA==1),disk(3))
    yy0=np.arange(idk.shape[0])[:,None]<0.5*H
    fill=(idk==0)&sil&~blocked&((dist<=5)|((dist<=16)&yy0&(blA!=1)))
    idk=np.where(fill,idk[iy,ix],idk)
    idm=idk
    groups={}
    if view=="back":
        catAi=np.array(["bg"]+[cat(n) for n in ids],dtype=object)
        cB=catAi[idB]; cA=catAi[idA]
        yy=np.arange(idB.shape[0])[:,None]*np.ones((1,idB.shape[1]),bool)
        lb=(blB==1)&(cB=="lower back")&np.isin(cA,["lats","lower back"])&(blA==1)&(yy>0.30*H)
        lb=nd.binary_closing(lb,disk(6));lb=nd.binary_opening(lb,disk(7));lb&=sil
        lab,n=nd.label(lb)
        if n:
            sz=nd.sum(lb,lab,range(1,n+1));lb=np.isin(lab,[j+1 for j,s_ in enumerate(sz) if s_>3000])
        lb=(nd.gaussian_filter(lb.astype(float),9)>0.5)&sil
        cxp=W//2;lb[:,cxp-4:cxp+4]=False
        idm=np.where(lb,0,idm)
        groups["lower back"]=[trace(lb)]
    for i in np.unique(idm[idm>0]):
        c=cat(ids[i-1]);
        if c not in OURS and c not in NEUTRAL:continue
        mk=(idm==i)&sil
        mk=nd.binary_opening(mk,disk(3 if c in ('lower back','abs') else 2))
        if mk.sum()<250:continue
        lab,n=nd.label(mk)
        if n>1:
            sz=nd.sum(mk,lab,range(1,n+1));keep=[j+1 for j,s in enumerate(sz) if s>=250];mk=np.isin(lab,keep)
        if c=="abs":
            ys=np.where(mk.any(1))[0];y0,y1=ys.min(),ys.max()
            for f in (.2,.4,.6):
                yy=int(y0+(y1-y0)*f);mk[yy-4:yy+4,:]=False
        key="nx" if c in NEUTRAL else c
        groups.setdefault(key,[]).append(trace(mk))
    out["mus"]={k:"".join(v) for k,v in groups.items()}
    res[view]=out
    print(view,time.time()-t0,{k:len(v) for k,v in out["mus"].items()},len(out["sil"]))
json.dump(res,open('traced.json','w'))
