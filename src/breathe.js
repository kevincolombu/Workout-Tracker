// ===== Breathing guide for rests, and the edge glow =====
// Injected by build.py inside the page's main block (last of the workout parts). At rest a blue line unfolds into a
// triangle, a square and on to an octagon on the in-breath, and folds back on the out-breath. The edges of the screen glow red in a set and blue at rest.
// The breath runs off the rest's own start time, so a redraw never makes it jump.

// A rest is a minute: a beep every 15 s and a double one when it's up. It's a guide, so the timer keeps counting after that.
const REST=60000,RESTN=15000;
const restCue=(a,t)=>{if(S.rb!==a.restSince){S.rb=a.restSince;S.rbs=0}
  const k=Math.floor(Math.min(t,REST)/RESTN);if(k>S.rbs){S.rbs=k;beep(k*RESTN>=REST?2:1)}};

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
  if(x<a)return{f:x/a*(p.sip?5/6:1),w:"Breathe in",n:Math.ceil(a-x)};x-=a;
  if(x<b)return p.sip?{f:5/6+x/b/6,w:"A bit more",n:Math.ceil(b-x)}:{f:1,w:"Hold",n:Math.ceil(b-x)};x-=b;
  if(x<c)return{f:1-x/c,w:"Breathe out",n:Math.ceil(c-x)};x-=c;
  return{f:0,w:"Hold",n:Math.ceil(d-x)}};
// The shape. Every step shares the same base side; a new side opens from the top of the shape before it.
// Points run from the bottom left, over the top, to the bottom right, in a 200 x 200 box.
const BRS=74,BRX=8,brGon=n=>{if(n===2)return[[100-BRS/2,190],[100+BRS/2,190]];
  const a=BRS/2/Math.tan(Math.PI/n),R=BRS/2/Math.sin(Math.PI/n);
  return Array.from({length:n},(_,k)=>{const t=Math.PI/2+Math.PI/n+k*2*Math.PI/n;return[100+R*Math.cos(t),190-a+R*Math.sin(t)]})};
const brSplit=v=>{const n=v.length,h=n>>1;return n%2?[...v.slice(0,h+1),...v.slice(h)]:[...v.slice(0,h),[(v[h-1][0]+v[h][0])/2,(v[h-1][1]+v[h][1])/2],...v.slice(h)]};
const BRG=Array.from({length:BRX+1},(_,n)=>n<2?null:brGon(n)),BRM=BRG.map((v,n)=>v&&n<BRX?brSplit(v):null);
const brPath=v=>"M"+v.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+"Z";
// f: 0 is the line, 1 is the octagon. n: the last shape already passed.
const brShape=f=>{const z=2+(BRX-2)*Math.max(0,Math.min(1,f)),n=Math.min(BRX-1,Math.floor(z)),e=brEase(z-n),B=BRG[n+1];
  return{n,d:brPath(BRM[n].map((a,i)=>[a[0]+(B[i][0]-a[0])*e,a[1]+(B[i][1]-a[1])*e]))}};
// The shape on the page, and the word that goes with it. Both are filled in by brTick.
const brDisc=()=>BR==="off"?"":`<svg class="brd" viewBox="0 0 200 200" aria-hidden="true">${BRG.map((v,n)=>v&&n<BRX?`<path class="brn" d="${brPath(v)}"/>`:"").join("")}<path class="brm" d="${brPath(BRG[2])}"/></svg>`;
const brWord=()=>BR==="off"?"":`<span class="brw" aria-hidden="true"></span>`;
const brChip=short=>`<button class="brch" data-a="brpick" aria-label="Breathing pattern: ${esc(brName())}. Change"><i></i>${short&&BR!=="off"?"":"Breathing: "}${esc(brName())}</button>`;

const brState=()=>{const a=S.act;if(!a||S.v!=="train"||S.away||!a.run)return "";if(a.curSince)return "set";return a.restSince&&actDone(a)<a.items.length*a.rounds&&!preStep(a,actDone(a))?"rest":""};
let brRaf=0;
const brTick=()=>{brRaf=0;const st=brState(),b=document.body,pick=S.sheet?.k==="br";
  b.classList.toggle("st-set",st==="set");b.classList.toggle("st-rest",st==="rest");
  if(document.hidden||BR==="off"&&!pick||st!=="rest"&&!pick){return}
  // how much of the minute has gone, in hundredths: the outline goes from pale to dark with it
  const q=st==="rest"?(Math.min(1,restT(S.act)/REST)).toFixed(2):"0";if(b.dataset.brp!==q){b.dataset.brp=q;b.style.setProperty("--brp",q)}
  const now=Date.now(),p=BRP[BR];
  if(p){const x=brAt(p,pick?now-S.sheet.at:restT(S.act)),f=RM?1:x.f,g=brShape(f);
    document.querySelectorAll(".brd").forEach(e=>{const c=e.children;for(let i=0;i<c.length-1;i++)c[i].style.opacity=i+2<=g.n?1:0;c[c.length-1].setAttribute("d",g.d)});
    const w=x.w+" "+x.n;document.querySelectorAll(".brw").forEach(e=>{if(e.textContent!==w)e.textContent=w});
    if(st==="rest")document.getElementById("edge").style.opacity=(.55+.45*f).toFixed(3)}
  brRaf=requestAnimationFrame(brTick)};
const brGo=()=>{const st=brState(),e=document.getElementById("edge");if(st!=="rest"||BR==="off")e.style.opacity="";if(!brRaf)brTick()};
{const e=document.createElement("div");e.id="edge";e.setAttribute("aria-hidden","true");document.body.appendChild(e)}
setInterval(brGo,500);document.addEventListener("visibilitychange",brGo);

