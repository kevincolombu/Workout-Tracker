// ===== Bail out =====
// Ends the whole workout early, from any exercise, warm-up step or round break. Always asks first; the sets already done are saved.
const bailBtn=()=>`<button class="btn bail" data-a="bail">Bail out of workout</button>`;
const bailLk=`<button class="btn g bailk" data-a="bail">Bail out</button>`;
acts.bail=()=>{const a=S.act;if(!a)return;normAct(a);const n=actDone(a),tot=a.items.length*a.rounds;
  const end=()=>{S.lock=false;lkSave()};
  if(n)ask("Bail out of this workout?",`${n} of ${tot} sets done. ${n===1?"It":"They"}'ll be saved to your history and the rest left as not done.${a.curSince?" The set you're in the middle of won't count.":""}`,"End and save",()=>{end();return finish()});
  else{const kept=[a.weigh.pre.kg&&"weigh-in",(a.pre.stretch.done||a.pre.warm.done)&&"warm-up"].filter(Boolean).join(" and ");
    ask("Bail out of this workout?",`No sets done yet, so nothing will be saved${kept?`, including your ${kept}`:""}.`,"End without saving",()=>{end();S.act=null;saveDraft();toast("Workout ended")},true)}
  S.sheet.keep="Keep going";draw()};
{const st=document.createElement("style");st.textContent=`.bail{display:block;width:100%;min-height:44px;margin:0 0 14px;background:transparent;border:1px solid rgba(216,48,54,.45);color:#ff9a9d}.lkb .bailk{color:#ff9a9d!important}.lkb:has(.bailk){gap:2px}.lkb:has(.bailk) .btn{padding-left:min(3vw,16px);padding-right:min(3vw,16px);white-space:nowrap}`;document.head.appendChild(st)}
