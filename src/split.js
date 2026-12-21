// ===== Split session timer, treadmill photo, Strain tab =====
// Injected by build.py inside the page's main block (after lockin.js and weighin.js), so it uses the page's helpers.

// ---- Split timer: one clock from Start, broken into warm-up / workout / warm-down ----
// Phase markers (a.ph) are stamped in session-clock time, so pauses stop every phase.
const actDone=a=>a.items.reduce((t,i)=>t+Object.keys(i.done).length,0);
const phNow=a=>{const tot=a.items.length*a.rounds,dn=actDone(a);if(tot&&dn>=tot)return "wd";return dn===0&&preStep(a,0)?"wu":"wo"};
const phTick=a=>{if(!a||!a.items)return;if(!a.pre||!a.weigh)normAct(a);if(!a.ph)a.ph=[{p:phNow(a),at:0}];const p=phNow(a),l=a.ph[a.ph.length-1];if(l.p!==p)a.ph.push({p,at:clk(a)})};
window.phTick=phTick;
const segsOf=a=>{phTick(a);const ph=a.ph,T=clk(a),o={wu:0,wo:0,wd:0};ph.forEach((x,i)=>{const e=i+1<ph.length?ph[i+1].at:T;o[x.p]+=Math.max(0,e-x.at)});return o};
const SEGN={wu:"Warm-up",wo:"Workout",wd:"Warm-down"},SEGC={wu:"#e88a8d",wo:"#D83036",wd:"#8e1218"};
const segBar=a=>{const g=segsOf(a),cur=phNow(a),T=g.wu+g.wo+g.wd||1;
  const sub={wu:cur==="wu"?"stretch + treadmill":"done",wo:cur==="wo"?"round "+curRound(a)+" of "+a.rounds:cur==="wd"?"done":"3 rounds",wd:cur==="wd"?"weigh-out + steam":"weigh-out + steam"};
  return `<div class="sgb" role="group" aria-label="Session time by part"><div class="sgt" aria-hidden="true">${["wu","wo","wd"].map(k=>`<i id="sgt-${k}" class="${k===cur?"cur":""} ${!g[k]&&k!==cur?"todo":""}" style="--c:${SEGC[k]};flex-grow:${g[k]||(k===cur?1:0)}"></i>`).join("")}</div>
  <div class="sgl">${["wu","wo","wd"].map(k=>`<div class="${k===cur?"cur":""}"><small><span style="background:${SEGC[k]}"></span>${SEGN[k]}</small><b id="sgv-${k}">${g[k]||k===cur?fmtEl(g[k]):"–"}</b><em>${sub[k]}</em></div>`).join("")}</div></div>`};
setInterval(()=>{const a=S.act;if(!a||!document.querySelector(".sgb"))return;const g=segsOf(a),cur=phNow(a);["wu","wo","wd"].forEach(k=>{const v=document.getElementById("sgv-"+k),t=document.getElementById("sgt-"+k);if(v&&(g[k]||k===cur))v.textContent=fmtEl(g[k]);if(t)t.style.flexGrow=g[k]||(k===cur?1:0)})},1000);
// History text for a saved session's split
const segTxt=s=>s.seg&&(s.seg.wu||s.seg.wd)?` (${["wu","wo","wd"].filter(k=>s.seg[k]).map(k=>SEGN[k].toLowerCase()+" "+Math.round(s.seg[k]/60000)).join(" · ")})`:"";

