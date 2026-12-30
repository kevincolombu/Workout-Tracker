// ===== Breathing guide for rests, and the edge glow =====
// Injected by build.py inside the page's main block (last of the workout parts). At rest a blue circle grows on the
// in-breath and shrinks on the out-breath. The edges of the screen glow red in a set and blue at rest.
// The breath runs off the rest's own start time, so a redraw never makes it jump.

// n: name, s: seconds [in, hold, out, hold], d: one line for the picker. "sigh" takes a second, shorter sip of air on top.
const BRP={
  even:{n:"Slow and even",s:[5,0,5,0],d:"Six breaths a minute, no holding."},
  long:{n:"Long exhale",s:[4,0,6,0],d:"Six breaths a minute, more of it breathing out."},
  box:{n:"Box",s:[4,4,4,4],d:"Equal in, hold, out, hold."},
  s478:{n:"4-7-8",s:[4,7,8,0],d:"A long hold. Better for long rests."},
  sigh:{n:"Double inhale",s:[2,1,6,0],sip:1,d:"A breath in, a short top-up, then a long breath out."},
};
const BRD="even"; // 5-5 beat box breathing for recovery straight after hard intervals: pmc.ncbi.nlm.nih.gov/articles/PMC12622787
let BR=(()=>{try{const v=localStorage.getItem("kb-breathe");return v==="off"||BRP[v]?v:BRD}catch(e){return BRD}})();
const brName=()=>BR==="off"?"Off":BRP[BR].n;
const brTim=p=>p.s.filter((v,i)=>v||i<1).join("-");
const brEase=x=>.5-Math.cos(Math.PI*x)/2;
// Where the breath is at t ms: how full (0 to 1), what to do, seconds left of it.
const brAt=(p,t)=>{const[a,b,c,d]=p.s,T=a+b+c+d;let x=Math.max(0,t)/1000%T;
  if(x<a)return{f:brEase(x/a)*(p.sip?.8:1),w:"Breathe in",n:Math.ceil(a-x)};x-=a;
  if(x<b)return p.sip?{f:.8+.2*brEase(x/b),w:"A bit more",n:Math.ceil(b-x)}:{f:1,w:"Hold",n:Math.ceil(b-x)};x-=b;
  if(x<c)return{f:1-brEase(x/c),w:"Breathe out",n:Math.ceil(c-x)};x-=c;
  return{f:0,w:"Hold",n:Math.ceil(d-x)}};
// The circle itself, and the word that goes with it. Both are filled in by brTick.
const brDisc=()=>BR==="off"?"":`<i class="brd" aria-hidden="true"></i>`;
const brWord=()=>BR==="off"?"":`<span class="brw" aria-hidden="true"></span>`;
const brChip=short=>`<button class="brch" data-a="brpick" aria-label="Breathing pattern: ${esc(brName())}. Change"><i></i>${short&&BR!=="off"?"":"Breathing: "}${esc(brName())}</button>`;

const brState=()=>{const a=S.act;if(!a||S.v!=="train"||S.away||!a.run)return "";if(a.curSince)return "set";return a.restSince&&actDone(a)<a.items.length*a.rounds&&!preStep(a,actDone(a))?"rest":""};
let brRaf=0;
const brTick=()=>{brRaf=0;const st=brState(),b=document.body,pick=S.sheet?.k==="br";
  b.classList.toggle("st-set",st==="set");b.classList.toggle("st-rest",st==="rest");
  if(document.hidden||BR==="off"&&!pick||st!=="rest"&&!pick){b.style.removeProperty("--br");return}
  const now=Date.now(),p=BRP[BR];
  if(p){const x=brAt(p,pick?now-S.sheet.at:restT(S.act)),f=RM?.6:x.f;
    document.querySelectorAll(".brd").forEach(e=>{e.style.transform=`scale(${(.5+.5*f).toFixed(4)})`});
    const w=x.w+" "+x.n;document.querySelectorAll(".brw").forEach(e=>{if(e.textContent!==w)e.textContent=w});
    if(st==="rest")document.getElementById("edge").style.opacity=(.55+.45*f).toFixed(3)}
  brRaf=requestAnimationFrame(brTick)};
const brGo=()=>{const st=brState(),e=document.getElementById("edge");if(st!=="rest"||BR==="off")e.style.opacity="";if(!brRaf)brTick()};
{const e=document.createElement("div");e.id="edge";e.setAttribute("aria-hidden","true");document.body.appendChild(e)}
setInterval(brGo,500);document.addEventListener("visibilitychange",brGo);

