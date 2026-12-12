// ===== Web-app extras: progression nudges, insights (weekly summary, muscle balance, weigh-ins, swing tempo), rest cues =====
// Injected by build.py inside the page's main block, after `acts`, so it can use the page's helpers directly.

// ---- Progression: heavier bell or more reps ----
const EASY=6;
const prog=(id,load,amount,unit)=>{const hs=exHist(id);if(hs.length<2)return null;
  const e=exFor(id),L=num(load),tgt=num(amount)||12,u=unit||e.unit||"reps";
  const at=x=>x.full&&x.unit===u&&x.load>=L;
  const four=hs.length>=4&&hs.slice(0,4).every(x=>at(x)&&u==="reps"&&x.min>=Math.max(12,tgt));
  const two=hs.slice(0,2).every(x=>at(x)&&x.min>=tgt&&(+(S.ses[x.sid]?.effort)||99)<=EASY);
  if(!four&&!two)return null;
  const eq=String(e.equip||"kettlebell").toLowerCase(),bw=!L||/body/.test(eq);
  const to=bw||u!=="reps"?null:/kettle/.test(eq)?(KBW.find(w=>w>L)||null):Math.round((L+(/bar|plate/.test(eq)?5:2.5))*10)/10;
  const more=u==="reps"?tgt+2:u==="s"?tgt+10:u==="m"?tgt+10:null;
  return{to,reps:more,unit:u,why:two?"Every rep done and it felt easy two sessions running":"12+ reps on every round, 4 sessions running"}};
const nudgeHTML=(i,k)=>{const p=prog(i.ex,i.load,i.amount,i.unit);if(!p)return "";
  return `<div class="nudge"><span>↑ ${esc(p.why)}. Ready to progress:</span><div>${p.to?`<button class="hvyb" data-a="useh" data-k="${k}" data-w="${p.to}">Use ${p.to} kg</button>`:""}${p.reps?`<button class="hvyb" data-a="usereps" data-k="${k}" data-v="${p.reps}">${p.reps} ${esc(unitL(p.unit))}${i.perSide?" each side":""}</button>`:""}</div></div>`};
const progList=()=>{const seen={},out=[];rtList().forEach(([rid,r])=>(r.items||[]).forEach(it=>{if(seen[it.ex])return;seen[it.ex]=1;const e=exFor(it.ex);if(!e.name)return;const p=prog(it.ex,it.load,it.amount,it.unit||e.unit);if(p)out.push({id:it.ex,e,it,p})}));return out};

// ---- Week maths ----
const WK=7*DAY;
const wkOf=t=>{const d=new Date(t);const day=(d.getDay()+6)%7;d.setHours(0,0,0,0);d.setDate(d.getDate()-day);return d.getTime()};
const wkStats=from=>{const to=from+WK+3600000;const l=sesList().map(x=>x[1]).filter(s=>s.start>=from&&s.start<to&&wkOf(s.start)===from);const ef=l.map(s=>+s.effort).filter(Boolean);
  return{n:l.length,min:l.reduce((t,s)=>t+sMin(s),0),kg:Math.round(l.reduce((t,s)=>t+vol(s),0)),sets:l.reduce((t,s)=>t+(s.items||[]).reduce((x,i)=>x+Object.keys(i.done||{}).length,0),0),eff:ef.length?Math.round(ef.reduce((a,b)=>a+b,0)/ef.length*10)/10:null,days:new Set(l.map(s=>(new Date(s.start).getDay()+6)%7))}};
const prevWk=w=>wkOf(w-3*DAY);
const streaks=()=>{const all=sesList();if(!all.length)return{cur:0,best:0};const cw=weekStart(),first=wkOf(all[all.length-1][1].start);
  const hit=w=>wkStats(w).n>=4;let cur=hit(cw)?1:0;for(let w=prevWk(cw);w>=first;w=prevWk(w)){if(hit(w))cur++;else break}
  let best=0,run=0;for(let w=first;w<=cw;w=wkOf(w+8*DAY)){if(hit(w)){run++;best=Math.max(best,run)}else run=0}return{cur,best}};
const dlt=(a,b,unit)=>{if(!b)return a?`<i class="up">new</i>`:"";const p=Math.round((a-b)/b*100);return p===0?`<i>same</i>`:`<i class="${p>0?"up":"dn"}">${p>0?"▲":"▼"} ${Math.abs(p)}%</i>`};

