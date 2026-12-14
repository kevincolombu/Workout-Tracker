// ===== Lock in mode and editing finished sessions =====
// Injected by build.py after extras.js, inside the page's main block, so it uses the page's helpers directly.

// ---- Lock in: the current exercise fills the screen, tap anywhere big to start/stop, swipe left for the list ----
S.lock=(()=>{try{return localStorage.getItem("kb-lock")==="1"}catch(e){return false}})();
let LK=null,LKT=0;
const lkSave=()=>{try{localStorage.setItem("kb-lock",S.lock?"1":"")}catch(e){}};
const lkState=a=>{const tot=a.items.length*a.rounds,dn=a.items.reduce((t,i)=>t+Object.keys(i.done).length,0);
  if(dn>=tot&&tot>0)return "done";const p=preStep(a,dn);if(p)return "pre:"+p;
  return !a.run?(a.acc?"paused":"ready"):a.curSince?"set":"rest"};
const lkRest=ms=>{const s=ms/1000,f=Math.min(1,s/30),R=46,L=2*Math.PI*R;
  return `<svg class="lkring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="lkr0"/><circle cx="50" cy="50" r="${R}" class="lkr1" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-f)}" transform="rotate(-90 50 50)"/><circle cx="50" cy="4" r="2.6" class="lkm ${s>=30?"on":""}"/><circle cx="50" cy="96" r="2.6" class="lkm ${s>=15?"on":""}"/></svg>`};
const lkMain=a=>{const st=lkState(a),cr=curRound(a),ci=a.items[a.cur],ce=ci?exOf(ci.ex):{};
  const top=`<div class="lkt"><button class="lkx" data-a="lunlock" aria-label="Leave lock in mode"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="lkr">${st==="done"?"All rounds done":"Round "+cr+" of "+a.rounds}</span><span class="lke"><b id="lke" class="dot">${fmtEl(clk(a))}</b></span></div>`;
  if(st==="done")return top+`<div class="lkz lkdone"><div class="lkl">Session complete</div><h1 class="lkn">All <em>done</em></h1><p class="mute">${a.items.reduce((t,i)=>t+Object.keys(i.done).length,0)} sets in ${fmtEl(clk(a))}</p><button class="btn p big" data-a="lfinish">Finish and save</button></div>`;
  if(st.startsWith("pre:")){const k=st.slice(4),P=a.pre;
    if(k==="wpre")return top+`<div class="lkz"><div class="lkl">Before you start</div><h1 class="lkn">Weigh-in</h1><p class="mute">Weigh in on the normal screen first, or skip it.</p><div class="lkbr"><button class="btn p" data-a="lunlock">Weigh in</button><button class="btn" data-a="stepskip" data-p="wpre">Skip</button></div></div>`;
    const nm=k==="stretch"?"Stretching":"Warm-up",sub=k==="stretch"?P.stretch.min+" min full-body mobility":`Treadmill ${P.warm.speed} km/h · ${P.warm.incline}% incline · optional`;
    return top+`<button class="lkz lktap" data-a="ltap"><div class="lkl">Before you start</div><h1 class="lkn">${nm}</h1><p class="lkd">${esc(sub)}</p><span class="lkh">Tap when done</span></button><div class="lkb"><button class="btn g" data-a="stepskip" data-p="${k}">Skip ${k==="stretch"?"stretch":"warm-up"}</button></div>`}
  if(!ci)return top;
  const rest=st==="rest",tm=rest?restT(a):setT(a),hv=heavier(ci.ex,ci.load);
  const lbl=st==="set"?"Now · set in progress":rest?"Up next":st==="paused"?"Paused":"First up";
  const hint=st==="set"?"Tap to finish the set":rest?"Tap to start the set":st==="paused"?"Tap to resume":"Tap to start";
  return top+`<button class="lkz lktap ${st}" data-a="ltap" aria-label="${hint}"><div class="lkl">${lbl}</div><h1 class="lkn">${esc(ci.name)}</h1>
  <p class="lkd">${esc(loadTxt(ci.load,ci.n,ce.equip))} × ${esc(ci.amount)} ${esc(unitL(ci.unit))}${ci.perSide?" each side":""}${ci.sets>1?" × "+ci.sets:""}</p>
  <div class="lkc">${rest?lkRest(tm):""}<b id="lkt" class="dot">${fmtEl(tm)}</b><small id="lks">${rest?(tm>=30000?"Go when ready":tm>=15000?"15 s up":"Resting"):st==="set"?"This set":""}</small></div>
  <span class="lkh">${hint}</span></button>
  <div class="lkb">${a.run?`<button class="btn g" data-a="spause">Pause</button>`:""}<button class="btn g" data-a="sskip">Skip</button>${hv?`<span class="lkhv">↑ Ready for ${hv.to?hv.to+" kg":"more"}</span>`:""}<span class="lksw">Swipe for list ›</span></div>`};