// ---- Choosing the pattern: from the rest screen, or anywhere else through acts.brpick ----
const brForm=()=>`<div class="bar brf"><h2>Breathing <em>at rest</em></h2><button class="btn g" data-a="close">Done</button></div>
  <div class="brdemo">${BR==="off"?`<p class="mute">Just the rest timer, no circle to follow.</p>`:`<div class="brbox">${brDisc()}${brWord()}</div>`}</div>
  <div class="brl" role="radiogroup" aria-label="Breathing pattern">${Object.entries(BRP).map(([k,p])=>`<button role="radio" aria-checked="${BR===k}" class="${BR===k?"on":""}" data-a="brset" data-k="${k}"><span><b>${p.n}</b><small>${p.d}</small></span><em class="dot">${brTim(p)}</em></button>`).join("")}<button role="radio" aria-checked="${BR==="off"}" class="${BR==="off"?"on":""}" data-a="brset" data-k="off"><span><b>Off</b><small>Rest timer only.</small></span></button></div>
  <p class="sm mute" style="margin:12px 2px 0">Seconds in, hold, out. Skip the holds if you're still out of breath.</p>`;
Object.assign(acts,{
  brpick:()=>{S.sheet={k:"br",at:Date.now()};draw();brGo()},
  brset:d=>{BR=d.k;try{localStorage.setItem("kb-breathe",BR)}catch(e){}if(S.sheet?.k==="br")S.sheet.at=Date.now();redraw();brGo()},
});

{const st=document.createElement("style");st.textContent=`
:root{--rest:#3d8bff;--rest2:#8fbcff}
#edge{position:fixed;inset:0;z-index:16;pointer-events:none;opacity:0;transition:opacity .5s}
body.st-set #edge{opacity:1;box-shadow:inset 0 0 14px 2px rgba(255,64,72,.95),inset 0 0 60px 6px rgba(226,56,63,.55)}
body.st-rest #edge{opacity:.8;transition:none;box-shadow:inset 0 0 14px 2px rgba(80,152,255,.95),inset 0 0 60px 6px rgba(61,139,255,.5)}
.brd{position:absolute;inset:0;border-radius:50%;transform:scale(.5);will-change:transform;background:radial-gradient(circle at 50% 45%,rgba(61,139,255,.62),rgba(37,99,220,.5) 62%,rgba(61,139,255,.28) 100%);box-shadow:0 0 34px rgba(61,139,255,.4)}
.brw{color:var(--rest2);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.brch{display:inline-flex;align-items:center;gap:8px;min-height:44px;border:0;background:none;color:var(--mute);font:inherit;font-size:13px;padding:0 10px}
.brch i{width:10px;height:10px;border-radius:50%;background:var(--rest)}
.brdemo{height:200px;display:grid;place-items:center;text-align:center}
.brbox{position:relative;width:180px;height:180px;display:grid;place-items:center}.brbox .brw{position:relative;color:#fff;font-size:17px}
.brl{display:grid;gap:6px}
.brl button{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;min-height:56px;padding:10px 14px;border:0;border-radius:16px;background:rgba(255,255,255,.05);color:var(--ink);font:inherit}
.brl button.on{background:rgba(61,139,255,.2);box-shadow:inset 0 0 0 1.5px var(--rest)}
.brl b{display:block;font-weight:600}.brl small{display:block;font-size:13px;color:var(--mute)}.brl em{font-style:normal;font-size:17px;color:var(--rest2);white-space:nowrap}
`;document.head.appendChild(st)}
{const st=document.createElement("style");st.textContent=`
.xt.brx{position:relative;flex:none;width:116px;height:116px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.xt.brx>:not(.brd){position:relative}.xt.brx b,.xt.brx .brw{color:#fff}.xt.brx .brw{animation:none;font-size:12.5px}
.nowg:has(.xt){min-height:116px}.xt.rest span{color:var(--rest2)}
.now .brch{margin:4px 0 -10px;padding:0}.brf h2 em{color:var(--rest2)!important}
`;document.head.appendChild(st)}
// The Account screen (src/account.js) draws every card in ACCT, once it's part of the build.
setTimeout(()=>{if(typeof ACCT!=="undefined")ACCT.push(()=>`<div class="card"><h3>Breathing at rest</h3><p class="sm mute" style="margin:4px 0 10px">${BR==="off"?"Off. You see the rest timer only.":esc(BRP[BR].n)+", "+brTim(BRP[BR])+" seconds."}</p><button class="btn" data-a="brpick">Change pattern</button></div>`)});
