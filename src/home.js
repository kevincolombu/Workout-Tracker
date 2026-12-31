// ===== Home, 31 Dec 2026 =====
// The swipeable "Start a session" section, with dark workout cards instead of the red glass. Only a card's Start button
// starts the clock. While a workout runs in the background the section gives way to one card with Resume.
// The rest of Home (active minutes, dates, this week) is the original page in artifact.html.
const aLoad=(l,n,eq)=>loadTxt(l,n,eq)==="BW"?"Bodyweight":loadTxt(l,n,eq);
const HI={down:'<path d="M6 9l6 6 6-6"/>'};
const hi=(k,z=20,w=2)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${HI[k]}</svg>`;
const hPlay='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

const homeKit=r=>{const kb={},oth={};(r.items||[]).forEach(it=>{const e=exOf(it.ex),l=+it.load||0,n=Math.max(1,+it.n||1);if(!l||e.equip==="bodyweight")return;if(e.equip==="kettlebell")kb[l]=Math.max(kb[l]||0,n);else(oth[e.equip||"other"]=oth[e.equip||"other"]||new Set()).add(l)});
  const ws=Object.keys(kb).map(Number).sort((a,b)=>a-b),o=Object.entries(oth).map(([k,s])=>[...s].sort((a,b)=>a-b).join("/")+" kg "+k);
  return `<div class="hm-k">${ws.length?`<div class="hm-kb">${ws.map(w=>`<span>${bell(w,"kettlebell")}<b>${kb[w]} × ${w} kg</b></span>`).join("")}</div>`:""}${o.length||!ws.length?`<p>${o.length?esc((ws.length?"Plus ":"You'll need ")+o.join(", ")):"Bodyweight only"}</p>`:""}</div>`};

const homeCard=(x,kick)=>{const its=x.r.items||[],o=S.homeL===x.id;
  return `<section class="card sug hm-cd" aria-label="${esc(x.r.name)}"><div class="hm-ct1"><span>${kick}</span><h2>${esc(x.r.name)}</h2><p>${estMin(x.id,x.r)} min · ${its.length} exercise${its.length===1?"":"s"} · ${num(x.r.rounds,3)} rounds</p></div>
  ${homeKit(x.r)}<p class="hm-why">${x.why.map(esc).join("<br>")}</p>
  <div class="hm-x"><button class="hm-xb" data-a="hlist" data-id="${esc(x.id)}" aria-expanded="${o}">See the exercises${hi("down")}</button>${o?`<ul>${its.map(it=>{const e=exOf(it.ex);return `<li><span>${esc(e.name)}</span><span>${esc(aLoad(it.load,it.n,e.equip))}</span></li>`}).join("")}</ul>`:""}
  <button class="btn p hm-go" data-a="start" data-id="${esc(x.id)}">${hPlay}Start</button></div></section>`};

const homeRun=a=>{normAct(a);const dn=actDone(a),tot=a.items.length*a.rounds,st=lkState(a),i=a.items[a.cur],e=i&&exOf(i.ex);
  return `<section class="card hm-cd hm-run" aria-label="Workout in progress"><div class="hm-ct1"><span id="hmst">${rsmState(a)[0]}</span><h2>${esc(a.name)}</h2></div>
  <div class="hm-rt"><b id="hmt">${fmtEl(clk(a))}</b><span>Round ${curRound(a)} of ${a.rounds}<br><strong>${dn}</strong> of ${tot} sets</span></div><div class="hm-rp" aria-hidden="true"><i style="width:${tot?dn/tot*100:0}%"></i></div>
  <p class="hm-nx">${dn>=tot?"All sets done.":i?`<span>${st==="set"?"Now":"Next"}:</span> ${esc(i.name)}, ${esc(aLoad(i.load,i.n,e.equip))}`:""}</p>
  <button class="btn p hm-go" data-a="sresume">${hPlay}Resume</button></section>`};
setInterval(()=>{const t=S.act&&document.getElementById("hmt");if(!t)return;t.textContent=fmtEl(clk(S.act));document.getElementById("hmst").textContent=rsmState(S.act)[0]},1000);

const homeArr=(c,a,l,d)=>`<button class="ca ${c}" data-a="${a}" aria-label="${l}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
const homeStart=sg=>{if(S.act)return homeRun(S.act);const o=!S.ssC,n=sg?sg.length:0,did=sesList().some(([,s])=>s.start>=day0(Date.now()));
  return `<section class="ss hm ${o?"open done":""}"><button class="ssh" data-a="sstog" aria-expanded="${o}"><span class="sst"><h3>Start a session</h3><small class="mute">${n?n+" workouts · or build your own":"Build your own"}</small></span><i aria-hidden="true">${hi("down")}</i></button><div class="ssb"><div class="ssi">${n?`<div class="carw" id="carw">${n>1?homeArr("l","carp","Previous workout","M15 5l-7 7 7 7")+homeArr("r","carn","Next workout","M9 5l7 7-7 7"):""}<div class="car" id="car">${sg.map((x,j)=>homeCard(x,j?"Option "+(j+1)+" of "+n:did?"Next up":"Today's workout")).join("")}</div></div>
  <div class="cnav"><div class="cdots">${sg.map((_,j)=>`<i class="${j===(S.car||0)?"on":""}" data-a="cargo" data-j="${j}"></i>`).join("")}</div></div>`
  :needIn()&&!Object.keys(S.ex).length?awayNote():`<div class="empty">No routines yet. <a href="#routines">Build one</a> or make a bespoke session below.</div>`}
${mdCard()}<div class="card bes"><div><h3>Bespoke session</h3><div class="sm mute">Build one just for today.</div></div><div class="besb"><button class="btn" data-a="cpick">Pick exercises</button><button class="btn" data-a="crand">Randomise by muscle</button></div></div></div></div></section>`};