const lkList=a=>{const cr=curRound(a),st=lkState(a);
  return `<div class="lkt"><span class="lkr">Exercises</span><span class="lke mute">${a.items.reduce((t,i)=>t+Object.keys(i.done).length,0)} / ${a.items.length*a.rounds} sets</span></div><div class="lkls">${a.items.map((i,k)=>{const n=Object.keys(i.done).length,all=n>=a.rounds,cur=k===a.cur&&st!=="done",doneR=!!i.done[cr];
    return `<button class="lki ${all?"fin":""} ${cur?"cur":""}" data-a="lpick" data-k="${k}"><span class="ckc ${all||doneR?"on":""}">${all||doneR?ICO.chk:""}</span><span class="t"><b>${esc(i.name)}</b><small>${esc(loadTxt(i.load,i.n,exOf(i.ex).equip))} × ${esc(i.amount)}${cur?" · now":all?" · done":doneR?" · done this round":" · to do"}</small></span><span class="rd">${Array.from({length:a.rounds},(_,r)=>`<i class="${i.done[r+1]?"on":""}"></i>`).join("")}</span></button>`}).join("")}</div><p class="sm mute" style="text-align:center;margin:14px 0 0">Tap an exercise to do it now · swipe right to go back</p>`};
const lockDraw=()=>{const on=!!(S.lock&&S.act&&S.v==="train"&&!S.sheet);document.body.classList.toggle("locked",on);
  if(!on){if(LK&&!LK.hidden)LK.hidden=true;return}
  if(!LK){LK=document.createElement("div");LK.id="lock";LK.setAttribute("role","dialog");LK.setAttribute("aria-label","Lock in mode");LK.innerHTML=`<div class="lkp" id="lkp"><section class="lkpg" id="lk0"></section><section class="lkpg" id="lk1"></section></div><div class="lkdt"><i class="on"></i><i></i></div>`;document.body.appendChild(LK);
    const p=LK.querySelector(".lkp");p.addEventListener("scroll",()=>{const j=Math.round(p.scrollLeft/(p.clientWidth||1));LK.querySelectorAll(".lkdt i").forEach((d,k)=>d.classList.toggle("on",k===j))},{passive:true})}
  if(LK.hidden){LK.hidden=false;LK.querySelector(".lkp").scrollLeft=0}
  const a=normAct(S.act);LK.querySelector("#lk0").innerHTML=lkMain(a);LK.querySelector("#lk1").innerHTML=lkList(a)};
setInterval(()=>{if(!LK||LK.hidden||!S.act)return;const a=S.act,e=document.getElementById("lke");if(e)e.textContent=fmtEl(clk(a));
  const t=document.getElementById("lkt");if(!t)return;const rest=a.run&&!a.curSince&&a.restSince,ms=rest?restT(a):setT(a);t.textContent=fmtEl(ms);
  if(rest){const r=LK.querySelector(".lkring");if(r)r.outerHTML=lkRest(ms);const s=document.getElementById("lks");if(s)s.textContent=ms>=30000?"Go when ready":ms>=15000?"15 s up":"Resting";LK.querySelector(".lktap")?.classList.toggle("r15",ms>=15000);LK.querySelector(".lktap")?.classList.toggle("r30",ms>=30000)}},250);
