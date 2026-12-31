// ===== Workouts tab: routines, modules, My Exercises and the full Library, switched by a sliding pill or a sideways swipe =====
// S.lib is the side showing: "r" routines, "m" modules, "e" My Exercises, "l" Library. The tab always opens on routines (its address is still #library).
// The Library is every exercise there is: the ones saved here plus the built-in moves in standard.js. A star puts one in My Exercises.
// Taking one out only sets off:true on it, so routines, history and edits are kept and the star brings it back. Injected by build.py after fuel.js.
const LIBS=["r","m","e","l"],libSide=()=>LIBS.includes(S.lib)?S.lib:"r";
const usedIn=id=>{const ids=[id,...(S.ex[id]?.aliases||[])];return rtList().filter(([,r])=>(r.items||[]).some(i=>ids.includes(i.ex)))};
// Routine names are links in the Library. Elsewhere, or while a routine is being edited, they're plain text so nothing in progress is lost.
const usedHTML=id=>{const l=usedIn(id);if(!l.length)return `<div class="usin mute">Not in any routine yet</div>`;
  return `<div class="usin"><span class="mute">Used in</span>${l.map(([rid,r])=>S.v==="library"&&!S.er?`<button class="chip" data-a="librt" data-id="${esc(rid)}">${esc(r.name)}</button>`:`<span class="chip">${esc(r.name)}</span>`).join("")}</div>`};
const vLibR=()=>rtList().map(([id,r])=>`<button class="lrow" data-a="redit" data-id="${esc(id)}"><span class="t"><h3>${esc(r.name)}</h3><span class="sm mute">${(r.items||[]).length} exercise${(r.items||[]).length===1?"":"s"} · ${r.rounds||3} rounds</span></span><span class="mute">Edit</span></button>`).join("")||`<div class="empty">No routines yet. Tap + to make one.</div>`;
const vLibE=()=>`${filt()}<div id="ll">${libList()}</div><p class="sm mute">“To confirm” marks names still waiting on your answers in the routines doc.</p>`;
const mineN=()=>Object.values(S.ex).filter(e=>!e.off).length;
const vLibL=()=>`<p class="sm mute lbhint">Tap the star, or swipe left, to add a move to My Exercises.</p>${filt()}<div id="ll">${libList()}</div>`;
// ---- My Exercises and the Library rows ----
const starB=(id,on,name)=>`<button class="star${on?" on":""}" data-a="star" data-id="${esc(id)}" aria-pressed="${on}" aria-label="${on?"Remove "+esc(name)+" from":"Add "+esc(name)+" to"} My Exercises"><svg viewBox="0 0 24 24" width="22" height="22" fill="${on?"currentColor":"none"}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/></svg></button>`;
const swRow=(id,on,row)=>{const k="x"+id;return `<div class="sww xsw"><div class="swa"><button class="${on?"rm":"ad"}" data-a="star" data-id="${esc(id)}">${on?"Remove":"Add"}</button></div><div class="xsl" data-sw="${esc(k)}" data-sww="96"${S.swiped===k?' style="transform:translateX(-96px)"':""}>${row}</div></div>`};
const lbMatch=e=>(!S.tag||(e.tags||[]).includes(S.tag))&&(!S.mus||[...(e.m1||[]),...(e.m2||[])].includes(S.mus))&&(!S.q||[e.name,...(e.aliasNames||[])].join(" ").toLowerCase().includes(S.q.trim().toLowerCase()));
const lbAll=()=>[...Object.entries(S.ex).map(([id,e])=>[id,e,!e.off]),...stdLeft().map(x=>[x.id,stdDoc(x),false])];
const lbRow=([id,e,on])=>{const op=S.stdOp?.has(id),mus=(e.m1||[]).map(cap).join(", ");return swRow(id,on,`<div class="stdr${op?" op":""}"><div class="sth"><button class="sto" data-a="stdop" data-id="${esc(id)}" aria-expanded="${!!op}">${bell(e.load,e.equip)}<span class="t"><strong>${esc(e.name)}</strong><span class="sm mute">${esc([stdById[id]?STLV[stdById[id].lv]:"",mus].filter(Boolean).join(" · "))}</span></span></button>${starB(id,on,e.name)}</div>${op?`<div class="stb xn">${musLine(e)}<p>${esc(e.how||"No description yet.")}</p>${gSteps(id)}${lines(e.cues).length?`<h4>Form cues</h4><ul>${li(lines(e.cues))}</ul>`:""}${lines(e.mistakes).length?`<h4>Common mistakes</h4><ul>${li(lines(e.mistakes))}</ul>`:""}${gMore(id)}<p class="sm mute" style="margin-top:10px">${on?"Set to":"Starts at"} ${esc(loadTxt(e.load,e.n,e.equip))} · ${esc(amtTxt(e.amount,e.unit,e.perSide,e.sets))}.</p></div>`:""}</div>`)};
const libList=()=>{if(S.v==="library"&&libSide()==="l")return lbAll().filter(x=>lbMatch(x[1])).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(lbRow).join("")||`<div class="empty">No exercises match.</div>`;
  const hit=S.q||S.tag||S.mus?lbAll().filter(x=>!x[2]&&lbMatch(x[1])):[];
  return filtered().map(x=>swRow(x[0],true,libRow(x))).join("")+(hit.length?`<h4 class="stg">In the Library</h4>${hit.map(lbRow).join("")}`:"")||`<div class="empty">${S.q||S.tag||S.mus?"No exercises match.":`Nothing here yet. Star the moves you do in the <button class="exl" data-a="libgo" data-s="l">Library</button>.`}</div>`};
