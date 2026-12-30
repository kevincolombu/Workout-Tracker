// ===== Combined History: strain, body map, recovery and sessions on one tab =====
// Replaces the old History map (which counted sets), the Strain tab and the Insights muscle balance card.
// Injected by build.py after split.js. One period drives everything: S.hw 0 = last 7 days, -1 = last full week, and so on;
// S.hday (a day key) narrows it to one day.

// Bodyweight moves have no kilos, so they would score zero and their muscles would look untouched. They count as BWKG.
const BWKG=10;
S.hw=0;S.hall=false;
const dKey=t=>{const d=new Date(t);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
const day0=(t,n=0)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+n);return d.getTime()};
const hSets=i=>Object.keys(i.done||{}).length;
const hStrain=s=>{const ef=+s.effort||6,mus={};let tot=0;
  (s.items||[]).forEach(i=>{const e=exFor(i.ex);Object.values(i.done||{}).forEach(d=>{const v=setKg(i,num(d.load)?d:{...d,load:BWKG})*ef/1000;tot+=v;(e.m1||[]).forEach(m=>mus[m]=(mus[m]||0)+v);(e.m2||[]).forEach(m=>mus[m]=(mus[m]||0)+v/2)})});
  return{tot,mus}};
const hSum=(from,n)=>{const ks=Array.from({length:n},(_,j)=>day0(from,j)),idx={};ks.forEach((t,j)=>idx[dKey(t)]=j);
  const l=sesList().filter(([,s])=>idx[dKey(s.start)]!=null),days=ks.map(t=>({t,v:0,est:false,n:0})),mus={},ex={};let tot=0,est=0,min=0;
  l.forEach(([,s])=>{const r=hStrain(s),d=days[idx[dKey(s.start)]];tot+=r.tot;min+=sMin(s);d.v+=r.tot;d.n++;if(!s.effort){est++;d.est=true}
    Object.entries(r.mus).forEach(([m,v])=>mus[m]=(mus[m]||0)+v);
    (s.items||[]).forEach(i=>{if(!hSets(i))return;const e=exFor(i.ex);(e.m1||[]).forEach(m=>(ex[m]=ex[m]||new Set()).add(e.name||i.name))})});
  return{l,days,mus,ex,tot,est,min}};
const hFrom=k=>k===0?day0(Date.now(),-6):wkOf(weekStart()+k*WK+3*3600000);
const hMin=()=>{const a=sesList();if(!a.length)return 0;const f=wkOf(a[a.length-1][1].start);let k=0;while(k>-520&&hFrom(k-1)>=f)k--;return k};
const lastAny=()=>{const o={};sesList().forEach(([,s])=>(s.items||[]).forEach(i=>{if(!hSets(i))return;const e=exFor(i.ex);[...(e.m1||[]),...(e.m2||[])].forEach(m=>{if(!o[m])o[m]=s.start})}));return o};
const agoD=t=>Math.round((day0(Date.now())-day0(t))/DAY);
const agoT=t=>{const d=agoD(t);return d<=0?"today":d===1?"yesterday":d+" days ago"};
const dm=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});
const chev=p=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${p}"/></svg>`;

const hStrip=all=>{const td=new Date(day0(Date.now())),first=new Date(day0(all.length?all[all.length-1][1].start:td)),nd=Math.max(60,Math.round((td-first)/DAY)+14),cnt={};
  all.forEach(([,s])=>{const k=dKey(s.start);cnt[k]=(cnt[k]||0)+1});const days=Array.from({length:nd},(_,j)=>new Date(day0(td,j-nd+1)));
  const f=hFrom(S.hw),inP=new Set(Array.from({length:7},(_,j)=>dKey(day0(f,j))));
  return `<div class="htl" id="htl">${days.map((d,j)=>{const k=dKey(d),n=cnt[k]||0;return `<button class="hd ${n?"did":""} ${S.hday===k?"sel":""} ${inP.has(k)?"inp":""} ${k===dKey(td)?"tod":""}" ${n?`data-a="hday" data-k="${k}" data-t="${+d}"`:"disabled"} aria-label="${esc(d.toDateString())}${n?`, ${n} session${n>1?"s":""}`:""}"><span class="hm">${d.getDate()===1||!j?d.toLocaleDateString(undefined,{month:"short"}):""}</span><i></i><b>${d.getDate()}</b><span>${d.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2)}</span></button>`}).join("")}</div>`};