// ---- Choosing the pattern: from the rest screen, or anywhere else through acts.brpick ----
const brForm=()=>`<div class="bar brf"><h2>Breathing <em>at rest</em></h2><button class="btn g" data-a="close">Done</button></div>
  <div class="brdemo">${BR==="off"?`<p class="mute">Just the rest timer, no shape to follow.</p>`:`<div class="brbox">${brDisc()}${brWord()}</div>`}</div>
  <div class="brl" role="radiogroup" aria-label="Breathing pattern">${Object.entries(BRP).map(([k,p])=>`<button role="radio" aria-checked="${BR===k}" class="${BR===k?"on":""}" data-a="brset" data-k="${k}"><span><b>${p.n}</b><small>${p.d}</small></span><em class="dot">${brTim(p)}</em></button>`).join("")}<button role="radio" aria-checked="${BR==="off"}" class="${BR==="off"?"on":""}" data-a="brset" data-k="off"><span><b>Off</b><small>Rest timer only.</small></span></button></div>
  <p class="sm mute" style="margin:12px 2px 0">Seconds in, hold, out. Skip the holds if you're still out of breath.</p>`;
Object.assign(acts,{
  brpick:()=>{S.sheet={k:"br",at:Date.now()};draw();brGo()},
  brset:d=>{BR=d.k;try{localStorage.setItem("kb-breathe",BR)}catch(e){}if(S.sheet?.k==="br")S.sheet.at=Date.now();redraw();brGo()},
});

{const st=document.createElement("style");st.textContent=`
#edge{position:fixed;inset:0;z-index:16;pointer-events:none;opacity:0;transition:opacity .5s}
body.st-set #edge{opacity:1;box-shadow:inset 0 0 14px 2px rgba(255,64,72,.95),inset 0 0 60px 6px rgba(226,56,63,.55)}
body.st-rest #edge{opacity:.8;transition:none;box-shadow:inset 0 0 14px 2px rgba(80,152,255,.95),inset 0 0 60px 6px rgba(61,139,255,.5)}
.brd{display:block;flex:none;width:150px;height:150px;overflow:visible;stroke-linejoin:round;pointer-events:none}
.brd path{vector-effect:non-scaling-stroke}.brn{fill:none;stroke:rgba(var(--restc,61,139,255),.35);stroke-width:1.5}
.brm{fill:rgba(var(--restc,61,139,255),.16);stroke:color-mix(in srgb,color-mix(in srgb,var(--rest) 58%,#000) clamp(0%,calc(var(--brp,0)*200% - 100%),100%),color-mix(in srgb,var(--rest) clamp(0%,calc(var(--brp,0)*200%),100%),var(--rest2)));stroke-width:calc(4px + 4px*var(--brp,0));filter:drop-shadow(0 0 7px rgba(var(--restc,61,139,255),.6))}
.brw{color:var(--rest2);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.brch{display:inline-flex;align-items:center;gap:8px;min-height:44px;border:0;background:none;color:var(--mute);font:inherit;font-size:13px;padding:0 10px;white-space:nowrap}
.brch i{width:10px;height:10px;border-radius:50%;background:var(--rest)}
.brdemo{height:200px;display:grid;place-items:center;text-align:center}
.brbox{display:flex;flex-direction:column;align-items:center;gap:12px}.brbox .brw{color:var(--ink);font-size:17px}
.brl{display:grid;gap:6px}
.brl button{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;min-height:56px;padding:10px 14px;border:0;border-radius:16px;background:rgba(255,255,255,.05);color:var(--ink);font:inherit}
.brl button.on{background:rgba(61,139,255,.2);box-shadow:inset 0 0 0 1.5px var(--rest)}
.brl b{display:block;font-weight:600}.brl small{display:block;font-size:13px;color:var(--mute)}.brl em{font-style:normal;font-size:17px;color:var(--rest2);white-space:nowrap}
`;document.head.appendChild(st)}
{const st=document.createElement("style");st.textContent=`
/* .xt is also the small exercise tile (library), so the timer undoes its box */
.now .nowg>.xt{width:auto;height:auto;border-radius:0;background:none;display:block}
.now .nowg>.xt.brx{width:132px;display:flex;flex-direction:column;align-items:center;text-align:center}
.now .xt.brx .brd{width:112px;height:112px;max-width:none;max-height:none;margin:0 0 6px}.xt.brx b,.xt.brx .brw{color:#fff}.xt.brx .brw{animation:none;font-size:12.5px}
.brm{filter:drop-shadow(0 0 7px rgba(var(--restc,61,139,255),calc(.6 - .5*var(--brp,0))))}
.nowg:has(.xt){min-height:176px;align-items:center}.xt.rest span{color:var(--rest2)}
.now .brch{margin:4px 0 -10px;padding:0}.brf h2 em{color:var(--rest2)!important}
body:not(.dk) .brf h2 em,body:not(.dk) .brl em{color:color-mix(in srgb,var(--rest) 72%,#000)!important}body:not(.dk) .brdemo .brm{stroke:var(--rest)}
`;document.head.appendChild(st)}
// The Account screen (src/account.js) draws every card in ACCT, once it's part of the build.
setTimeout(()=>{if(typeof ACCT!=="undefined")ACCT.push(()=>`<div class="card"><h3>Breathing at rest</h3><p class="sm mute" style="margin:4px 0 10px">${BR==="off"?"Off. You see the rest timer only.":esc(BRP[BR].n)+", "+brTim(BRP[BR])+" seconds."}</p><button class="btn" data-a="brpick">Change pattern</button></div>`)});
