// ===== Nutrition backup: the plan and the log go to the owner-only database as well as staying on this phone =====
// kb_docs coll "fuel": "plan" = {items,seed}; "d-YYYY-MM-DD" = {l:{...that day's entries}}; "kept-…" = a copy set aside at the first sync.
// The nightly backup copies all of kb_docs, so it picks these up by itself. Injected by build.py after fuelinfo.js.
// The first sync on a device never guesses: it waits until the database has really answered, and if both sides have a plan
// the one with more logged days wins, the other is kept as "kept-…", and the logs are joined.
const FX={on:(()=>{try{return localStorage.getItem("kb-fuel-sync")==="1"}catch(e){return false}})(),busy:false,mute:false,sub:false,seen:{}};
// The database returns keys in its own order, so compare with the keys sorted.
const fxC=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
const fxDays=l=>Object.values(l).filter(d=>Object.keys(d||{}).length).length;
const fxLocal=()=>{try{localStorage.setItem("kb-fuel",JSON.stringify(FU));return true}catch(e){return false}};
// Sends whatever differs from what the database last had. Muted, so a half-sent set can't be read back over the rest.
const fxPush=()=>{if(!FX.on||!S.db)return;FX.mute=true;
  try{const go=(id,v)=>{const c=fxC(v);if(FX.seen[id]===c)return;FX.seen[id]=c;S.db.doc("fuel/"+id).set(v)};
    go("plan",{items:FU.items,seed:FU.seed});
    new Set([...Object.keys(FU.log),...Object.keys(FX.seen).filter(x=>x.startsWith("d-")).map(x=>x.slice(2))]).forEach(k=>go("d-"+k,{l:FU.log[k]||{}}));
  }finally{FX.mute=false}};
// A change from another device. Days that are missing from the answer are left alone: missing is not the same as emptied.
const fxApply=docs=>{if(FX.mute||!FX.on)return;let ch=false;
  docs.forEach(([id,v])=>{if(!v)return;
    if(id==="plan"&&v.items){if(fxC({items:FU.items,seed:FU.seed})!==fxC({items:v.items,seed:v.seed||0})){FU.items=v.items;FU.seed=v.seed||0;ch=true}}
    else if(id.startsWith("d-")&&v.l){const k=id.slice(2);if(fxC(FU.log[k]||{})!==fxC(v.l)){if(Object.keys(v.l).length)FU.log[k]=v.l;else delete FU.log[k];ch=true}}
    else return;
    FX.seen[id]=fxC(v)});
  if(ch){fxLocal();fuPushSoon();if(S.v==="nutrition"&&!S.sheet)draw();else fuBadge()}};
const fxListen=()=>{if(FX.sub||!FX.on||!S.db)return;FX.sub=true;S.db.collection("fuel").onSnapshot(s=>fxApply(s.docs.map(d=>[d.id,d.data()])),()=>{})};
const fxJoin=async()=>{if(FX.on||FX.busy||!S.db||!window.KB_DATA?.signedIn)return;FX.busy=true;
  try{const srv=await window.KB_DATA.pull("fuel");if(!srv)return;
    if(srv.plan?.items){
      const log=Object.fromEntries(Object.entries(srv).filter(([id])=>id.startsWith("d-")).map(([id,v])=>[id.slice(2),v.l||{}]));
      const mine=fxDays(FU.log)>fxDays(log),lose=mine?{items:srv.plan.items,log,from:"online"}:{items:FU.items,log:FU.log,from:"device"};
      if(fxC(FU.items)!==fxC(srv.plan.items))S.db.doc("fuel/kept-"+Date.now()).set({...lose,at:new Date().toISOString()});
      new Set([...Object.keys(log),...Object.keys(FU.log)]).forEach(k=>{FU.log[k]=mine?{...log[k],...FU.log[k]}:{...FU.log[k],...log[k]};if(!Object.keys(FU.log[k]).length)delete FU.log[k]});
      if(!mine){FU.items=srv.plan.items;FU.seed=srv.plan.seed||FU.seed}
      Object.entries(srv).forEach(([id,v])=>{FX.seen[id]=fxC(v)});
      if(!fxLocal())return}
    try{localStorage.setItem("kb-fuel-sync","1")}catch(e){return}
    FX.on=true;fxPush();fxListen();if(S.v==="nutrition"&&!S.sheet)draw()
  }catch(e){console.warn("nutrition backup will try again",e)}finally{FX.busy=false}};
const fxTick=()=>{if(FX.on)fxListen();else fxJoin()};
setInterval(fxTick,10000);setTimeout(fxTick,2500);document.addEventListener("visibilitychange",()=>{if(!document.hidden)fxTick()});
const fxNote=()=>FX.on?"Your plan and log are on this phone and in your private database, which is copied every night.":window.KB_DATA?.needsSignIn?"Your plan and log are on this phone only. Sign in to back them up.":"Your plan and log are on this phone. The first backup hasn't run yet.";