Object.assign(acts,{
  lockin:()=>{S.lock=true;lkSave();S.hold=null;S.exp=null;draw()},
  lunlock:()=>{S.lock=false;lkSave();draw()},
  ltap:()=>{const now=Date.now();if(now-LKT<600)return;LKT=now;const a=normAct(S.act),st=lkState(a);
    if(st.startsWith("pre:")){acts.pretick({p:st.slice(4)});return}
    if(st==="ready"||st==="paused")acts.sgo();else if(st==="set")acts.sdone();else if(st==="rest")acts.sset();
    const z=LK&&LK.querySelector(".lktap");if(z&&!RM){z.classList.remove("flash");void z.offsetWidth;z.classList.add("flash")}},
  lpick:d=>{acts.scur(d);LK?.querySelector(".lkp")?.scrollTo({left:0,behavior:RM?"auto":"smooth"})},
  lfinish:()=>{S.lock=false;lkSave();acts.finish()},
});

// ---- Edit a finished session ----
const dtLocal=t=>{const d=new Date(t),p=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`};
const heditForm=sh=>{try{return heditInner(sh)}catch(e){return `<h2>This session would not open</h2><p class="mute">${esc(e.message||String(e))}</p><div class="cfb"><button class="btn" data-a="close">Close</button></div>`}};
const heditInner=sh=>{const s=S.ses[sh.id];if(!s)return `<h2>Session not found</h2><div class="cfb"><button class="btn" data-a="close">Close</button></div>`;
  const ef=sh.eff,W=s.weigh||{},P=s.pre||{};
  return `<div class="bar"><h2>Edit <em>session</em></h2><button class="btn g" data-a="close">Close</button></div>
  <div class="hed"><label class="f">Name<input type="text" id="he-name" value="${esc(s.name||"")}"></label>
  <label class="f">Started<input type="datetime-local" id="he-start" value="${dtLocal(s.start)}"></label>
  <div class="he2"><label class="f">Active minutes<input type="number" inputmode="decimal" id="he-act" value="${Math.round((s.active||(s.end-s.start)||0)/6000)/10}"></label><label class="f">Rest minutes<input type="number" inputmode="decimal" id="he-rest" value="${Math.round((s.rest||0)/6000)/10}"></label></div>
  <div class="eff"><small>Effort</small><div class="effr">${Array.from({length:10},(_,k)=>k+1).map(v=>`<button class="${ef===v?"on":""}" data-a="heff" data-v="${v}" style="--e:${v}">${v}</button>`).join("")}</div><div class="effl"><span>Easy</span><span>All out</span></div></div>
  <div class="he2"><label class="f">Weight before (kg)<input type="number" inputmode="decimal" id="he-wpre" value="${W.pre?.kg??""}"></label><label class="f">Weight after (kg)<input type="number" inputmode="decimal" id="he-wpost" value="${W.post?.kg??""}"></label></div>
  <div class="he3"><label class="chk"><input type="checkbox" id="he-str" ${P.stretch?.done?"checked":""}> Stretched</label><label class="chk"><input type="checkbox" id="he-warm" ${P.warm?.done?"checked":""}> Treadmill warm-up</label><label class="chk"><input type="checkbox" id="he-steam" ${P.steam?.done?"checked":""}> Steam room</label></div>
  <h3 style="margin:8px 0 2px">Sets</h3><p class="sm mute" style="margin:0 0 8px">Weight (kg) and ${"reps or time"} for each round. Clear both to mark a round as not done.</p>
  ${(s.items||[]).map((i,k)=>`<div class="hei"><b>${esc(exFor(i.ex).name||i.name)}</b><small class="mute">${esc(unitL(i.unit))}${i.perSide?" each side":""}${(i.n||1)>1?" · "+i.n+" bells":""}</small><div class="her">${Array.from({length:s.rounds||1},(_,r)=>{const d=(i.done||{})[r+1];return `<div class="hec"><span>R${r+1}</span><input type="number" inputmode="decimal" data-hel="${k}:${r+1}" placeholder="kg" value="${d?esc(d.load):""}" aria-label="Round ${r+1} weight"><span>×</span><input type="number" inputmode="decimal" data-hea="${k}:${r+1}" placeholder="–" value="${d?esc(d.amount):""}" aria-label="Round ${r+1} ${esc(unitL(i.unit))}"></div>`}).join("")}</div></div>`).join("")}
  <label class="f">Notes<textarea id="he-notes" rows="3">${esc(s.notes||"")}</textarea></label></div>
  <div class="cfb"><button class="btn" data-a="close">Cancel</button><button class="btn p" data-a="hesave">Save changes</button></div>`};
Object.assign(acts,{
  hedit:d=>{const s=S.ses[d.id];if(!s)return;S.sheet={k:"hedit",id:d.id,eff:+s.effort||null};draw()},
  heff:d=>{const v=+d.v;S.sheet.eff=S.sheet.eff===v?null:v;document.querySelectorAll(".hed .effr button").forEach(b=>b.classList.toggle("on",+b.dataset.v===S.sheet.eff))},
  hesave:async()=>{const sh=S.sheet,o=S.ses[sh.id];if(!o)return;const g=id=>document.getElementById(id),s=JSON.parse(JSON.stringify(o));
    s.name=g("he-name").value.trim()||o.name;
    const st=new Date(g("he-start").value).getTime();if(isFinite(st)){const len=(o.end||o.start)-o.start;s.start=st;s.end=st+len;const d=new Date(st);s.date=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
    const am=num(g("he-act").value,-1),rm=num(g("he-rest").value,-1);if(am>=0)s.active=Math.round(am*60000);if(rm>=0)s.rest=Math.round(rm*60000);
    s.effort=sh.eff||null;s.notes=g("he-notes").value;
    const wk=v=>{const n=num(v,0);return n>0?Math.round(n*10)/10:null},wp=wk(g("he-wpre").value),wq=wk(g("he-wpost").value);
    if(wp||wq||o.weigh){s.weigh={pre:{...(o.weigh?.pre||{}),kg:wp},post:{...(o.weigh?.post||{}),kg:wq}};if(!wp&&!wq&&!s.weigh.pre.photo&&!s.weigh.post.photo)s.weigh=null}
    if(s.pre||g("he-str").checked||g("he-warm").checked||g("he-steam").checked){const p=s.pre||PRE0();["stretch","warm","steam"].forEach(k=>{p[k]=p[k]||PRE0()[k]});p.stretch.done=g("he-str").checked;p.warm.done=g("he-warm").checked;p.steam.done=g("he-steam").checked;s.pre=p}
    (s.items||[]).forEach((i,k)=>{i.done=i.done||{};for(let r=1;r<=(s.rounds||1);r++){const L=document.querySelector(`[data-hel="${k}:${r}"]`),A=document.querySelector(`[data-hea="${k}:${r}"]`);if(!L||!A)continue;
      const lv=L.value.trim(),av=A.value.trim();if(!lv&&!av){delete i.done[r];continue}const prev=i.done[r]||{};i.done[r]={...prev,load:num(lv,num(prev.load,num(i.plan?.load))),amount:num(av,num(prev.amount,num(i.plan?.amount)))}}});
    s.edited=Date.now();await put("sessions/"+sh.id,s);S.sheet=null;toast("Session updated");draw()},
});

{const st=document.createElement("style");st.textContent=`
body.locked{overflow:hidden}
body.locked #nav,body.locked .np,body.locked #kbsync{visibility:hidden}
#lock{position:fixed;inset:0;z-index:15;background:radial-gradient(120% 60% at 50% 0%,#3a0b10 0%,#160d0e 55%,#0c0a0a 100%);color:var(--ink);overscroll-behavior:none;touch-action:pan-x;animation:lkin .25s ease both}
@keyframes lkin{from{opacity:0;transform:scale(1.02)}to{opacity:1;transform:none}}
.lkp{display:flex;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.lkp::-webkit-scrollbar{display:none}
.lkpg{flex:0 0 100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) max(18px,env(safe-area-inset-left,0px)) calc(26px + env(safe-area-inset-bottom,0px))}
#lk1{overflow-y:auto;touch-action:pan-x pan-y}
.lkt{display:flex;align-items:center;gap:12px;min-height:44px}
.lkx{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:var(--ink);display:grid;place-items:center}
.lkr{font-weight:600;font-size:15px;color:var(--mute)}
.lke{margin-left:auto;font-size:22px}
.lkz{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;border:0;background:none;color:inherit;font:inherit;width:100%;padding:12px 0;border-radius:32px;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;transition:background .3s}
.lktap{cursor:pointer}
.lktap.set{background:radial-gradient(70% 55% at 50% 52%,rgba(226,56,63,.22),transparent 70%)}
.lktap.flash{animation:lkf .45s ease}
@keyframes lkf{0%{background-color:rgba(255,255,255,.14)}100%{background-color:transparent}}
.lkl{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--act2)}
.lkn{font-size:clamp(34px,10.5vw,64px);line-height:1.02;letter-spacing:-.03em;margin:4px 0 0;max-width:14ch;text-wrap:balance}
.lkd{font-size:19px;color:var(--ink);opacity:.85;margin:4px 0 0}
.lkc{position:relative;display:grid;place-items:center;width:min(64vw,280px);aspect-ratio:1;margin:14px 0 4px}
.lkc>b{font-size:clamp(52px,17vw,96px);position:relative}
.lkc>small{position:absolute;bottom:22%;font-size:14px;color:var(--mute);font-weight:600}
.lkring{position:absolute;inset:0;width:100%;height:100%}
.lkr0{fill:none;stroke:rgba(255,255,255,.08);stroke-width:3}
.lkr1{fill:none;stroke:#8f8787;stroke-width:4;stroke-linecap:round;transition:stroke-dashoffset .25s linear,stroke .3s}
.lkm{fill:rgba(255,255,255,.25)}.lkm.on{fill:var(--act2)}
.r15 .lkr1{stroke:#ff8a8e}.r30 .lkr1{stroke:var(--act2)}.r30 .lkc>small{color:var(--act2)}
.lktap.rest .lkc>b{color:#d9d2d2}
.lkh{margin-top:auto;font-size:14px;color:var(--mute);padding-top:10px}
.lkb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;padding-top:10px}
.lkb .btn{min-height:40px}
.lkhv{font-size:13px;font-weight:600;color:#ff8a8e;background:rgba(216,48,54,.16);border-radius:99px;padding:6px 12px}
.lksw{font-size:13px;color:var(--mute);margin-left:4px}
.lkbr{display:flex;gap:10px;margin-top:14px}
.lkdone .btn{margin-top:18px;min-width:220px}
.lkdt{position:absolute;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:6px;pointer-events:none}
.lkdt i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.25);transition:background .2s,width .2s}.lkdt i.on{background:var(--ink);width:16px;border-radius:3px}
.lkls{display:grid;gap:6px;margin-top:8px}
.lki{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;border-radius:18px;padding:12px 14px;background:rgba(255,255,255,.05);color:var(--ink);font:inherit}
.lki .t{flex:1;display:flex;flex-direction:column}.lki .t b{font-weight:600;font-size:16px}.lki .t small{font-size:13px;color:var(--mute)}
.lki.cur{background:rgba(226,56,63,.18);box-shadow:inset 0 0 0 1.5px var(--act2)}
.lki.fin{opacity:.5}
.lki .rd{display:flex;gap:4px}.lki .rd i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.15)}.lki .rd i.on{background:var(--act2)}
.lockb{display:inline-flex;align-items:center;gap:6px}
.hed{display:grid;gap:12px;margin-top:6px}
.sheet:has(.hed){background:#1b1617!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.hed input,.hed textarea,.hed .effr button{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.hed input[type=text],.hed input[type=number],.hed textarea{background:rgba(255,255,255,.07)!important;border:1px solid transparent}
.hed input[type=datetime-local]{background:rgba(255,255,255,.07);border:1px solid transparent;border-radius:14px;padding:9px 14px;font-size:16px;width:100%;min-height:46px;color:var(--ink);color-scheme:dark;-webkit-appearance:none;appearance:none;display:block}
.he2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.he3{display:flex;flex-wrap:wrap;gap:8px 16px}.he3 .chk{display:flex;gap:6px;align-items:center;font-size:15px}
.hei{background:rgba(255,255,255,.04);border-radius:16px;padding:10px 12px}
.hei>b{display:block;font-weight:600}.hei>small{display:block;font-size:12px;margin-bottom:6px}
.her{display:grid;gap:6px}
.hec{display:grid;grid-template-columns:28px 1fr 14px 1fr;align-items:center;gap:6px;font-size:13px;color:var(--mute)}
.hec input{width:100%;min-height:38px;text-align:center}
body.restcue #lock .lktap{animation:lkf 1.2s ease}
@media (prefers-reduced-motion:reduce){#lock{animation:none}}
`;document.head.appendChild(st)}