const vLib=()=>{if(S.er)return vREdit();const q=libSide(),sl=S.libFx;S.libFx="";
  return `<div class="lbar" id="lbar"><div class="lseg" role="group" aria-label="Show">${[["r","Routines",rtList().length],["m","Modules",mdList().length],["e","My Exercises",mineN()],["l","Library",lbAll().length]].map(([k,n,c])=>`<button class="${k===q?"on":""}" aria-pressed="${k===q}" data-a="libgo" data-s="${k}">${n} <small>${c}</small></button>`).join("")}</div><button class="ladd" data-a="libadd" aria-label="${{r:"New routine",m:"New module",e:"Add exercise",l:"Add exercise"}[q]}">${chev("M12 5v14M5 12h14")}</button></div><div id="libv" class="${sl?"lfx"+sl:""}">${needIn()&&!Object.keys(S.ex).length?awayNote():{r:vLibR,m:vLibM,e:vLibE,l:vLibL}[q]()}</div>`};
const libAddForm=()=>`<div class="bar"><h2>Add exercise</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:10px"><button class="btn big" data-a="enew">New exercise</button><button class="btn big" data-a="efromlink">From a video link</button></div>`;
const libGo=s=>{const from=LIBS.indexOf(libSide()),to=LIBS.indexOf(s);if(to===from)return;S.lib=s;S.hold=null;S.libFx=to>from?"R":"L";const b=document.getElementById("lbar"),top=b?b.parentElement.getBoundingClientRect().top+scrollY-12:0;draw();if(scrollY>top)scrollTo(0,Math.max(0,top))};
Object.assign(acts,{
  // One star for both lists. Taking one out keeps the exercise itself, so it can always be undone.
  star:async d=>{const id=d.id,e=S.ex[id];S.swiped=null;
    if(!S.db){toast("Not connected, nothing saved");return}
    if(e&&!e.off){const was=JSON.parse(JSON.stringify(e));await put("exercises/"+id,{...was,off:true});draw();undoBar("Removed from My Exercises",()=>put("exercises/"+id,was));return}
    if(e){const x=JSON.parse(JSON.stringify(e));delete x.off;await put("exercises/"+id,x)}else if(!stdById[id]||!await stdAdd([stdById[id]]))return;
    draw();toast(S.ex[id].name+" added to My Exercises")},
  libgo:d=>libGo(d.s),
  libadd:()=>{if(libSide()==="r"){acts.rnew();scrollTo(0,0)}else if(libSide()==="m")acts.mdnew();else{S.sheet={k:"libadd"};draw()}},
  librt:d=>{S.sheet=null;acts.redit(d);scrollTo(0,0)},
});

// Swipe: the content and the pill follow the finger, then settle on whichever side it was thrown to.
let LG=null;
// f is a place along the pill's row: 0 is the first side, 1 the second, 1.4 is part-way to the third.
const libAt=f=>{const b=[...document.querySelectorAll(".lseg button")],i=Math.min(b.length-2,Math.floor(f)),x=b[i],y=b[i+1],k=f-i;return x&&y?[x.offsetLeft+(y.offsetLeft-x.offsetLeft)*k,x.offsetTop,x.offsetWidth+(y.offsetWidth-x.offsetWidth)*k,x.offsetHeight]:null};
const libPill=(f,ease)=>{const p=document.querySelector(".lseg .pl"),v=p&&libAt(f);if(!v)return;p.style.transition=ease?"":"none";p.style.transform=`translate(${v[0]}px,${v[1]}px)`;p.style.width=v[2]+"px"};
const scrollsX=el=>{for(;el&&el!==app;el=el.parentElement)if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;return false};
app.addEventListener("touchstart",ev=>{LG=null;const t=ev.touches[0];if(ev.touches.length>1||S.v!=="library"||S.er||S.sheet||!document.getElementById("libv"))return;
  if(t.clientX<28||t.clientX>innerWidth-28||ev.target.closest("input,select,textarea,.lbar,.xsw")||scrollsX(ev.target))return; // the screen edges belong to the iPhone's back gesture
  LG={x:t.clientX,y:t.clientY,at:Date.now(),on:false,dx:0}},{passive:true});