Object.assign(acts,{hlist:d=>{S.homeL=S.homeL===d.id?null:d.id;redraw()}});
const homeDraw=()=>document.body.classList.toggle("onhome",S.v==="train"&&!inSess());

{const st=document.createElement("style");st.textContent=`
body::before,body::after{transition:opacity .3s}body.onhome::before,body.onhome::after{opacity:0!important}
.hm h2,.hm-run h2{margin:0}.hm p,.hm-run p{margin:0}
/* a quiet neutral panel holds the red bar and the workout cards; shut, only the bar is left */
.ss.hm{padding:0;border-radius:30px;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;transition:background .3s,box-shadow .3s}.ss.hm.open{padding:8px;margin:4px -8px 14px;background:rgba(var(--w),.045);box-shadow:inset 0 0 0 1px rgba(var(--w),.07)}
body .ss.hm .ssh{padding:14px 14px 14px 18px;border-radius:22px;margin:0;color:#fff;background:var(--act)!important;box-shadow:none!important}.ss.hm.open .ssh{margin-bottom:8px!important}body .ss.hm .ssh h3{font-size:20px;color:#fff!important}body .ss.hm .ssh small{color:rgba(255,255,255,.88)!important}body .ss.hm .ssh>i{background:rgba(255,255,255,.2);color:#fff}.ss.hm .ssh::after{display:none}.ss.hm .ssi .mute{color:var(--mute)}
body .ss.hm .card,body.dk .ss.hm .card,body.dk .ss.hm .sug,body .hm-run,body.dk .hm-run{color:var(--ink);background:var(--hcard);box-shadow:inset 0 0 0 1px var(--line);border:0;border-radius:24px;backdrop-filter:none;-webkit-backdrop-filter:none}
body .ss.hm .bes .btn,body.dk .ss.hm .bes .btn:not(.p):not(.g){background:rgba(var(--w),.08);color:var(--ink)}
body .ss.hm .ca,body.dk .ss.hm .ca{background:rgba(var(--w),.12);color:var(--ink);top:12px;margin:0;width:36px;height:36px;opacity:1;backdrop-filter:none;-webkit-backdrop-filter:none}.ss.hm .ca::after{inset:-5px}.ss.hm .ca.l{left:auto;right:58px}.ss.hm .ca.r{right:14px}
.ss.hm .cdots i::before{background:rgba(var(--w),.3)}.ss.hm .cdots i.on::before{background:var(--ink)}
.ss.hm .car{align-items:flex-start}
.hm-cd{padding:20px!important;display:flex;flex-direction:column;gap:14px}.hm-run{margin:0 0 16px}.hm-ct1{display:grid;gap:5px}.hm-ct1 span{font-size:14px;color:var(--mute)}.sug .hm-ct1 span{padding-right:92px}.hm-ct1 h2{font-size:28px;font-weight:600;line-height:1.1;overflow-wrap:anywhere}.hm-ct1 p{font-size:15px;color:var(--ink);opacity:.88}
.hm-k{display:grid;gap:8px}.hm-kb{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 16px}.hm-kb span{display:grid;justify-items:center;gap:5px}.hm-kb b{font-size:14px;font-weight:600;line-height:1.2}.hm-k p,.hm .hm-why{font-size:14px;line-height:1.45;color:var(--mute)}
.hm-x{border-top:1px solid var(--line)}.hm-xb{width:100%;min-height:48px;padding:0;border:0;background:none;display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:500;color:var(--ink)}.hm-xb svg{flex:none;transition:transform .2s}.hm-xb[aria-expanded=true] svg{transform:rotate(180deg)}
.hm-x ul{list-style:none;margin:0;padding:4px 0 14px;display:grid;gap:12px}.hm-x li{display:flex;justify-content:space-between;gap:16px;font-size:14px;line-height:1.3}.hm-x li span+span{flex:none;color:var(--mute)}
.hm-cd .hm-go{width:100%;min-height:58px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:18px;background:var(--act);border:0;box-shadow:none}
.hm-rt{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;font-size:14px;line-height:1.4;color:var(--mute);text-align:right}.hm-rt b{font-size:56px;line-height:.9;font-weight:500;letter-spacing:-.03em;color:var(--ink);font-variant-numeric:tabular-nums}.hm-rt strong{color:var(--ink);font-weight:600}
.hm-rp{height:6px;border-radius:3px;background:var(--track);overflow:hidden}.hm-rp i{display:block;height:100%;border-radius:3px;background:var(--act)}.hm-nx{font-size:15px;line-height:1.4}.hm-nx span{color:var(--mute)}
`;document.head.appendChild(st)}