// ---- Treadmill: photo of the console, numbers read on the phone (src/treadmill.js) ----
const tmKm=w=>w.dist?w.dist:w.climb&&w.incline?Math.round(w.climb/(w.incline/100)/10)/100:null; // distance from climb ÷ grade
const tmEst=w=>!w.dist&&w.climb&&w.incline;
const tmSync=w=>{const km=tmKm(w);if(w.secs){w.min=Math.round(w.secs/6)/10;if(km)w.speed=Math.round(km/(w.secs/3600)*10)/10}};
const mmss=s=>s==null||s===""?"":Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0");
const tmTxt=w=>{const km=tmKm(w)??Math.round(w.speed*w.min/60*100)/100;return [w.secs?mmss(w.secs):w.min?w.min+" min":"",km?(tmEst(w)?"≈":"")+km+" km":"",w.incline!=null?w.incline+"%":"",w.climb?w.climb+" m climb":"",w.cals?w.cals+" kcal":""].filter(Boolean).join(" · ")};
const tmF=(f,lab,v,est)=>`<label class="tmf ${est?"est":""} ${S.tmRead&&S.tmRead[f]?"rd":""}"><small>${lab}</small><input ${f==="secs"?'type="text" inputmode="numeric" placeholder="m:ss"':'type="number" inputmode="decimal"'} data-tm="${f}" value="${esc(v??"")}"${est?" readonly":""}></label>`;
const tmBody=(a,sk)=>{const w=a.pre.warm,km=tmKm(w),ph=S.tprev||w.photo,busy=S.tbusy;tmSync(w);
  return `<h2 style="font-size:26px">Warm-up · treadmill</h2><div class="sm mute" style="margin-bottom:10px">Photo the console when you step off. Time, incline, calories and climb fill in from the photo.</div>
  ${ph?`<img class="tmph" src="${esc(ph)}" alt="Treadmill console photo">`:""}
  <div class="tmg">${tmF("secs","Time",mmss(w.secs))}${tmF("incline","Incline %",w.incline)}${tmF("cals","Calories",w.cals)}${tmF("climb","Climb m",w.climb)}${w.dist||!w.climb?tmF("dist","Distance km",w.dist):tmF("distE","Distance · est.",km,1)}${tmF("speedE","Avg km/h"+(tmEst(w)?" · est.":""),w.secs&&km?w.speed:"",1)}</div>
  ${S.tmRead?`<p class="sm mute" style="margin:8px 0 0">Read from the photo${S.tmRead.n<4?`. Missed ${4-S.tmRead.n} number${4-S.tmRead.n===1?"":"s"}, type ${4-S.tmRead.n===1?"it":"them"} in`:""}. Check they're right.</p>`:""}
  <div class="nowb">${w.secs||w.climb||w.cals?`<button class="btn p big" data-a="pretick" data-p="warm">✓ Save</button><button class="btn" data-a="tphoto">${busy?"Reading…":ph?"Retake":"Photo"}</button>`:`<button class="btn p big" data-a="tphoto">${busy?"Reading…":"Photo of treadmill"}</button><button class="btn" data-a="pretick" data-p="warm">Done</button>`}${sk}</div>`};
const tmFile=async f=>{if(!f||!S.act)return;const w=S.act.pre.warm;const b=await shrink(f);S.tprev=URL.createObjectURL(b);S.tbusy=true;draw();
  const up=(async()=>{try{const as=await window.claude?.use?.("assets");if(!as)return;const r=await as.upload(b);w.photo="/_blob/"+r.id;w.pid=r.id;saveDraft()}catch(e){toast("Photo couldn't be saved, the numbers still will")}})();
  let r=null;try{r=await window.kbReadTreadmill?.(f)}catch(e){}
  S.tbusy=false;const got={};let n=0;
  if(r){if(r.time){w.secs=r.time;got.secs=1;n++}if(r.incline!=null){w.incline=r.incline;got.incline=1;n++}if(r.cals){w.cals=r.cals;got.cals=1;n++}if(r.climb){w.climb=r.climb;got.climb=1;n++}if(r.dist){w.dist=r.dist;got.dist=1;n++}}
  got.n=n;S.tmRead=n?got:null;tmSync(w);w.at=Date.now();
  toast(n?`Read ${n} number${n===1?"":"s"} from the photo. Check them.`:"Couldn't read the console. Photo saved, type the numbers in.");saveDraft();draw();await up;draw()};
document.addEventListener("change",ev=>{const t=ev.target;if(!t.dataset||!t.dataset.tm||!S.act)return;const w=S.act.pre.warm,f=t.dataset.tm,v=t.value.trim();
  if(f==="secs"){const m=v.match(/^(\d+)(?:[:.,](\d{1,2}))?$/);w.secs=m?(+m[1])*(m[2]!=null?60:60)+(m[2]!=null?+m[2]:0):null}
  else if(f==="incline"||f==="dist")w[f]=v===""?null:Math.max(0,+v);else w[f]=v===""?null:Math.max(0,Math.round(+v));
  if(S.tmRead)delete S.tmRead[f];tmSync(w);saveDraft();draw()});

// ---- Strain tab: weekly muscle strain from kg × reps × effort ----
// A set's strain is its kilos moved (bells × load × reps, both sides, sets) times the session's effort (6 when not given), ÷ 1000.
// Carries and holds have no reps: 10 m or 3 s counts as one rep. Main muscles take the full strain, "also works" half.
S.sw=0;
const setKg=(i,d)=>{const L=num(d.load)||0,n=i.n||1,k=(i.perSide?2:1)*(i.sets||1),a=num(d.amount)||0;return L*n*k*(i.unit==="m"?a/10:i.unit==="s"?a/3:a)};
const sesStrain=s=>{const ef=+s.effort||6,mus={};let tot=0;
  (s.items||[]).forEach(i=>{const e=exFor(i.ex);Object.values(i.done||{}).forEach(d=>{const v=setKg(i,d)*ef;tot+=v;(e.m1||[]).forEach(m=>mus[m]=(mus[m]||0)+v);(e.m2||[]).forEach(m=>mus[m]=(mus[m]||0)+v/2)})});
  return{tot:tot/1000,mus}}; // points = kg × effort ÷ 1000
const wkStrain=from=>{const l=sesList().map(x=>x[1]).filter(s=>wkOf(s.start)===from),days=[0,0,0,0,0,0,0],mus={},ex={},cnt={};let tot=0,min=0;
  l.forEach(s=>{const r=sesStrain(s);tot+=r.tot;min+=sMin(s);days[(new Date(s.start).getDay()+6)%7]+=r.tot;Object.entries(r.mus).forEach(([m,v])=>{mus[m]=(mus[m]||0)+v;cnt[m]=(cnt[m]||0)+1});
    (s.items||[]).forEach(i=>{const e=exFor(i.ex);if(!Object.keys(i.done||{}).length)return;[...(e.m1||[])].forEach(m=>{(ex[m]=ex[m]||{})[e.name||i.name]=1})})});
  return{n:l.length,tot,min,days,mus,ex,cnt}};
const pts=v=>v>=10?Math.round(v):Math.round(v*10)/10;
const vStrain=()=>{const cw=weekStart(),from=wkOf(cw+S.sw*WK+3*3600000),w=wkStrain(from),lw=wkStrain(prevWk(from));
  const avg4=(()=>{let t=0,k=0,x=from;for(let j=0;j<4;j++){x=prevWk(x);const s=wkStrain(x);if(s.n){t+=s.tot;k++}}return k?t/k:null})();
  const d0=new Date(from),d1=new Date(from+6*DAY),fd=d=>d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
  const rows=Object.entries(w.mus).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]),mx=rows[0]?.[1]||1,heat={};rows.forEach(([m,v])=>heat[m]=v);
  const low=ALLM.filter(m=>!(w.mus[m]>mx*0.1)),dmx=Math.max(...w.days,0.001);
  const pc=lw.tot?Math.round((w.tot-lw.tot)/lw.tot*100):null;
  return `<div class="bar"><h2>Muscle <em>strain</em></h2></div>
  <div class="swk"><button class="cbtn" data-a="swk" data-d="-1" aria-label="Previous week"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><div><b>${esc(fd(d0))} – ${esc(fd(d1))}</b><small>${S.sw===0?"This week · ":""}${w.n} session${w.n===1?"":"s"}${w.min?` · ${Math.floor(w.min/60)?Math.floor(w.min/60)+" h ":""}${w.min%60} min`:""}</small></div><button class="cbtn" data-a="swk" data-d="1" aria-label="Next week" ${S.sw>=0?"disabled":""}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div>
  <div class="card stc2"><div class="sth"><div><small>Weekly strain</small><b class="dot">${pts(w.tot)}</b></div><div class="r">${pc!=null?`<span class="${pc>=0?"up":"dn"}">${pc>=0?"+":""}${pc}% on last week</span>`:lw.n?"":`<span class="mute">No sessions the week before</span>`}${avg4!=null?`<small>4-week average ${pts(avg4)}</small>`:""}</div></div>
  <div class="sdays" role="img" aria-label="Strain by day">${w.days.map((v,j)=>`<div><i style="height:${v?Math.max(8,v/dmx*100):4}%" class="${v?"on":""}"></i><span>${"MTWTFSS"[j]}</span></div>`).join("")}</div></div>
  ${rows.length?`<div class="card mhv strn">${bodyMap({},{heat,ctx:"heat"})}</div>
  <h3 class="sh3">Most strained</h3>${rows.slice(0,5).map(([m,v])=>`<div class="srow2"><span class="sd" style="background:color-mix(in srgb,#8e1218 ${Math.round((.18+.82*v/mx)*100)}%,#e88a8d)"></span>${micon(m,32)}<span class="sn">${esc(cap(m))}<small>${esc(Object.keys(w.ex[m]||{}).slice(0,2).join(", ")||`${w.cnt[m]} session${w.cnt[m]===1?"":"s"}`)}</small></span><b class="dot">${Math.round(v/mx*100)}</b></div>`).join("")}
  ${low.length?`<div class="slow">Barely touched${S.sw===0?" this week":""}: <b>${esc(low.join(", "))}</b>.${S.sw===0?(()=>{const sug=low.flatMap(m=>exForMus(m).slice(0,1)).filter((x,i,arr)=>arr.findIndex(y=>y[0]===x[0])===i).slice(0,3);return sug.length?`<div class="mbx">${sug.map(([id,e])=>`<button class="nch" data-a="lquick" data-id="${esc(id)}">${esc(e.name)} ▸</button>`).join("")}</div>`:""})():""}</div>`:""}
  <p class="sm mute" style="margin:14px 2px 0">Strain = kilos moved × how hard it felt (your 1–10 effort, 6 if you didn't score it) ÷ 1,000. A muscle gets the full strain when it's a main muscle and half when it's “also works”. Carries count 10 m and holds 3 s as one rep.</p>`
  :`<div class="empty">${S.sw===0?"No sessions logged this week yet. Finish one and your strain shows here.":"No sessions logged that week."}</div>`}`};
Object.assign(acts,{
  swk:d=>{S.sw=Math.min(0,S.sw+(+d.d));draw()},
  tphoto:()=>{let f=document.getElementById("tfile");if(!f){f=document.createElement("input");f.type="file";f.accept="image/*";f.id="tfile";f.hidden=true;document.body.appendChild(f);f.addEventListener("change",()=>{const x=f.files[0];f.value="";tmFile(x)})}f.click()},
});
// ---- styles for the parts above ----
(()=>{const c=document.createElement("style");c.textContent=`
.sgb{margin:12px 0 4px}
.sgt{display:flex;gap:4px;height:10px}
.sgt i{flex:0 0 0;flex-basis:0;min-width:0;border-radius:5px;background:var(--c);transition:flex-grow .6s}
.sgt i.cur{min-width:10px}.sgt i.todo{flex:0 0 28px;background:none;border:1.5px dashed rgba(255,255,255,.3)}
.sgl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}
.sgl small{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mute)}.sgl small span{width:8px;height:8px;border-radius:4px}
.sgl b{display:block;font-family:Doto,ui-monospace,monospace;font-weight:900;font-size:20px;margin-top:2px}
.sgl em{font-style:normal;font-size:11px;color:var(--mute)}.sgl .cur em{color:#ffb3b5}
.tmph{width:100%;max-height:200px;object-fit:cover;border-radius:16px;margin:0 0 10px;display:block}
.tmg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tmf{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.05)}
.tmf small{font-size:11px;color:var(--mute)}.tmf.rd{border-color:rgba(255,179,181,.55)}.tmf.est{border-style:dashed;background:none}
.tmf input{all:unset;background:none!important;border:0!important;padding:0!important;height:auto!important;box-shadow:none!important;width:100%;font-family:Doto,ui-monospace,monospace;font-weight:900;font-size:21px;color:var(--ink)}
.swk{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0 12px}
.swk>div{text-align:center}.swk b{display:block;font-weight:500}.swk small{color:var(--mute);font-size:12px}.swk .cbtn[disabled]{opacity:.3}
.stc2 .sth{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
.stc2 .sth small{display:block;color:var(--mute);font-size:13px}.stc2 .sth b{font-size:50px;line-height:1}
.stc2 .r{text-align:right;font-size:13px}.stc2 .up{color:#ffb3b5}.stc2 .dn{color:var(--mute)}
.sdays{display:flex;gap:8px;align-items:flex-end;height:84px;margin-top:14px}
.sdays>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.sdays i{width:100%;border-radius:6px;background:rgba(255,255,255,.16);max-height:64px}.sdays i.on{background:#D83036}
.sdays span{font-size:11px;color:var(--mute)}
.strn .slg{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--mute);margin-top:8px}
.strn .slg i{flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#c9c6c7,#e88a8d 40%,#D83036 72%,#8e1218)}
.sh3{margin:18px 2px 10px;font-weight:500}
.srow2{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:18px;background:rgba(255,255,255,.06);margin-bottom:8px}
.srow2 .sd{width:10px;height:10px;border-radius:5px;flex:none}.srow2 .sn{flex:1;min-width:0}.srow2 .sn small{display:block;color:var(--mute);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srow2 b{font-size:20px}
.strn .bm.heat .mu.ht path{fill:color-mix(in srgb,#8e1218 calc(var(--h)*100%),#e88a8d)}
.slow{border:1px dashed rgba(255,255,255,.2);border-radius:18px;padding:12px 14px;font-size:13px;color:var(--mute);line-height:1.45;margin-top:4px}.slow b{color:var(--ink);font-weight:500}
`;document.head.appendChild(c)})();

// ---- Round break: a full card between rounds, with its own sound, until the next set starts ----
const rbStats=(a,r)=>{let kg=0,sec=0,n=0;a.items.forEach(i=>{const d=i.done[r];if(!d)return;n++;sec+=d.sec||0;kg+=i.unit==="reps"?num(d.load)*(i.n||1)*num(d.amount)*(i.perSide?2:1)*(i.sets||1):0});
  const rest=(a.rests||[]).filter(x=>x.round===r).reduce((t,x)=>t+x.ms,0);return{kg,sec,n,rest}};
const roundCue=()=>{setTimeout(()=>document.querySelector(".rbc")?.scrollIntoView({block:"center",behavior:RM?"auto":"smooth"}),80);try{beep(3);setTimeout(()=>beep(3),900)}catch(e){}try{navigator.vibrate?.([120,80,120,80,260])}catch(e){}};
const rbBody=(a,lk)=>{const b=a.rbrk,st=rbStats(a,b.r),nr=b.r+1,ci=a.items[a.cur],t=restT(a);
  return `<div class="rbk${lk?" rbklk":""}"><div class="rbl">Round ${b.r} of ${a.rounds} done</div><div class="rbn"><span>Round</span><b class="dot">${nr}</b><em>of ${a.rounds}</em></div>
  <div class="rbs"><div><b class="dot">${st.n}</b><small>sets</small></div><div><b class="dot">${fmtEl(st.sec*1000+st.rest)}</b><small>round time</small></div><div><b class="dot">${Math.round(st.kg).toLocaleString()}</b><small>kg moved</small></div></div>
  <div class="rbr"><small>Resting</small><b id="${lk?"lkt":"xt"}" class="dot">${fmtEl(t)}</b></div>
  ${ci?`<div class="rbu"><small>Up first</small><strong>${esc(ci.name)}</strong><span>${esc(loadTxt(ci.load,ci.n,exOf(ci.ex).equip))} × ${esc(ci.amount)} ${esc(unitL(ci.unit))}${ci.perSide?" each side":""}</span></div>`:""}
  ${lk?`<span class="lkh">Tap to start round ${nr}</span>`:`<button class="btn p big rbgo" data-a="sset">▶ Start round ${nr}</button>`}</div>`};
const roundBreak=a=>`<div class="card now rbc ${S.anim==="now"?"slide":""}">${rbBody(a)}</div>`;
(()=>{const c=document.createElement("style");c.textContent=`
.rbc{background:radial-gradient(120% 80% at 50% 0%,rgba(216,48,54,.55),rgba(216,48,54,.12) 70%),var(--card);border:1.5px solid rgba(216,48,54,.7)}
.rbk{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px}
.rbl{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#ffb3b5;font-weight:600}
.rbn{display:flex;align-items:baseline;gap:10px}.rbn span,.rbn em{font-size:20px;font-style:normal;color:var(--mute)}.rbn b{font-size:88px;line-height:.9;color:#fff}
.rbs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
.rbs>div{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 6px}.rbs b{display:block;font-size:20px}.rbs small{font-size:11px;color:var(--mute)}
.rbr{display:flex;flex-direction:column;align-items:center}.rbr small{font-size:12px;color:var(--mute)}.rbr b{font-size:44px;line-height:1.05}
.rbu{display:flex;flex-direction:column;gap:2px;width:100%;padding-top:12px;border-top:1px solid rgba(255,255,255,.12)}.rbu small{font-size:12px;color:var(--mute)}.rbu strong{font-size:22px;font-weight:500}.rbu span{color:var(--mute);font-size:14px}
.rbgo{width:100%}
.lktap .rbk{padding:12px 4px}.lktap .rbn b{font-size:120px}
#lock .lktap.rbz{background:radial-gradient(90% 60% at 50% 30%,rgba(216,48,54,.45),transparent 75%);color:#fff}
#lock.rest #lk0 .rbk,#lock .rbk b,#lock .rbk strong{color:#fff}#lock .rbk small,#lock .rbk span,#lock .rbn em{color:#cfc8c8}#lock .rbl{color:#ffb3b5}
@keyframes rbpulse{0%{box-shadow:0 0 0 0 rgba(216,48,54,.6)}100%{box-shadow:0 0 0 18px rgba(216,48,54,0)}}
.rbc{animation:rbpulse 1.4s ease-out 3}
@media (prefers-reduced-motion: reduce){.rbc{animation:none}}
`;document.head.appendChild(c)})();

// ---- One more round: after the last round, add a round of the same exercises ----
const addRoundBtn=a=>`<button class="btn addr" data-a="addround">＋ Add another round <small>round ${a.rounds+1} · ${a.items.length} exercise${a.items.length===1?"":"s"}</small></button>`;
acts.addround=()=>{const a=S.act;if(!a)return;const now=Date.now();a.rounds++;a.cur=0;a.curSince=null;a.restSince=a.run?now:null;a.rbrk={r:a.rounds-1,at:now};S.anim="now";saveDraft();draw();
  setTimeout(()=>document.querySelector(".rbc")?.scrollIntoView({block:"center",behavior:RM?"auto":"smooth"}),80);toast(`Round ${a.rounds} added`)};
(()=>{const c=document.createElement("style");c.textContent=`.addr{width:100%;display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px;margin:0 0 12px;border:1.5px dashed rgba(216,48,54,.7);background:rgba(216,48,54,.1);border-radius:22px;font-size:16px}.addr small{font-size:12px;color:var(--mute);font-weight:400}#lock .addr{margin:10px 0 0}`;document.head.appendChild(c)})();