app.addEventListener("touchmove",ev=>{if(!LG)return;const t=ev.touches[0],dx=t.clientX-LG.x,dy=t.clientY-LG.y,v=document.getElementById("libv");if(!v){LG=null;return}
  if(!LG.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){LG=null;return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.4)return;LG.on=true;hCancel();v.style.transition="none"}
  ev.preventDefault();const i=LIBS.indexOf(libSide()),ok=!!LIBS[i-Math.sign(dx)],w=innerWidth;LG.dx=ok?dx:0;
  if(!RM)v.style.transform=`translateX(${ok?dx:dx*.15}px)`;v.style.opacity=ok?1-Math.min(.6,Math.abs(dx)/w):1;
  libPill(i-Math.max(-1,Math.min(1,LG.dx/w)))},{passive:false});
// A swipe on a row isn't a tap, and a tap on a row that's swiped open just closes it.
document.addEventListener("click",ev=>{if(!ev.target.closest(".xsl"))return;const open=String(S.swiped??"")[0]==="x";if(!S.swFired&&!open)return;ev.stopImmediatePropagation();ev.preventDefault();if(open&&!S.swFired){S.swiped=null;redraw()}},true);
const libEnd=ev=>{const g=LG;LG=null;if(!g?.on)return;S.swFired=true;setTimeout(()=>S.swFired=false,60);const v=document.getElementById("libv"),d=Math.abs(g.dx),fast=d>30&&d/(Date.now()-g.at)>.45;
  if(ev.type==="touchend"&&(fast||d>innerWidth*.3)){const i=LIBS.indexOf(libSide());S.pills.lib=libAt(i-Math.max(-1,Math.min(1,g.dx/innerWidth)));libGo(LIBS[i-Math.sign(g.dx)]);return}
  if(v){v.style.transition="transform .25s ease,opacity .25s ease";v.style.transform="";v.style.opacity=""}libPill(LIBS.indexOf(libSide()),true)};
app.addEventListener("touchend",libEnd);app.addEventListener("touchcancel",libEnd);

{const st=document.createElement("style");st.textContent=`
.lbar{position:sticky;top:calc(8px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:10px;align-items:center;margin-bottom:16px}
.lseg{position:relative;flex:1;display:grid;grid-template-columns:auto auto auto auto;justify-content:space-between;padding:5px;border-radius:99px;background:rgba(46,42,42,.72);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 6px 20px rgba(0,0,0,.3)}
.lseg button{position:relative;z-index:1;border:0;background:none;min-height:46px;padding:0 9px;font-size:14px;white-space:nowrap;line-height:1.15;border-radius:99px;font-weight:500;color:#fff;mix-blend-mode:difference}
.lseg button small{display:block;font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
@media(max-width:400px){.lseg button{font-size:13px;padding:0 6px;letter-spacing:-.01em}}@media(max-width:350px){.lseg button{font-size:12px;padding:0 3px}}
.lseg .pl{background:#fff;box-shadow:none}
.ladd{flex:none;width:54px;height:54px;border:0;border-radius:50%;background:var(--act);color:#fff;display:grid;place-items:center;padding:0;box-shadow:0 6px 20px rgba(0,0,0,.3)}.ladd svg{width:24px;height:24px}
html{overflow-x:clip}
#libv{touch-action:pan-y;min-height:60vh}
@keyframes lfxR{from{transform:translateX(60px);opacity:0}}@keyframes lfxL{from{transform:translateX(-60px);opacity:0}}
.lfxR{animation:lfxR .32s cubic-bezier(.2,.9,.3,1)}.lfxL{animation:lfxL .32s cubic-bezier(.2,.9,.3,1)}
@media(prefers-reduced-motion:reduce){.lfxR,.lfxL{animation:none}}
.usin{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;margin:10px 0 2px}.usin .chip{font-size:13px}
.xsw{margin-bottom:10px;border-radius:20px}.xsw .xsl{position:relative;z-index:1;touch-action:pan-y;transition:transform .32s cubic-bezier(.2,.9,.3,1);user-select:none;-webkit-user-select:none}.xsw .lwrap,.xsw .stdr{margin:0;border-radius:20px}.xsw .stdr{background:var(--row)}
.xsw .swa button{width:96px;border-radius:0 20px 20px 0}.xsw .swa .ad{background:#1b8748}
.star{flex:none;width:46px;height:46px;border:0;border-radius:50%;background:none;color:var(--mute);display:grid;place-items:center;padding:0}.star.on{color:var(--star,#f0b429)}body:not(.dk) .star.on{--star:#b97a00}
.star:active{transform:scale(.88)}.lbhint{margin:0 2px 12px}
.exl{border:0;background:none;padding:6px 0;margin:-6px 0;text-align:left;font-weight:600;color:var(--ink);text-decoration:underline;text-decoration-color:rgba(255,255,255,.3);text-underline-offset:4px}
`;document.head.appendChild(st)}
