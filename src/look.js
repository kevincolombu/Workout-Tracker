// ===== You and the look: name and initials, light or dark, and the two colours. Kept in kb_docs as prefs/look =====
// {name, mode: dark|light|auto, p, s}. A copy sits in localStorage (kb-look) so the first paint is already right.
// Primary drives --act (buttons, highlights, in set), secondary drives --rest (rest, breathing, at rest).
// A workout on screen is always dark, whatever the mode: its screens and edge glow are drawn for a dark background.
const LKC={red:["Red","#d83036"],orange:["Orange","#c2510c"],green:["Green","#1b8748"],teal:["Teal","#0d7f86"],blue:["Blue","#2f6be0"],purple:["Purple","#7a4fd8"],pink:["Pink","#cc2f76"]};
const LKS={blue:["Blue","#3d8bff"],teal:["Teal","#1fb5b0"],green:["Green","#35b86b"],purple:["Purple","#9a78ff"],pink:["Pink","#f0629c"],amber:["Amber","#eba21a"],red:["Red","#f0484e"]};
let lkMem=(()=>{try{return JSON.parse(localStorage.getItem("kb-look")||"{}")||{}}catch(e){return{}}})();
const lookOf=()=>{const x={...lkMem,...((S.pf||{}).look||{})};return{name:String(x.name??"").trim(),mode:["light","auto"].includes(x.mode)?x.mode:"dark",p:LKC[x.p]?x.p:"red",s:LKS[x.s]?x.s:"blue"}};
const mailName=()=>{try{const m=JSON.parse(localStorage.getItem("kb-email")||"null");return m?String(m).split("@")[0].split(/[._-]+/).filter(w=>/^[a-z]+$/i.test(w)).map(cap).join(" "):""}catch(e){return ""}};
const myName=()=>lookOf().name||mailName()||"Kevin";
const firstName=()=>myName().split(/\s+/)[0];
const initials=()=>{const w=myName().split(/\s+/).filter(Boolean);return ((w[0]||"")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};
const lkRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(",");
const lkSys=matchMedia("(prefers-color-scheme: dark)");
const lkMeta=document.querySelector('meta[name="theme-color"]');
let lkWas="";
const lookApply=()=>{const l=lookOf(),dark=l.mode==="dark"||l.mode==="auto"&&lkSys.matches||inSess()&&S.v==="train",b=document.body,r=document.documentElement;
  b.classList.toggle("dk",dark);const m=document.getElementById("inits"),t=initials();if(m&&m.textContent!==t)m.textContent=t;
  const k=[dark,l.p,l.s].join();if(k===lkWas)return;lkWas=k;
  if(lkMeta)lkMeta.content=dark?"#0c0a0a":"#1c1c1c";
  const set=(n,v)=>v?r.style.setProperty(n,v):r.style.removeProperty(n),p=LKC[l.p][1],s=LKS[l.s][1],cp=l.p!=="red",cs=l.s!=="blue";
  r.classList.toggle("lkp",cp);r.classList.toggle("lks",cs);
  set("--act",cp&&p);set("--act2",cp&&p);set("--ok",cp&&p);set("--actc",cp&&lkRgb(p));
  set("--rest",cs&&s);set("--rest2",cs&&`color-mix(in srgb,${s} 60%,#fff)`);set("--restc",cs&&lkRgb(s))};
lkSys.addEventListener?.("change",()=>lookApply());
const lookSave=async x=>{const l={...lookOf(),...x};lkMem=l;try{localStorage.setItem("kb-look",JSON.stringify(l))}catch(e){}S.pf={...(S.pf||{}),look:l};redraw();if(S.db)await put("prefs/look",l)};
const lookIn=()=>{const l=(S.pf||{}).look;if(l){lkMem=l;try{localStorage.setItem("kb-look",JSON.stringify(l))}catch(e){}}};

const lkSw=(k,o,on,bar)=>`<div class="lksw" role="radiogroup" aria-label="${k==="p"?"Primary":"Secondary"} colour">${Object.entries(o).map(([id,[n,h]])=>`<button role="radio" aria-checked="${id===on}" aria-label="${n}${id===bar?", used by the other colour":""}" title="${n}" data-a="lkcol" data-k="${k}" data-c="${id}" style="--c:${h}" ${id===bar?"disabled":""}><i>${id===on?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.200 4.200L18.500 8"/></svg>':""}</i></button>`).join("")}</div>`;
const lookCard=()=>{const l=lookOf();return `<div class="card lkcard"><h3>You</h3><label class="f">Name<input type="text" id="lkname" maxlength="60" autocomplete="name" value="${esc(myName())}"></label><p class="sm mute">Your initials show at the top left.</p></div>
<div class="card lkcard"><h3>Appearance</h3><div class="lkmode" role="radiogroup" aria-label="Light or dark">${[["dark","Dark"],["light","Light"],["auto","Match phone"]].map(([k,n])=>`<button role="radio" aria-checked="${l.mode===k}" class="${l.mode===k?"on":""}" data-a="lkmode" data-k="${k}">${n}</button>`).join("")}</div><p class="sm mute">Workouts always run on a dark screen.</p>
<div><b>Primary colour</b><p class="sm mute">Buttons, highlights and the glow in a set.</p></div>${lkSw("p",LKC,l.p,l.s)}
<div><b>Secondary colour</b><p class="sm mute">Rest, breathing and the glow at rest.</p></div>${lkSw("s",LKS,l.s,l.p)}</div>`};
ACCT.unshift(lookCard);
Object.assign(acts,{
  lkmode:d=>lookSave({mode:d.k}),
  lkcol:d=>{const l=lookOf();if((d.k==="p"?l.s:l.p)===d.c)return;lookSave({[d.k]:d.c})},
});
document.addEventListener("change",ev=>{if(ev.target.id!=="lkname")return;const n=ev.target.value.trim();if(!n){ev.target.value=myName();return}lookSave({name:n});toast("Name saved")});

{const st=document.createElement("style");st.textContent=`
:root{--actc:216,48,54;--rest:#3d8bff;--rest2:#8fbcff;--restc:61,139,255;--w:40,24,24;--hot:color-mix(in srgb,var(--act) 88%,#000);--hcard:#fff;--row:#fbfafa}
body.dk{--w:255,255,255;--hot:#ff8a8e;--hcard:#262424;--row:#232020}
.lkp body.dk{--hot:color-mix(in srgb,var(--act) 50%,#fff)}
#inits{font-size:16px;font-weight:600;letter-spacing:.01em;line-height:1}
.lkcard{display:grid;gap:12px;margin-bottom:14px}.lkcard h3,.lkcard p{margin:0}.lkcard b{font-weight:500}
.lkmode{display:grid;grid-template-columns:1fr 1fr 1.35fr;gap:4px;padding:4px;border-radius:99px;background:rgba(var(--w),.08)}.lkmode button{min-height:44px;border:0;border-radius:99px;background:none;color:var(--ink);font:inherit;font-size:15px;font-weight:500}.lkmode .on{background:var(--ink);color:var(--bg)}
.lksw{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.lksw button{height:46px;padding:0;border:0;background:none;display:grid;place-items:center}.lksw i{width:36px;height:36px;border-radius:50%;background:var(--c);display:grid;place-items:center}.lksw [aria-checked=true] i{box-shadow:0 0 0 2px var(--hcard),0 0 0 4px var(--ink)}.lksw :disabled i{opacity:.25}
/* chosen colours reach the parts that were drawn in fixed reds and blues */
.lkp #lock{background:radial-gradient(120% 60% at 50% 0%,color-mix(in srgb,var(--act) 26%,#0c0a0a) 0%,color-mix(in srgb,var(--act) 7%,#0e0c0c) 55%,#0c0a0a 100%)}
.lks #lock.rest{background:radial-gradient(120% 60% at 50% 0%,color-mix(in srgb,var(--rest) 20%,#0a0b10) 0%,color-mix(in srgb,var(--rest) 8%,#0b0c10) 55%,#0a0b10 100%)}
.lkp body.st-set #edge{box-shadow:inset 0 0 14px 2px color-mix(in srgb,var(--act) 80%,#fff),inset 0 0 60px 6px rgba(var(--actc),.55)}
.lks .brd{background:radial-gradient(circle at 50% 45%,rgba(var(--restc),.62),rgba(var(--restc),.42) 62%,rgba(var(--restc),.28) 100%)}
.lkp{--sg1:color-mix(in srgb,var(--act) 55%,#fff);--sg3:color-mix(in srgb,var(--act) 60%,#000)}
.lkp .chg,.lkp .swa .rm,.lkp .big.p{background:var(--act)}
/* light mode: what the dark styles set directly */
html:has(body:not(.dk)){background:#f3f3f3}
body:not(.dk)::before{opacity:.35}
#sbar{display:none}body:not(.dk) #sbar{display:block;position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top,0px);background:#1c1c1c;z-index:40}
body:not(.dk) #nav{background:#fff;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 30px rgba(60,20,24,.16)}body:not(.dk) #nav a{background:#f0eeee;color:#1c1c1c}body:not(.dk) #nav .pl{background:#1c1c1c}body:not(.dk) #nav a.on{color:#fff!important}
body:not(.dk) .lseg{background:rgba(255,255,255,.86);box-shadow:inset 0 0 0 1px rgba(0,0,0,.07),0 6px 20px rgba(60,20,24,.1)}body:not(.dk) .lseg button{color:var(--ink);mix-blend-mode:normal}body:not(.dk) .lseg button.on{color:#fff}body:not(.dk) .lseg .pl{background:#1c1c1c}
body:not(.dk) .hsw .hcard{background:#fff;backdrop-filter:none;-webkit-backdrop-filter:none}
body:not(.dk) .bm .sil path,body:not(.dk) .bm .sil ellipse{fill:#dcd6d6}body:not(.dk) .bm .mu path{stroke:#f6f4f4}body:not(.dk) .bm .mu.sel path{stroke:#1c1c1c}body:not(.dk) .bm .dc.sel ellipse{stroke:#1c1c1c}
body:not(.dk) .hd.tod b,body:not(.dk) .hd.sel b{color:var(--ink)}body:not(.dk) .hd i{background:#a6a6a6}body:not(.dk) .hd.did i{background:var(--act)}body:not(.dk) .hd.sel i{background:#1c1c1c}
body:not(.dk) .mhs .dot{color:var(--ink)}body:not(.dk){--xk:#fff;--xi:#3a1010}body:not(.dk) .xt svg{filter:none}body:not(.dk) .wkd .td i{box-shadow:inset 0 0 0 1.5px var(--ink)}body:not(.dk) .mic.all{color:#fff}
body:not(.dk) .fuc{color:var(--ink)}
body:not(.dk) .wkb>div i{background:#d5d0d0}body:not(.dk) .wkb>div.hit i{background:var(--act)}body:not(.dk) .wkg>div{background:rgba(0,0,0,.04)}body:not(.dk) .wtl circle{fill:#1c1c1c}
body:not(.dk) .cfin,body:not(.dk) .sheet .bar,body:not(.dk) .cfoot{background:rgba(247,245,245,.97)}
body:not(.dk) .sheet:has(.hed){background:#f7f5f5!important}body:not(.dk) .hed input[type=datetime-local],body:not(.dk) .sheet input[type=time]{color-scheme:light}
body:not(.dk) .stc{background:linear-gradient(160deg,rgba(var(--actc),.12),rgba(255,255,255,.7))}
`;document.head.appendChild(st)}
{const d=document.createElement("div");d.id="sbar";d.setAttribute("aria-hidden","true");document.body.appendChild(d)}
