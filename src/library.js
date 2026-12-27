// ===== Library tab: routines, modules and exercises under one tab, switched by a sliding pill or a sideways swipe =====
// S.lib is the side showing: "r" routines, "m" modules, "e" exercises. The tab always opens on routines. Injected by build.py after fuel.js.
const LIBS=["r","m","e"],libSide=()=>LIBS.includes(S.lib)?S.lib:"r";
const usedIn=id=>{const ids=[id,...(S.ex[id]?.aliases||[])];return rtList().filter(([,r])=>(r.items||[]).some(i=>ids.includes(i.ex)))};
// Routine names are links in the Library. Elsewhere, or while a routine is being edited, they're plain text so nothing in progress is lost.
const usedHTML=id=>{const l=usedIn(id);if(!l.length)return `<div class="usin mute">Not in any routine yet</div>`;
  return `<div class="usin"><span class="mute">Used in</span>${l.map(([rid,r])=>S.v==="library"&&!S.er?`<button class="chip" data-a="librt" data-id="${esc(rid)}">${esc(r.name)}</button>`:`<span class="chip">${esc(r.name)}</span>`).join("")}</div>`};
const vLibR=()=>rtList().map(([id,r])=>`<button class="lrow" data-a="redit" data-id="${esc(id)}"><span class="t"><h3>${esc(r.name)}</h3><span class="sm mute">${(r.items||[]).length} exercise${(r.items||[]).length===1?"":"s"} · ${r.rounds||3} rounds</span></span><span class="mute">Edit</span></button>`).join("")||`<div class="empty">No routines yet. Tap + to make one.</div>`;
const vLibE=()=>`${filt()}<div id="ll">${filtered().map(libRow).join("")||`<div class="empty">No exercises match.</div>`}</div><p class="sm mute">“To confirm” marks names still waiting on your answers in the routines doc.</p>`;
const vLib=()=>{if(S.er)return vREdit();const q=libSide(),sl=S.libFx;S.libFx="";
  return `<div class="lbar" id="lbar"><div class="lseg" role="group" aria-label="Show">${[["r","Routines",rtList().length],["m","Modules",mdList().length],["e","Exercises",Object.keys(S.ex).length]].map(([k,n,c])=>`<button class="${k===q?"on":""}" aria-pressed="${k===q}" data-a="libgo" data-s="${k}">${n} <small>${c}</small></button>`).join("")}</div><button class="ladd" data-a="libadd" aria-label="${{r:"New routine",m:"New module",e:"Add exercise"}[q]}">${chev("M12 5v14M5 12h14")}</button></div><div id="libv" class="${sl?"lfx"+sl:""}">${needIn()&&!Object.keys(S.ex).length?awayNote():{r:vLibR,m:vLibM,e:vLibE}[q]()}</div>`};
const libAddForm=()=>`<div class="bar"><h2>Add exercise</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:10px"><button class="btn big" data-a="enew">New exercise</button><button class="btn big" data-a="efromlink">From a video link</button></div>`;
const libGo=s=>{const from=LIBS.indexOf(libSide()),to=LIBS.indexOf(s);if(to===from)return;S.lib=s;S.hold=null;S.libFx=to>from?"R":"L";const b=document.getElementById("lbar"),top=b?b.parentElement.getBoundingClientRect().top+scrollY-12:0;draw();if(scrollY>top)scrollTo(0,Math.max(0,top))};
Object.assign(acts,{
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
  if(t.clientX<28||t.clientX>innerWidth-28||ev.target.closest("input,select,textarea,.lbar")||scrollsX(ev.target))return; // the screen edges belong to the iPhone's back gesture
  LG={x:t.clientX,y:t.clientY,at:Date.now(),on:false,dx:0}},{passive:true});
app.addEventListener("touchmove",ev=>{if(!LG)return;const t=ev.touches[0],dx=t.clientX-LG.x,dy=t.clientY-LG.y,v=document.getElementById("libv");if(!v){LG=null;return}
  if(!LG.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){LG=null;return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.4)return;LG.on=true;hCancel();v.style.transition="none"}
  ev.preventDefault();const i=LIBS.indexOf(libSide()),ok=!!LIBS[i-Math.sign(dx)],w=innerWidth;LG.dx=ok?dx:0;
  if(!RM)v.style.transform=`translateX(${ok?dx:dx*.15}px)`;v.style.opacity=ok?1-Math.min(.6,Math.abs(dx)/w):1;
  libPill(i-Math.max(-1,Math.min(1,LG.dx/w)))},{passive:false});
const libEnd=ev=>{const g=LG;LG=null;if(!g?.on)return;S.swFired=true;setTimeout(()=>S.swFired=false,60);const v=document.getElementById("libv"),d=Math.abs(g.dx),fast=d>30&&d/(Date.now()-g.at)>.45;
  if(ev.type==="touchend"&&(fast||d>innerWidth*.3)){const i=LIBS.indexOf(libSide());S.pills.lib=libAt(i-Math.max(-1,Math.min(1,g.dx/innerWidth)));libGo(LIBS[i-Math.sign(g.dx)]);return}
  if(v){v.style.transition="transform .25s ease,opacity .25s ease";v.style.transform="";v.style.opacity=""}libPill(LIBS.indexOf(libSide()),true)};
app.addEventListener("touchend",libEnd);app.addEventListener("touchcancel",libEnd);

{const st=document.createElement("style");st.textContent=`
.lbar{position:sticky;top:calc(8px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:10px;align-items:center;margin-bottom:16px}
.lseg{position:relative;flex:1;display:grid;grid-template-columns:repeat(3,1fr);padding:5px;border-radius:99px;background:rgba(46,42,42,.72);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 6px 20px rgba(0,0,0,.3)}
.lseg button{position:relative;z-index:1;border:0;background:none;min-height:46px;padding:0 4px;font-size:15px;line-height:1.15;border-radius:99px;font-weight:500;color:#fff;mix-blend-mode:difference}
.lseg button small{display:block;font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
@media(max-width:360px){.lseg button{font-size:13.5px}}
.lseg .pl{background:#fff;box-shadow:none}
.ladd{flex:none;width:54px;height:54px;border:0;border-radius:50%;background:var(--act);color:#fff;display:grid;place-items:center;padding:0;box-shadow:0 6px 20px rgba(0,0,0,.3)}.ladd svg{width:24px;height:24px}
html{overflow-x:clip}
#libv{touch-action:pan-y;min-height:60vh}
@keyframes lfxR{from{transform:translateX(60px);opacity:0}}@keyframes lfxL{from{transform:translateX(-60px);opacity:0}}
.lfxR{animation:lfxR .32s cubic-bezier(.2,.9,.3,1)}.lfxL{animation:lfxL .32s cubic-bezier(.2,.9,.3,1)}
@media(prefers-reduced-motion:reduce){.lfxR,.lfxL{animation:none}}
.usin{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;margin:10px 0 2px}.usin .chip{font-size:13px}
.exl{border:0;background:none;padding:6px 0;margin:-6px 0;text-align:left;font-weight:600;color:var(--ink);text-decoration:underline;text-decoration-color:rgba(255,255,255,.3);text-underline-offset:4px}
`;document.head.appendChild(st)}