const vWeek=()=>{const cw=weekStart(),lw=prevWk(cw),a=wkStats(cw),b=wkStats(lw),st=streaks();
  const td=(new Date().getDay()+6)%7,left=Math.max(0,5-Math.max(td,a.days.has(td)?td+1:td));
  const bars=[];for(let k=7,w=cw;k>=0;k--){bars.unshift(w);w=prevWk(w)}bars.splice(0,bars.length-8);
  const ns=bars.map(w=>wkStats(w));
  const msg=a.n>=4?"Target of 4 hit this week. Anything more is a bonus.":a.n+left>=4?`${4-a.n} more to hit 4 this week, ${left} weekday${left===1?"":"s"} left.`:`${a.n} so far. 4 isn't reachable on weekdays now, so make the next one count.`;
  return `<div class="card ins"><h3>This <em>week</em></h3><p class="sm mute" style="margin:4px 0 12px">${esc(msg)}</p>
  <div class="wkd">${["M","T","W","T","F","S","S"].map((l,j)=>`<span class="${a.days.has(j)?"on":""} ${j===td?"td":""} ${j>4?"we":""}"><i></i>${l}</span>`).join("")}</div>
  <div class="wkg">${[["Sessions",a.n,b.n,""],["Active min",a.min,b.min,""],["kg moved",a.kg,b.kg,""],["Sets",a.sets,b.sets,""]].map(([l,x,y])=>`<div><small>${l}</small><b class="dot">${x.toLocaleString()}</b>${dlt(x,y)}</div>`).join("")}</div>
  <p class="sm mute" style="margin:10px 0 0">Compared with last week${b.n?` (${b.n} session${b.n===1?"":"s"})`:""}.${a.eff!=null?` Average effort ${a.eff}/10${b.eff!=null?`, last week ${b.eff}`:""}.`:""}</p>
  <div class="wkst"><div><b class="dot">${st.cur}</b><span>Week streak<br>at 4+ sessions</span></div><div><b class="dot">${st.best}</b><span>Best<br>streak</span></div></div>
  <div class="wkb" role="img" aria-label="Sessions per week, last 8 weeks">${ns.map((x,j)=>`<div class="${x.n>=4?"hit":""} ${j===7?"cw":""}"><i style="height:${Math.min(1,x.n/5)*100}%"></i><span>${x.n}</span></div>`).join("")}<b style="bottom:${4/5*100}%"></b></div>
  <div class="dlab"><span>8 weeks ago</span><span>This week</span></div></div>`};