const hCard=([id,s],tot)=>{const o=S.open["h"+id],sk="h"+id,r=hStrain(s),pc=tot?Math.round(r.tot/tot*100):0;
  const bits=[gymTxt(s),s.pre?.stretch?.done?"stretched":"",s.pre?.warm?.done?"treadmill "+tmTxt(s.pre.warm):"",s.pre?.steam?.done?`steam room ${s.pre.steam.min} min`:"",s.rest?Math.round(s.rest/60000)+" min rest":""].filter(Boolean);
  return `<div class="sww hsw"><div class="swa"><button class="rm" data-a="hdel" data-id="${esc(id)}">Delete</button></div><div class="card hcard" data-sw="${esc(sk)}" data-sww="96"${S.swiped===sk?' style="transform:translateX(-96px)"':""}>
  <button class="hct" data-a="hopen" data-id="${esc(id)}" aria-expanded="${!!o}"><span class="t"><strong>${esc(s.name)}</strong><small>${esc(fmtD(s.start))} · ${sMin(s)} min · ${Math.round(vol(s)).toLocaleString()} kg${s.effort?` · effort ${s.effort}`:""}${wLoss(s.weigh)!=null?` · ${esc(wTxt(s.weigh))}`:""}</small></span><span class="hsv"><b class="dot">${pts(r.tot)}</b><small>strain</small></span></button>
  ${tot?`<div class="hsb" role="img" aria-label="${pc}% of the strain shown above"><i class="${s.effort?"":"est"}" style="width:${pc}%"></i></div>`:""}
  ${s.effort?"":`<button class="hef" data-a="hedit" data-id="${esc(id)}"><span>Estimated at effort 6</span><b>Add your score</b></button>`}
  ${o?`${bits.length?`<p class="sm mute" style="margin:10px 0 0">${esc(cap(bits.join(" · ")))}</p>`:""}<div class="scroll"><table class="hx" style="border-collapse:collapse;width:100%;margin-top:8px"><tbody>${(s.items||[]).map(i=>`<tr><td>${esc(exFor(i.ex).name||i.name)}</td>${Array.from({length:s.rounds},(_,q)=>{const d=(i.done||{})[q+1];return `<td class="${d&&(d.load!==i.plan.load||d.amount!==i.plan.amount)?"ov":""}">${d?esc(d.load||"BW")+"×"+esc(d.amount):"–"}</td>`}).join("")}</tr>`).join("")}</tbody></table></div>
  ${s.weigh?`<div class="hw">${["pre","post","steam"].map(k=>s.weigh[k]?.kg||s.weigh[k]?.photo?`<figure>${s.weigh[k].photo?`<img src="${esc(s.weigh[k].photo)}" alt="Scales ${k==="pre"?"before":k==="post"?"after":"after the steam room"}">`:""}<figcaption>${k==="pre"?"Before":k==="post"?"After":"After steam"} · ${s.weigh[k].kg?esc(s.weigh[k].kg)+" kg":"–"}</figcaption></figure>`:"").join("")}</div>${steamTxt(s.weigh)?`<p class="sm mute" style="margin:8px 0 0">${esc(steamTxt(s.weigh))}</p>`:""}`:""}
  ${s.pre?.warm?.photo?`<div class="hw"><figure><img src="${esc(s.pre.warm.photo)}" alt="Treadmill console"><figcaption>Treadmill · ${esc(tmTxt(s.pre.warm))}</figcaption></figure></div>`:""}${s.notes?`<p class="hnote">“${esc(s.notes)}”</p>`:""}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sm" data-a="hedit" data-id="${esc(id)}">Edit stats</button><button class="btn d sm" data-a="hdel" data-id="${esc(id)}">Delete session</button></div>`:""}</div></div>`};

const hDue=w=>{const la=lastAny(),mx=Math.max(...Object.values(w.mus),0),low=ALLM.filter(m=>!(w.mus[m]>mx*.1)).map(m=>({m,d:la[m]?agoD(la[m]):null})).sort((a,b)=>(b.d??999)-(a.d??999));
  const sum=l=>l.reduce((t,m)=>t+(w.mus[m]||0),0),push=sum(["chest","front delts","triceps"]),pull=sum(["lats","upper back","rear delts","biceps"]),fr=sum(["quads","abs","hip flexors"]),bk=sum(["glutes","hamstrings","lower back"]),fl=[];
  if(w.l.length>1){if(push/(pull||1)>1.5)fl.push(`Pushing is ${Math.round(push/(pull||1)*10)/10}× your pulling. Add rows or high pulls.`);if(fr/(bk||1)>1.6)fl.push(`The front of your body got ${Math.round(fr/(bk||1)*10)/10}× the back. Swings and deadlifts even it out.`)}
  if(!low.length&&!fl.length)return "";
  const groups=[...new Set(low.map(x=>MUS.find(g=>g[1].includes(x.m))[0]))].slice(0,3);
  return `<h3 class="sh3">Due some work</h3><div class="card hdue">${low.slice(0,4).map(x=>{const e=exForMus(x.m)[0];return `<div class="hdr">${micon(x.m,36)}<span class="t"><strong>${esc(cap(x.m))}</strong><small>${x.d==null?"Not worked yet":w.mus[x.m]?"Only lightly worked":"Last worked "+x.d+" days ago"}</small></span>${e?`<button class="nch" data-a="einfo" data-id="${esc(e[0])}">${esc(e[1].name.replace(/^(Kettlebell|Single-arm Kettlebell|Weighted) /,""))}</button>`:""}</div>`}).join("")}
  ${fl.map(f=>`<p class="flagp">${esc(f)}</p>`).join("")}${groups.length?`<button class="btn p" style="width:100%;margin-top:12px" data-a="balgo" data-g="${esc(groups.join("|"))}">Build a session for ${esc(groups.join(" + ").toLowerCase())}</button>`:""}</div>`};

const vHist=()=>{const all=sesList();
  if(!all.length)return `<div class="bar"><h2>Training <em>history</em></h2></div><div class="empty">No sessions logged yet. Finish a routine and your strain, muscles and sessions show here.</div>`;
  const lo=hMin();S.hw=Math.max(lo,Math.min(0,S.hw));
  if(S.hday&&!all.some(([,s])=>dKey(s.start)===S.hday))S.hday=""; // its last session was deleted or moved
  const from=hFrom(S.hw),w=hSum(from,7),now=S.hw===0,dj=S.hday?w.days.findIndex(d=>dKey(d.t)===S.hday):-1,D=dj>=0?w.days[dj]:null,v=D?hSum(D.t,1):w;
  const pf=S.hw===0?day0(from,-7):hFrom(S.hw-1),full=pf>=day0(all[all.length-1][1].start),pw=full?hSum(pf,7):null,pc=pw&&pw.tot?Math.round((w.tot-pw.tot)/pw.tot*100):null;
  const rows=Object.entries(v.mus).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]),mx=rows[0]?.[1]||1,heat=Object.fromEntries(rows),dmx=Math.max(...w.days.map(d=>d.v),.001),la=lastAny();
  const fresh=ALLM.filter(m=>!(v.mus[m]>0)),ds=agoD(all[0][1].start),shown=S.hall?rows:rows.slice(0,4);
  S.hheat={mus:v.mus,mx,lab:D?"that day":now?"in the last 7 days":"that week"};
  const dl=D?new Date(D.t).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}):"";
  const ses=`<div class="hsh" id="hses"><h3 class="sh3">${D?"Sessions that day":"Sessions"}</h3><span class="sm mute">${D?"":`${v.l.length} ${now?"in 7 days":"that week"}`}</span></div>${v.l.map(x=>hCard(x,D&&v.l.length<2?0:v.tot)).join("")||`<div class="empty">No sessions in ${now?"the last 7 days":"that week"}.</div>`}`;
  return `<div class="bar"><h2>Training <em>history</em></h2><span class="sm mute">${all.length} session${all.length===1?"":"s"}</span></div>${hStrip(all)}
  <div class="swk"><button class="cbtn" data-a="hwk" data-d="-1" aria-label="Earlier week" ${S.hw<=lo?"disabled":""}>${chev("M15 5l-7 7 7 7")}</button><div><b>${now?"Last 7 days":S.hw===-1?"Last full week":"Week"}</b><small>${esc(dm(from))} – ${esc(dm(day0(from,6)))}</small></div><button class="cbtn" data-a="hwk" data-d="1" aria-label="Later week" ${now?"disabled":""}>${chev("M9 5l7 7-7 7")}</button></div>
  <div class="card stc2 hst"><div class="sth"><div><small>${D?esc(dl):"Strain"}</small><b class="dot">${pts(v.tot)}</b></div><div class="r">${D?`<button class="btn sm" data-a="hday" data-k="">Show all 7 days</button>`:pc!=null?`<span class="${pc>=0?"up":"dn"}">${pc>=0?"+":""}${pc}%</span><small>on the ${now?"7 days":"week"} before</small>`:`<small>${v.l.length} session${v.l.length===1?"":"s"}<br>${Math.floor(v.min/60)?Math.floor(v.min/60)+" h ":""}${v.min%60} min</small>`}</div></div>
  <div class="hbs">${w.days.map((d,j)=>{const wd=new Date(d.t),td=dKey(d.t)===dKey(Date.now());return `<button ${d.n?`data-a="hday" data-k="${dKey(d.t)}" data-t="${d.t}"`:"disabled"} class="${j===dj?"sel":D?"off":""}" aria-pressed="${j===dj}" aria-label="${esc(wd.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}))}, ${d.n?"strain "+pts(d.v)+(d.est?", estimated":""):"no session"}"><em>${d.n?pts(d.v):""}</em><i class="${d.n?"on":""} ${d.est?"est":""}" style="height:${d.n?Math.max(8,d.v/dmx*72):4}px"></i><span>${td?"Today":wd.toLocaleDateString(undefined,{weekday:"short"})}</span></button>`}).join("")}</div>
  ${v.est?`<p class="hest"><i></i>${D?"No effort score that day, so it counts as 6 out of 10":`Striped = no effort score, counted as 6 out of 10`}</p>`:""}</div>
  ${D?ses:""}
  ${rows.length?`<div class="card mhv strn">${now&&!D?`<div class="mhs"><div><b class="dot">${ds}</b><span>Day${ds===1?"":"s"} since your<br>last workout</span></div><div><b class="dot">${fresh.length}</b><span>Fresh muscle<br>groups</span></div></div>`:""}${bodyMap({},{heat,ctx:"heat"})}</div>
  <h3 class="sh3">Most strained</h3>${shown.map(([m,x])=>`<div class="srow2">${micon(m,34)}<span class="sn">${esc(cap(m))}<small>${now&&!D&&la[m]?`Last worked ${agoT(la[m])}`:esc([...(v.ex[m]||[])].slice(0,2).join(", ")||"Supporting muscle")}</small><span class="hmb"><i style="width:${Math.max(2,x/mx*100)}%"></i></span></span><b class="dot">${pts(x)}</b></div>`).join("")}
  ${rows.length>4?`<button class="btn hmore" data-a="hall">${S.hall?"Show top 4":`Show all ${rows.length} muscles`}</button>`:""}`:""}
  ${now&&!D&&rows.length?hDue(w):!D&&fresh.length&&rows.length?`<div class="slow">Not worked: <b>${esc(cap(fresh.join(", ")))}</b></div>`:""}
  ${D?"":ses}
  <details class="hhow"><summary>How strain is worked out</summary><p>Kilos moved × your 1–10 effort score ÷ 1,000. Main muscles get all of it, “also works” muscles get half. Carries count 10 m as one rep and holds count 3 seconds. Bodyweight moves count as ${BWKG} kg.</p></details>`};

