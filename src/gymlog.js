// ===== Gym entry log + weight after the steam room =====
// Injected by build.py after pass.js.
// Opening the gym pass is the nearest thing to a gym entry the app can see. Only the time is saved (kb_docs coll "gymlog");
// the pass photo itself never leaves the phone, see pass.js.
S.gymlog={};
const GYMW=3*3600000;
const tOf=t=>new Date(t).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
const gymTimes=()=>Object.values(S.gymlog).map(x=>+x.at).filter(Boolean).sort((a,b)=>a-b);
let gymLast=0;
const gymSeen=(at=Date.now(),n=0)=>{
  if(!n){if(at-gymLast<120000)return;gymLast=at} // closed and reopened at the gate: one entry
  if(S.db)put("gymlog/"+uid("g"),{at});else if(n<60)setTimeout(()=>gymSeen(at,n+1),500)}; // the pass can be opened before the app has finished loading
// The last opening in the three hours before the session. If there's none, one in its first half hour: he may start the session first.
const gymFor=st=>{const l=gymTimes(),b=l.filter(t=>t<=st&&st-t<=GYMW).pop(),t=b||l.find(x=>x>st&&x-st<=1800000);return t?{at:t}:null};
const gymTxt=s=>s.gym?.at?"gym pass opened "+tOf(s.gym.at):"";

// The steam room weight is a third reading, so sweat from the workout and sweat from the steam stay separate.
const kgd=n=>{const v=Math.round(n*10)/10;return v>0?`−${v} kg`:v<0?`+${-v} kg`:"no change"};
const steamTxt=w=>!w?.steam?.kg?"":w.post?.kg?`Steam room: ${kgd(w.post.kg-w.steam.kg)}`:w.pre?.kg?`${kgd(w.pre.kg-w.steam.kg)} since before the workout`:"";
// Where the +/- buttons start from: today's reading if there is one, otherwise the last session's.
const wBase=w=>{const W=S.act?.weigh||{};return w==="steam"?+(W.post?.kg||W.pre?.kg)||wLast():wLast()};
const steamW=a=>`<div class="stw"><small>Weight after the steam room <span class="opt">optional</span></small>${wBody("steam")}${steamTxt(a.weigh)?`<p class="sm wl">${esc(steamTxt(a.weigh))}</p>`:""}</div>`;
const wSave=a=>{const o={},W=a.weigh||{},st=a.pre?.steam||{};
  if(W.steam?.kg&&!st.skip)st.done=true; // weighed after it, so he did it
  ["pre","post","steam"].forEach(k=>{const x=W[k];if(k!=="steam"||(st.done&&x?.kg))o[k]={kg:x?.kg||null,photo:x?.photo||null}});
  return o.pre.kg||o.post.kg||o.steam?o:null};
{const st=document.createElement("style");st.textContent=`.stw{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}.stw>small{display:block;margin-bottom:8px}.stw p{margin:10px 0 0}.stc .stw{margin-bottom:14px}.stw [data-a="wphoto"]{background:var(--fill);color:var(--ink);box-shadow:none}`;document.head.appendChild(st)}
