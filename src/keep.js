// ===== Nothing lost =====
// Edits typed into a past session live in the sheet's own state, so a sync in the background can't clear them.
const heKey=t=>t.id?.startsWith("he-")?"#"+t.id:t.dataset?.hel?`[data-hel="${t.dataset.hel}"]`:t.dataset?.hea?`[data-hea="${t.dataset.hea}"]`:null;
["input","change"].forEach(n=>document.addEventListener(n,e=>{const k=S.sheet?.k==="hedit"&&heKey(e.target);if(k)(S.sheet.v=S.sheet.v||{})[k]=e.target.type==="checkbox"?e.target.checked:e.target.value}));
// What a form looked like when it opened, to tell whether anything has changed since.
const formOf=s=>s?.k==="ex"||s?.k==="fuitem"||s?.k==="mde"?JSON.stringify(s.e):s?.k==="hedit"?JSON.stringify([s.eff,s.v||{}]):null,was=new WeakMap();
const erOf=()=>JSON.stringify(S.er);
const keepEdits=()=>{const s=S.sheet;
  if(s&&formOf(s)!==null&&!was.has(s))was.set(s,formOf(s));
  if(S.er&&!was.has(S.er))was.set(S.er,erOf());
  if(s?.k==="hedit"&&s.v)for(const k in s.v){const el=document.querySelector(".hed "+k);if(!el||el===document.activeElement)continue;if(el.type==="checkbox")el.checked=s.v[k];else if(el.value!==s.v[k])el.value=s.v[k]}};
const erDirty=()=>!!S.er&&was.has(S.er)&&was.get(S.er)!==erOf();
const askDrop=fn=>{const back=S.sheet;S.sheet={k:"cf",t:"Discard your changes?",m:"They haven't been saved.",ok:"Discard",keep:"Keep editing",fn,danger:true,back};draw()};
const shut=()=>{const s=S.sheet;
  if(s?.back){S.sheet=s.back;draw();return}
  if(s&&was.has(s)&&was.get(s)!==formOf(s)){askDrop(()=>{});return}
  S.sheet=null;draw()};
// Delete with a way back.
let undoT;const undoBar=(m,fn)=>{let u=document.getElementById("undo");if(!u){u=document.createElement("div");u.id="undo";u.setAttribute("role","status");document.body.appendChild(u)}
  u.innerHTML=`<span>${esc(m)}</span><button type="button">Undo</button>`;u.hidden=false;clearTimeout(undoT);undoT=setTimeout(()=>u.hidden=true,10000);
  u.querySelector("button").onclick=async()=>{u.hidden=true;clearTimeout(undoT);await fn();toast("Restored")}};
const delU=async(c,id,m)=>{const d=S[{exercises:"ex",routines:"rt",sessions:"ses"}[c]][id],copy=d&&JSON.parse(JSON.stringify(d));await del(c+"/"+id);if(copy)undoBar(m,()=>put(c+"/"+id,copy))};
// Sign-in and data cards.
const needIn=()=>!!window.KB_DATA?.needsSignIn;
const signCard=()=>needIn()?`<div class="card signc"><div><h3>${window.KB_DATA.open?"Sign in to protect your data":"Sign in to sync"}</h3><p class="sm mute">${window.KB_DATA.open?"Everything still works and syncs. Once you've signed in, access can be limited to you.":"Your workouts are being kept on this phone only until you do."}</p></div><button class="btn p" data-a="signin">Sign in</button></div>`:"";
// A new address or phone starts empty until you sign in. Nothing is lost, so don't let it look that way.
const awayNote=()=>`<div class="empty">Your workouts aren't on this device yet. Sign in and they'll load here.<br><button class="btn p" style="margin-top:12px" data-a="signin">Sign in</button></div>`;
const vTrainK=()=>S.act?vTrain():signCard()+vTrain();
const dataCard=()=>{const D=window.KB_DATA;if(!D)return"";const b=D.backupDay&&new Date(D.backupDay+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
  return `<div class="card datac"><h3>Your data</h3><p class="sm mute">${needIn()&&!D.open?"Not signed in. New workouts are kept on this phone only.":D.waiting?`${D.waiting} change${D.waiting===1?" is":"s are"} waiting to sync.`:"Synced."}${needIn()&&D.open?" You're not signed in.":""}${D.stuck?` ${D.stuck} couldn't be saved online and ${D.stuck===1?"is":"are"} kept on this phone.`:""}${b&&!needIn()?` Last automatic backup: ${esc(b)}.`:""}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${needIn()?`<button class="btn p" data-a="signin">Sign in</button>`:""}<button class="btn" data-a="dexport">Save a copy</button></div><p class="sm mute" style="margin:0">The copy holds your workouts, routines, exercises and nutrition log. Photos aren't included.</p></div>`};
const vHistK=()=>vHist()+dataCard();
Object.assign(acts,{signin:()=>window.KB_SIGNIN?.(),dexport:async()=>{try{if(await window.KB_DATA.export())toast("Copy ready")}catch(e){toast("Couldn't make the copy: "+(e.message||e))}}});
{const st=document.createElement("style");st.textContent=`.signc{display:flex;gap:14px;align-items:center;justify-content:space-between;margin-bottom:14px}.signc h3,.signc p{margin:0}.signc .btn{flex:none}.datac{display:grid;gap:12px;margin-top:14px}.datac h3,.datac p{margin:0}
#undo{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:31;display:flex;align-items:center;gap:14px;background:#2a1d1f;border:1px solid rgba(255,255,255,.14);color:#fff;padding:6px 8px 6px 18px;border-radius:99px;font-size:15px;white-space:nowrap;max-width:calc(100vw - 24px);width:max-content}#undo[hidden]{display:none}#undo button{min-height:44px;padding:0 18px;border:0;border-radius:99px;background:var(--act);color:#fff;font:inherit;font-weight:600}`;document.head.appendChild(st)}