// ---- Muscle balance ----
const lastHit=()=>{const o={};sesList().forEach(([,s])=>(s.items||[]).forEach(i=>{if(!Object.keys(i.done||{}).length)return;(exFor(i.ex).m1||[]).forEach(m=>{if(!o[m])o[m]=s.start})}));return o};
const exForMus=m=>{const inR=new Set(rtList().flatMap(([,r])=>(r.items||[]).map(i=>i.ex)));return Object.entries(S.ex).filter(([,e])=>!/^Not identified/.test(e.how||"")&&(e.m1||[]).includes(m)).sort((a,b)=>(inR.has(b[0])-inR.has(a[0]))||((a[1].m1||[]).length-(b[1].m1||[]).length)).slice(0,2)};
const vBalance=()=>{const sc=musSince(Date.now()-14*DAY),lh=lastHit(),now=Date.now();const vals=ALLM.map(m=>sc[m]||0).filter(v=>v>0).sort((a,b)=>a-b);const med=vals.length?vals[Math.floor(vals.length/2)]:0;
  const low=ALLM.filter(m=>(sc[m]||0)<Math.max(1,med*.25)).map(m=>({m,v:sc[m]||0,d:lh[m]?Math.floor((now-lh[m])/DAY):null})).sort((a,b)=>(b.d??999)-(a.d??999)).slice(0,5);
  const sum=l=>l.reduce((t,m)=>t+(sc[m]||0),0),push=sum(["chest","front delts","triceps"]),pull=sum(["lats","upper back","rear delts","biceps"]),fr=sum(["quads","abs","hip flexors"]),bk=sum(["glutes","hamstrings","lower back"]);
  const flags=[];if(push+pull>=6){const r=push/(pull||1);if(r>1.5)flags.push(`Pushing ${Math.round(r*10)/10}× more than pulling. Add rows or high pulls.`);else if(pull/(push||1)>2.5)flags.push(`Lots of pulling, little pressing (${Math.round(pull)} vs ${Math.round(push)} sets). Fine for a kettlebell week, but add a press now and then.`)}
  if(fr+bk>=6&&fr/(bk||1)>1.6)flags.push("Front of the body is getting more than the back chain. Swings and deadlifts even it out.");
  const groups=[...new Set(low.map(x=>MUS.find(g=>g[1].includes(x.m))[0]))].filter(g=>g!=="Chest").slice(0,3);
  return `<div class="card ins"><h3>Muscle <em>balance</em></h3><p class="sm mute" style="margin:4px 0 12px">Last 14 days. Muscles well below your usual are flagged, with moves from your library that hit them.</p>
  ${!sesList().length?`<p class="mute">Log a few sessions and this fills in.</p>`:!low.length?`<p>Everything's had work in the last two weeks. Nicely balanced.</p>`:low.map(x=>{const ex=exForMus(x.m);return `<div class="mbal">${micon(x.m,40)}<div class="t"><b>${esc(cap(x.m))}</b><small>${x.v?Math.round(x.v*10)/10+" sets in 14 days":x.d==null?"Not worked yet":"Last worked "+x.d+" days ago"}</small>${ex.length?`<div class="mbx">${ex.map(([id,e])=>`<button class="nch" data-a="lquick" data-id="${esc(id)}">${esc(e.name)} ▸</button>`).join("")}</div>`:""}</div></div>`}).join("")}
  ${flags.map(f=>`<p class="flagp">${esc(f)}</p>`).join("")}
  ${low.length&&groups.length?`<button class="btn p" style="width:100%;margin-top:12px" data-a="balgo" data-g="${esc(groups.join("|"))}">Build a session for ${esc(groups.join(" + ").toLowerCase())}</button>`:""}</div>`};

// ---- Progress card ----
const vProg=()=>{const l=progList();if(!l.length)return `<div class="card ins"><h3>Ready to <em>progress</em></h3><p class="sm mute" style="margin:4px 0 0">When you finish every rep with an easy effort score (${EASY} or under) two sessions running, or hit 12+ reps four sessions running, the exercise shows up here with a heavier bell or more reps to try.</p></div>`;
  return `<div class="card ins"><h3>Ready to <em>progress</em></h3><p class="sm mute" style="margin:4px 0 10px">Update the routine so your next session starts there.</p>${l.map(({id,e,it,p})=>`<div class="pgr"><span class="xt2">${bell(it.load,e.equip)}</span><div class="t"><b>${esc(e.name)}</b><small>Now ${esc(loadTxt(it.load,it.n,e.equip))} × ${esc(it.amount)} · ${esc(p.why.toLowerCase())}</small><div class="mbx">${p.to?`<button class="nch on" data-a="progup" data-id="${esc(id)}" data-w="${p.to}">${p.to} kg</button>`:""}${p.reps?`<button class="nch" data-a="progup" data-id="${esc(id)}" data-r="${p.reps}">${p.reps} ${esc(unitL(p.unit))}</button>`:""}</div></div></div>`).join("")}</div>`};

// ---- Weigh-ins ----
const vWeigh=()=>{const l=sesList().map(x=>x[1]).filter(s=>s.weigh&&(s.weigh.pre?.kg||s.weigh.post?.kg));
  if(!l.length)return `<div class="card ins"><h3>Weigh-<em>ins</em></h3><p class="sm mute" style="margin:4px 0 0">Weigh in before and after a session (it's the first and last step) to see sweat loss and your weight trend here.</p></div>`;
  const ls=l.map(s=>wLoss(s.weigh)).filter(x=>x!=null&&x>0),avg=ls.length?Math.round(ls.reduce((a,b)=>a+b,0)/ls.length*10)/10:null;
  const pts=l.slice(0,16).reverse().map(s=>+(s.weigh.pre?.kg||s.weigh.post?.kg));const mn=Math.min(...pts),mx=Math.max(...pts),W=280,H=70;
  const xy=pts.map((v,j)=>[pts.length>1?j*W/(pts.length-1):W/2,mx===mn?H/2:H-6-(v-mn)/(mx-mn)*(H-12)]);
  const last=l[0],lk=+(last.weigh.pre?.kg||last.weigh.post?.kg);
  return `<div class="card ins"><h3>Weigh-<em>ins</em></h3><div class="wkst" style="margin-top:12px"><div><b class="dot">${lk||"–"}</b><span>Latest kg</span></div><div><b class="dot">${avg??"–"}</b><span>Average sweat<br>loss, kg</span></div></div>
  ${pts.length>1?`<svg class="wtl" viewBox="-4 0 ${W+8} ${H}" role="img" aria-label="Weight trend"><polyline points="${xy.map(p=>p.map(v=>v.toFixed(1)).join(",")).join(" ")}"/>${xy.map((p,j)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${j===xy.length-1?4:2.5}"/>`).join("")}</svg><div class="dlab"><span>${esc(new Date(l[Math.min(15,l.length-1)].start).toLocaleDateString(undefined,{day:"numeric",month:"short"}))} · range ${mn}–${mx} kg</span><span>Latest</span></div>`:""}
  ${avg?`<p class="sm mute" style="margin:10px 0 0">You lose about ${avg} kg a session. To rehydrate, drink about ${Math.round(avg*1.5*10)/10} L over the next few hours (roughly 1.5 L per kg lost).</p>`:""}</div>`};

// ---- Swing tempo ----
const swingPace=()=>{const v=[];sesList().forEach(([,s])=>(s.items||[]).forEach(i=>{const e=exFor(i.ex);if(!/swing/i.test(e.name||i.name||"")||(i.unit||"reps")!=="reps")return;Object.values(i.done||{}).forEach(d=>{const sec=+d.sec,n=num(d.amount)*(i.perSide?2:1);if(sec>=6&&n>=5){const spm=n/(sec/60);if(spm>=12&&spm<=70)v.push(spm)}})}));
  if(!v.length)return null;const w=v.slice(0,15).sort((a,b)=>a-b);return Math.round(w[Math.floor(w.length/2)])};
const bpmFor=spm=>{if(!spm)return 128;let best=128,bd=1e9;[2,3,4].forEach(k=>{const b=spm*k;if(b>=100&&b<=170&&Math.abs(b-130)<bd){bd=Math.abs(b-130);best=Math.round(b)}});return best};
const vTempo=()=>{const sp=swingPace(),b=S.bpm||bpmFor(sp);
  return `<div class="card ins"><h3>Swing <em>tempo</em></h3><p class="sm mute" style="margin:4px 0 12px">${sp?`Your swings run at about <b>${sp} a minute</b> (from your timed sets), so music at around <b>${bpmFor(sp)} BPM</b> lands a beat on every hike and snap.`:"Once you've timed a few swing sets, this works out your pace. Until then it starts at 128 BPM, a steady swing tempo."}</p>
  <div class="bpm"><button class="btn g sm" data-a="bpmd" data-d="-5" aria-label="Slower">−</button><b class="dot">${b}</b><small>BPM</small><button class="btn g sm" data-a="bpmd" data-d="5" aria-label="Faster">+</button></div>
  <div id="kbtempo" data-bpm="${b}" class="kbtempo"></div></div>`};

const vInsights=()=>`<div class="bar"><h2>Your <em>insights</em></h2><span class="sm mute">${sesList().length} session${sesList().length===1?"":"s"} logged</span></div>${vWeek()}${vProg()}${vBalance()}${vWeigh()}${vTempo()}`;

// ---- Rest cues: flash the rest timer at 15 s and 30 s (sound and vibration come from beep) ----
const cue=n=>{const x=document.querySelector(".xt");if(!x)return;x.classList.remove("cue1","cue2");void x.offsetWidth;x.classList.add("cue"+(n>1?2:1));document.body.classList.remove("restcue");void document.body.offsetWidth;document.body.classList.add("restcue");setTimeout(()=>document.body.classList.remove("restcue"),1300)};

Object.assign(acts,{
  usereps:d=>{const i=S.act.items[+d.k];i.amount=+d.v;saveDraft();toast("Set to "+d.v);draw()},
  progup:async d=>{let n=0;for(const[rid,r]of rtList()){let ch=false;const items=(r.items||[]).map(it=>{if(it.ex!==d.id)return it;ch=true;return d.w?{...it,load:+d.w}:{...it,amount:+d.r}});if(ch){n++;await put("routines/"+rid,{...r,items})}}toast(n?`Updated ${n} routine${n===1?"":"s"}`:"Not in a routine");draw()},
  balgo:d=>{const g=d.g.split("|");S.sheet={k:"custom",mode:"rand",sel:[],groups:g,count:8,rounds:3};S.sheet.sel=genRand(g,8);draw()},
  bpmd:d=>{const sp=swingPace();S.bpm=Math.max(90,Math.min(180,(S.bpm||bpmFor(sp))+ +d.d));draw()},
});

{const st=document.createElement("style");st.textContent=`
.ins h3 em,.bar h2 em{font-style:normal;color:var(--act2)}
.wkd{display:flex;gap:6px;justify-content:space-between;margin-bottom:14px}
.wkd span{flex:1;display:grid;justify-items:center;gap:5px;font-size:11px;color:var(--mute)}
.wkd i{width:100%;max-width:34px;aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px var(--line)}
.wkd .we i{opacity:.5}.wkd .on i{background:radial-gradient(circle at 50% 35%,#ef4b52,#b3141f);box-shadow:0 0 14px rgba(216,48,54,.45)}
.wkd .td{color:var(--ink);font-weight:600}.wkd .td i{box-shadow:inset 0 0 0 1.5px #fff}
.wkg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.wkg>div{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;display:grid;gap:4px}
.wkg small{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.wkg b{font-size:28px}.wkg i{font-style:normal;font-size:12px;color:var(--mute)}.wkg i.up{color:#ff8a8e}.wkg i.dn{color:#a6a6a6}
.wkst{display:flex;justify-content:space-around;gap:12px;margin:16px 0 10px}
.wkst>div{display:grid;justify-items:center;gap:6px;text-align:center}.wkst b{font-size:40px}
.wkst span{font-size:10.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;line-height:1.35}
.wkb{position:relative;display:flex;gap:6px;align-items:flex-end;height:90px;margin-top:8px}
.wkb>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.wkb>div i{width:100%;border-radius:6px 6px 3px 3px;background:#3d3d3d;min-height:3px}
.wkb>div.hit i{background:linear-gradient(180deg,#e2383f,#8f1018)}.wkb>div.cw i{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7)}
.wkb>div span{font-size:11px;color:var(--mute)}
.wkb>b{position:absolute;left:0;right:0;border-top:1px dashed rgba(255,255,255,.25);margin-bottom:19px}
.mbal,.pgr{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line)}
.mbal:first-of-type,.pgr:first-of-type{border-top:0}
.mbal .mic{flex:none;width:46px;height:46px;background:#141112;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6)}
.mbal .t,.pgr .t{flex:1;min-width:0;display:grid;gap:2px}.mbal small,.pgr small{color:var(--mute);font-size:12.5px}
.mbx{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.nch{border:0;border-radius:99px;background:rgba(255,255,255,.08);color:var(--ink);font:inherit;font-size:13px;padding:6px 12px;cursor:pointer}
.nch.on{background:rgba(216,48,54,.2);color:#ff8a8e;box-shadow:inset 0 0 0 1px rgba(216,48,54,.5)}
.flagp{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:rgba(216,48,54,.1);font-size:13.5px}
.xt2{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.05)}.xt2 svg{max-width:26px;max-height:28px}
.wtl{width:100%;height:80px;display:block;margin-top:6px}.wtl polyline{fill:none;stroke:#e2383f;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.wtl circle{fill:#fff}
.bpm{display:flex;align-items:center;justify-content:center;gap:14px}.bpm b{font-size:48px}.bpm small{color:var(--mute);margin-left:-8px}
.kbtempo{margin-top:12px}
.nudge{margin:6px 0 4px;display:grid;gap:4px}.nudge>span{font-size:12.5px;color:#ff8a8e}.nudge>div{display:flex;gap:6px;flex-wrap:wrap}.nudge .hvyb{margin:0}
.xt.cue1 b,.xt.cue2 b{animation:cuep .9s ease}
@keyframes cuep{0%{color:#fff;text-shadow:0 0 0 #e2383f}30%{color:#ff5a60;text-shadow:0 0 18px #e2383f}100%{text-shadow:0 0 0 transparent}}
body.restcue::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:50;box-shadow:inset 0 0 0 4px #e2383f,inset 0 0 80px rgba(226,56,63,.55);animation:rcue 1.3s ease forwards}
@keyframes rcue{from{opacity:1}to{opacity:0}}
@media (prefers-reduced-motion:reduce){body.restcue::after{animation:none;opacity:.6}}
`;document.head.appendChild(st)}