const hKeep=f=>{const x=document.getElementById("htl")?.scrollLeft;f();draw();const n=document.getElementById("htl");if(n&&x!=null)n.scrollLeft=x};
const mtap0=acts.mtap;
Object.assign(acts,{
  hwk:d=>{S.hday="";S.hall=false;S.hw+=+d.d;draw();const t=document.getElementById("htl"),e=t&&[...t.querySelectorAll(".inp")].pop();if(e)t.scrollLeft=e.offsetLeft-t.clientWidth+e.offsetWidth+24},
  hall:()=>{const y=scrollY;S.hall=!S.hall;draw();scrollTo(0,y)},
  // a day picked in the strip moves the view to the period that holds it
  hday:d=>hKeep(()=>{const k=d.k&&S.hday!==d.k?d.k:"";S.hday=k;S.hall=false;if(k&&d.t){const t=+d.t;if(!(t>=hFrom(S.hw)&&t<day0(hFrom(S.hw),7))){let w=0;while(w>-520&&t<hFrom(w))w--;S.hw=w}}}),
  mtap:(d,ev)=>{mtap0(d,ev);const bm=ev?.target?.closest?.(".strn .bm"),t=bm&&bm.querySelector(".mtn");if(!t||!S.hheat)return;const v=S.hheat.mus[d.m]||0,la=lastAny()[d.m];
    t.innerHTML=`<b>${esc(cap(d.m))}</b> · ${v?`strain ${pts(v)} ${esc(S.hheat.lab)}`:`not worked ${esc(S.hheat.lab)}`}${la?` · last worked ${agoT(la)}`:""}`},
});

