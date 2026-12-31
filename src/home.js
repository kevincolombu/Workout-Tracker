// ===== Home, 31 Dec 2026 =====
// One workout, one Start button. The other routines, modules and bespoke sessions sit behind "Choose another".
// While a workout runs the card turns into Resume; after training it shows what's done and what's next.
// Picking a routine puts it on Home for the rest of the day (localStorage kb-pick); only Start starts the clock.
const homePick=()=>{try{const p=JSON.parse(localStorage.getItem("kb-pick")||"null");
  return p&&S.rt[p.id]&&day0(p.at)===day0(Date.now())&&!sesList().some(([,s])=>s.start>p.at)?p.id:null}catch(e){return null}};
const homeNow=()=>{const l=suggest()||[],id=homePick();return{l,x:l.find(x=>x.id===id)||l[0]||null,picked:!!id}};
const aLoad=(l,n,eq)=>loadTxt(l,n,eq)==="BW"?"Bodyweight":loadTxt(l,n,eq);
const HI={mod:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13.5v6M13.5 16.5h6"/>',
  pick:'<path d="M4 7h9M4 12h9M4 17h6"/><path d="M15 16l2.2 2.2L21 14"/>',rand:'<path d="M4 7h3l9 10h4M4 17h3l2.5-2.8M13.5 9.8L16 7h4M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>',
  go:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M6 9l6 6 6-6"/>',tick:'<path d="M5.5 12.5l4.2 4.2L18.5 8"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const hi=(k,z=20,w=2)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${HI[k]}</svg>`;
const hPlay='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

const homeWeek=()=>{const w=weekStart(),t0=day0(Date.now()),l=sesList().filter(([,s])=>s.start>=w);
  return `<section class="hm-w" aria-label="This week"><div class="hm-wh"><h2>This week</h2><span><b>${l.length}</b> of 4 sessions</span></div><div class="hm-wd">${Array.from({length:7},(_,k)=>{const t=day0(w,k),d=new Date(t),did=l.some(([,s])=>day0(s.start)===t);
    return `<div class="${did?"did":""} ${t===t0?"tod":t<t0?"past":""}"><span>${d.toLocaleDateString(undefined,{weekday:"short"})}</span><i>${did?hi("tick",20,2.6)+`<em>${d.getDate()}, trained</em>`:d.getDate()}</i></div>`}).join("")}</div></section>`};

const homeKit=r=>{const kb={},oth={};(r.items||[]).forEach(it=>{const e=exOf(it.ex),l=+it.load||0,n=Math.max(1,+it.n||1);if(!l||e.equip==="bodyweight")return;if(e.equip==="kettlebell")kb[l]=Math.max(kb[l]||0,n);else(oth[e.equip||"other"]=oth[e.equip||"other"]||new Set()).add(l)});
  const ws=Object.keys(kb).map(Number).sort((a,b)=>a-b),o=Object.entries(oth).map(([k,s])=>[...s].sort((a,b)=>a-b).join("/")+" kg "+k);
  return `<div class="hm-k">${ws.length?`<div class="hm-kb">${ws.map(w=>`<span>${bell(w,"kettlebell")}<b>${kb[w]} × ${w} kg</b></span>`).join("")}</div>`:""}${o.length||!ws.length?`<p>${o.length?esc((ws.length?"Plus ":"You'll need ")+o.join(", ")):"Bodyweight only"}</p>`:""}</div>`};

const homeCard=(x,kick,quiet)=>{const its=x.r.items||[],o=!!S.homeL;
  return `<section class="card hm-cd" aria-label="Workout"><div class="hm-ct1"><span>${kick}</span><h2>${esc(x.r.name)}</h2><p>${estMin(x.id,x.r)} min · ${its.length} exercise${its.length===1?"":"s"} · ${num(x.r.rounds,3)} rounds</p></div>
  ${homeKit(x.r)}<p class="hm-why">${x.why.map(esc).join("<br>")}</p>
  <div class="hm-x"><button class="hm-xb" data-a="hlist" aria-expanded="${o}">See the exercises${hi("down")}</button>${o?`<ul>${its.map(it=>{const e=exOf(it.ex);return `<li><span>${esc(e.name)}</span><span>${esc(aLoad(it.load,it.n,e.equip))}</span></li>`}).join("")}</ul>`:""}
  <button class="btn p hm-go ${quiet?"q":""}" data-a="start" data-id="${esc(x.id)}">${hPlay}Start</button></div></section>`};

const homeRun=a=>{normAct(a);const dn=actDone(a),tot=a.items.length*a.rounds,st=lkState(a),i=a.items[a.cur],e=i&&exOf(i.ex);
  return `<section class="card hm-cd" aria-label="Workout in progress"><div class="hm-ct1"><span id="hmst">${rsmState(a)[0]}</span><h2>${esc(a.name)}</h2></div>
  <div class="hm-rt"><b id="hmt">${fmtEl(clk(a))}</b><span>Round ${curRound(a)} of ${a.rounds}<br><strong>${dn}</strong> of ${tot} sets</span></div><div class="hm-rp" aria-hidden="true"><i style="width:${tot?dn/tot*100:0}%"></i></div>
  <p class="hm-nx">${dn>=tot?"All sets done.":i?`<span>${st==="set"?"Now":"Next"}:</span> ${esc(i.name)}, ${esc(aLoad(i.load,i.n,e.equip))}`:""}</p>
  <button class="btn p hm-go" data-a="sresume">${hPlay}Resume</button></section>`};
setInterval(()=>{const t=S.act&&document.getElementById("hmt");if(!t)return;t.textContent=fmtEl(clk(S.act));document.getElementById("hmst").textContent=rsmState(S.act)[0]},1000);

const vHome=()=>{
  if(S.act)return `<div class="hm">${homeWeek()}${homeRun(S.act)}</div>`;
  const t0=day0(Date.now()),did=sesList().filter(([,s])=>s.start>=t0),{x,picked}=homeNow();
  return `<div class="hm">${homeWeek()}${did.map(([id,s])=>`<button class="card hm-dn" data-a="hsee" data-id="${esc(id)}"><i>${hi("tick",20,2.6)}</i><span><b>${esc(s.name)} done</b><small>${sMin(s)} min · ${(s.items||[]).reduce((n,i)=>n+Object.keys(i.done||{}).length,0)} sets</small></span>${hi("go")}</button>`).join("")}
  ${x?homeCard(x,picked?"Your pick for today":did.length?"Next up":"Today's workout",did.length&&!picked):needIn()&&!Object.keys(S.ex).length?awayNote():`<div class="empty">No routines yet. <a href="#routines">Build one</a>, or make a workout just for today.</div>`}
  <button class="btn hm-ot" data-a="hother">${x?"Choose another":"Build one for today"}</button></div>`};

const homeForm=()=>{const {l,x}=homeNow(),rs=l.filter(r=>r.id!==x.id),ago=r=>{const s=lastRun(r.id),n=s?agoD(s.start):-1;return n<0?"not done yet":n===0?"today":n===1?"yesterday":n+" days ago"};
  const opt=(k,a,t,s)=>`<button class="hm-op" data-a="${a}"><i>${hi(k,20,1.7)}</i><span><b>${t}</b><small>${s}</small></span>${hi("go",18)}</button>`;
  return `<div class="hm-sh"><div class="hm-st"><h2>Choose another</h2><button class="hm-xx" data-a="close" aria-label="Close">${hi("x")}</button></div>
  ${rs.length?`<h3>Your routines</h3>${rs.map(r=>`<button class="hm-op r" data-a="hpick" data-id="${esc(r.id)}"><span><b>${esc(r.r.name)}</b><small>${estMin(r.id,r.r)} min · ${(r.r.items||[]).length} exercises · ${ago(r)}</small></span>${hi("go",18)}</button>`).join("")}`:""}
  <h3>Build one for today</h3>${mdList().length?opt("mod","mdbuild","Modules","Do one, or combine a few"):""}${opt("pick","cpick","Pick exercises","Choose them from your library")}${opt("rand","crand","Randomise","Pick the muscles, get a workout")}</div>`};

Object.assign(acts,{
  hlist:()=>{S.homeL=!S.homeL;redraw()},
  hother:()=>{S.sheet={k:"home"};draw()},
  hpick:d=>{try{localStorage.setItem("kb-pick",JSON.stringify({id:d.id,at:Date.now()}))}catch(e){}S.homeL=false;S.sheet=null;draw();scrollTo(0,0)},
  hsee:d=>{S.open["h"+d.id]=true;location.hash="history";route();setTimeout(()=>document.querySelector(`.hct[data-id="${CSS.escape(d.id)}"]`)?.scrollIntoView({block:"center"}),60)},
});
const homeDraw=()=>document.body.classList.toggle("onhome",S.v==="train"&&!inSess());

{const st=document.createElement("style");st.textContent=`
body::before,body::after{transition:opacity .3s}body.onhome::before,body.onhome::after{opacity:0!important}
.hm{display:flex;flex-direction:column;gap:20px;--hmu:#b0abab}.hm h2,.hm-sh h2,.hm-sh h3{margin:0}.hm p{margin:0}.hm .card{margin:0}
body.dk .hm .card{background:#262424;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);border:0;border-radius:24px;backdrop-filter:none;-webkit-backdrop-filter:none}
.hm-wh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:12px;font-size:14px;color:var(--hmu)}.hm-wh h2{font-size:16px;font-weight:600;color:#fff;letter-spacing:0}.hm-wh b{color:#fff;font-weight:600}
.hm-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.hm-wd>div{display:grid;justify-items:center;gap:6px;font-size:12px;color:var(--hmu)}
.hm-wd i{position:relative;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:15px;color:#e4e0e0;border:1px solid rgba(255,255,255,.16)}
.hm-wd .past i{color:var(--hmu)}.hm-wd .tod{color:#fff}.hm-wd .tod i{color:#fff;font-weight:600;border:2px solid #fff}.hm-wd .did i{color:#fff;background:#d83036;border:0}.hm-wd em{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.hm .hm-cd{padding:20px;display:flex;flex-direction:column;gap:14px}.hm-ct1{display:grid;gap:5px}.hm-ct1 span{font-size:14px;color:var(--hmu)}.hm-ct1 h2{font-size:30px;font-weight:600;overflow-wrap:anywhere}.hm-ct1 p{font-size:15px;color:#e4e0e0}
.hm-k{display:grid;gap:8px}.hm-kb{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 16px}.hm-kb span{display:grid;justify-items:center;gap:5px}.hm-kb b{font-size:14px;font-weight:600;line-height:1.2}.hm-k p,.hm .hm-why{font-size:14px;line-height:1.45;color:var(--hmu)}
.hm-x{border-top:1px solid rgba(255,255,255,.09)}.hm-xb{width:100%;min-height:48px;padding:0;border:0;background:none;display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:500;color:#fff}.hm-xb svg{transition:transform .2s}.hm-xb[aria-expanded=true] svg{transform:rotate(180deg)}
.hm-x ul{list-style:none;margin:0;padding:4px 0 14px;display:grid;gap:12px}.hm-x li{display:flex;justify-content:space-between;gap:16px;font-size:14px;line-height:1.3}.hm-x li span+span{flex:none;color:var(--hmu)}
.hm .hm-go{width:100%;min-height:58px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:18px;background:#d83036;border:0;box-shadow:none}.hm .hm-go.q{background:#454040}
body.dk .hm .hm-ot{min-height:52px;border:0;background:transparent;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22);font-size:16px}
.hm-rt{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;font-size:14px;line-height:1.4;color:var(--hmu);text-align:right}.hm-rt b{font-size:56px;line-height:.9;font-weight:500;letter-spacing:-.03em;color:#fff;font-variant-numeric:tabular-nums}.hm-rt strong{color:#fff;font-weight:600}
.hm-rp{height:6px;border-radius:3px;background:#3d3a3a;overflow:hidden}.hm-rp i{display:block;height:100%;border-radius:3px;background:#d83036}.hm .hm-nx{font-size:15px;line-height:1.4}.hm-nx span{color:var(--hmu)}
.hm .hm-dn{width:100%;min-height:72px;padding:14px 16px;display:flex;align-items:center;gap:14px;text-align:left;color:#fff}.hm-dn>i{flex:none;width:38px;height:38px;border-radius:50%;background:#d83036;display:grid;place-items:center}
.hm-dn span,.hm-op span{flex:1;min-width:0;display:grid;gap:2px}.hm-dn b{font-size:16px;font-weight:600;line-height:1.25}.hm-dn small,.hm-op small{font-size:14px;line-height:1.35;color:#b0abab}
.hm-st{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.hm-st h2{font-size:22px;font-weight:600}.hm-xx{width:44px;height:44px;border:0;border-radius:50%;background:#3a3636;color:#fff;display:grid;place-items:center}
.hm-sh h3{font:500 14px/1.4 "Inter Tight",sans-serif;letter-spacing:0;color:#b0abab}.hm-op+h3{margin-top:18px}
.hm-op{width:100%;min-height:58px;padding:7px 0;border:0;background:none;color:#fff;display:flex;align-items:center;gap:14px;text-align:left}.hm-op b{font-size:16px;font-weight:500;line-height:1.3}.hm-op.r{min-height:62px;border-bottom:1px solid rgba(255,255,255,.08)}.hm-op.r b{font-size:17px;font-weight:600}.hm-op>svg,.hm-dn>svg,.hm-xb svg{flex:none}.hm-op i{flex:none;width:40px;height:40px;border-radius:50%;background:#3a3636;display:grid;place-items:center}
body.dk .sheet:has(.hm-sh){background:#262424;backdrop-filter:none;-webkit-backdrop-filter:none}
`;document.head.appendChild(st)}
