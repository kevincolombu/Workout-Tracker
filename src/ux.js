// ===== UX review, 31 Dec 2026 =====
// Injected last by build.py. Leaving a workout without ending it, a Resume bar, going back into Lock in after a weigh-in,
// fairer numbers, and the styles for the reordered workout screen, named tabs and larger tap areas.

// ---- Leave a workout running: S.away shows Home and the other tabs while the session clock carries on ----
const inSess=()=>!!S.act&&!S.away;
const untouched=a=>{const W=a.weigh||{},P=a.pre||{};return !actDone(a)&&clk(a)<120000&&!a.curSince&&!S.wbusy&&!S.tbusy&&!W.pre?.kg&&!W.pre?.photo&&!P.stretch?.done&&!P.warm?.done&&!P.warm?.photo};
Object.assign(acts,{
  // The arrow at the top left. A workout opened by mistake just closes; anything else keeps running.
  sleave:()=>{const a=S.act;if(!a)return;S.hold=null;S.exp=null;S.swiped=null;
    if(untouched(normAct(a))){S.act=null;saveDraft();draw();scrollTo(0,0);undoBar("Workout closed",()=>{if(S.act){toast("Another workout is already running");return}S.act=a;S.away=false;saveDraft();location.hash="train";route()});return}
    S.away=true;S.anim="enter";draw();scrollTo(0,0)},
  sresume:()=>{S.away=false;S.sheet=null;if(S.v!=="train"){location.hash="train";route()}else draw();scrollTo(0,0)},
});
const RSM=document.createElement("button");RSM.id="rsm";RSM.type="button";RSM.dataset.a="sresume";RSM.hidden=true;document.body.appendChild(RSM);
const rsmState=a=>{const st=lkState(normAct(a));return st==="set"?["In set",fmtEl(setT(a))]:st==="rest"?["Resting",fmtEl(restT(a))]:st==="paused"?["Paused",fmtEl(clk(a))]:st==="done"?["Warm-down",fmtEl(clk(a))]:st==="ready"?["Ready",fmtEl(clk(a))]:["Warm-up",fmtEl(clk(a))]};
// Not on Home: the workout card there has its own Resume button.
const rsmDraw=()=>{const a=S.act,on=!!a&&S.v!=="train";document.body.classList.toggle("hasrsm",on);RSM.hidden=!on;if(!on)return;
  const [l,t]=rsmState(a),h=`<span class="t"><b>${esc(a.name)}</b><small>${l} · ${t} · round ${curRound(a)} of ${a.rounds}</small></span><span class="rsmb">Resume</span>`;if(RSM.innerHTML!==h)RSM.innerHTML=h};
setInterval(()=>{if(S.act&&!RSM.hidden)rsmDraw()},1000);

// ---- A weigh-in started from Lock in goes back to Lock in once it's saved or skipped ----
{const un=acts.lunlock;acts.lunlock=(...x)=>{const a=S.act;S.relock=!!a&&lkState(normAct(a))==="pre:wpre";un(...x)};
  for(const k of ["wok","stepskip"]){const f=acts[k];acts[k]=async(...x)=>{const r=await f(...x);const a=S.act;if(S.relock&&a&&lkState(a)!=="pre:wpre"){S.relock=false;acts.lockin()}return r}}}

// ---- Numbers ----
// Weekly set target: four sessions of your usual routine size.
const setGoal=()=>{const l=rtList().map(([,r])=>(r.items||[]).length*(+r.rounds||3)).filter(Boolean);return l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length*4):96};
// Taps under 5 seconds are sets ticked off late, not real set times.
const setSecs=a=>a.items.flatMap(i=>Object.values(i.done).map(d=>+d.sec||0)).filter(x=>x>=5);

{const st=document.createElement("style");st.textContent=`
#rsm{position:fixed;left:0;right:0;margin:0 auto;width:min(420px,calc(100% - 32px));bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9;display:flex;align-items:center;gap:12px;min-height:58px;padding:8px 8px 8px 20px;border:0;border-radius:99px;background:#3a2527;color:#fff;font:inherit;text-align:left;box-shadow:inset 0 0 0 1.5px rgba(216,48,54,.75),0 10px 30px rgba(0,0,0,.5)}
#rsm[hidden]{display:none}#rsm .t{flex:1;min-width:0}#rsm b{display:block;font-weight:500;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rsm small{display:block;font-size:13px;color:#d2c8c8;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rsm .rsmb{flex:none;background:var(--act);border-radius:99px;min-height:42px;padding:0 18px;display:grid;place-items:center;font-weight:600;font-size:15px}
body.hasrsm{padding-bottom:calc(166px + env(safe-area-inset-bottom,0px))}
body.hasrsm #toast,body.hasrsm #undo{bottom:calc(158px + env(safe-area-inset-bottom,0px))!important}
body.kbup #rsm,body.locked #rsm{visibility:hidden}
/* workout screen: title, progress dots, the thing to do now, then the numbers */
.sess .sdots{margin:16px 0 2px}.sess{margin-bottom:12px}
.smore{margin:18px 0 4px}.smore .sstats{margin-top:0}.smore .mbar{margin-top:14px}
.tile .rx em{display:block;font-style:normal;font-size:12px;color:var(--mute);line-height:1.2}
/* finish sheet: Save first and always in view */
.cfin{position:sticky;bottom:calc(-18px - env(safe-area-inset-bottom,0px));margin:0 -16px;padding:12px 16px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(30,28,28,.97);display:grid;gap:4px}
.cfin .big{width:100%}.cfin>div{display:flex;justify-content:space-between}.cfin .btn.d{background:transparent;color:#ff9a9d}
body:has(.cfin) #toast{display:none}
/* named tabs */
#nav{border-radius:26px;padding:5px;gap:2px}
#nav a,body.dk #nav a{flex-direction:column;gap:2px;width:64px;height:54px;border-radius:21px;background:transparent;font-size:12px;font-weight:500;letter-spacing:-.01em;color:#cfc8c8}
#nav a svg{width:22px;height:22px}#nav a.on{color:#161616!important}#nav .pl{border-radius:21px}
#nav .fubg{left:calc(50% + 5px);right:auto;top:1px}
/* tap areas */
.cdots{gap:0}.cdots i,.cdots i.on{width:32px;height:44px;border-radius:0;background:none!important;display:grid;place-items:center}
.cdots i::before{content:"";width:8px;height:8px;border-radius:4px;background:rgba(255,255,255,.3);transition:width .3s,background .3s}.cdots i.on::before{width:22px;background:#fff}
.cnav{margin:0}
.ca::after{content:"";position:absolute;inset:-6px}
.bseg button,.nch{min-height:44px}.ckb{padding:10px;margin:-10px}
.wc .step button{width:46px}
/* library filters: search across the full width, tags on one line */
#libv .chips.ftags,.sheet .chips.ftags{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:calc(-1*max(4vw,16px));margin-right:calc(-1*max(4vw,16px));padding:0 max(4vw,16px)}
.chips.ftags::-webkit-scrollbar{display:none}.chips.ftags .chip{flex:none}
`;document.head.appendChild(st)}