(()=>{const c=document.createElement("style");c.textContent=`
.hd.inp::after{content:"";position:absolute;left:0;right:0;bottom:-5px;height:2px;background:var(--act)}
.hst .r .up,.hst .r .dn{font-size:20px;display:block}.hst .r small{line-height:1.4}
.hbs{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:10px}
.hbs button{all:unset;box-sizing:border-box;height:122px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:5px;cursor:pointer;border-radius:12px;padding-bottom:4px}
.hbs button:disabled{cursor:default}.hbs button:focus-visible{outline:2px solid #fff}
.hbs em{font-style:normal;font-size:13px;color:var(--ink)}
.hbs i{width:min(30px,80%);border-radius:7px;background:rgba(255,255,255,.16)}.hbs i.on{background:#D83036}
.hbs i.est,.hsb i.est,.hest i{background:repeating-linear-gradient(135deg,#D83036 0 4px,#7d2226 4px 8px)}
.hbs span{font-size:12px;color:var(--mute)}.hbs .sel span{color:#fff;font-weight:600}.hbs .off i,.hbs .off em{opacity:.35}
.strn .bm.heat .hk i{background:linear-gradient(90deg,#c9c6c7 0 14%,#e88a8d 14%,#8e1218)}
.hest{display:flex;align-items:center;gap:8px;margin:12px 0 0;font-size:13px;color:var(--mute)}.hest i{flex:none;width:14px;height:14px;border-radius:4px}
.hmb{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.1);margin-top:6px}.hmb i{display:block;height:100%;border-radius:2px;background:#e8605a}
.srow2 .sn small{font-size:13px}.hmore{width:100%;margin:2px 0 4px}
.hdue .hdr{display:flex;align-items:center;gap:10px;padding:7px 0}.hdr .t{flex:1;min-width:0}.hdr strong{font-weight:500;display:block}.hdr small{font-size:13px;color:var(--mute)}
.hdr .nch{max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;min-height:40px}
.hsh{display:flex;justify-content:space-between;align-items:baseline;scroll-margin-top:16px}
.hct{all:unset;box-sizing:border-box;width:100%;display:flex;gap:12px;align-items:center;cursor:pointer}.hct:focus-visible{outline:2px solid #fff;border-radius:10px}
.hct .t{flex:1;min-width:0}.hct strong{display:block;font-size:18px;font-weight:500}.hct small{display:block;font-size:13px;color:var(--mute);line-height:1.45}
.hsv{text-align:right}.hsv b{font-size:28px;line-height:1}
.hsb{height:6px;border-radius:3px;background:rgba(255,255,255,.1);margin-top:12px;overflow:hidden}.hsb i{display:block;height:100%;border-radius:3px;background:#D83036}
.hef{all:unset;box-sizing:border-box;width:100%;display:flex;justify-content:space-between;align-items:center;min-height:44px;margin:6px 0 -8px;font-size:13px;color:var(--mute);cursor:pointer}.hef b{color:#ffb3b5;font-weight:500}
.hhow{margin:18px 2px 0;font-size:13px;color:var(--mute)}.hhow summary{min-height:44px;display:flex;align-items:center;cursor:pointer}.hhow p{margin:0;line-height:1.5}
`;document.head.appendChild(c)})();
