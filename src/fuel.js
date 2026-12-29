// ===== Nutrition: protein shakes, morning drinks and supplements, with doses, check-offs and reminders =====
// Drinks and shakes can list what goes in them (parts: [{n:name,a:amount}]). Injected by build.py after hist.js. The plan and the log are kept only on this phone (localStorage "kb-fuel"): kb_docs is
// open to anyone with the site's key. If reminders are on, supabase/functions/kb-remind gets the names, doses, times and
// today's ticks, in a table that the site's key can't read.
// FU.items: {id:{name,kind,dose,unit,protein,days:[0=Mon..6],slots:[{id,t:"HH:MM"|"wb"|"wo"}],rem,from,to,alt}}; "wb" = before training, "wo" = after training.
// seed: set once the built-in drinks (FUD) have been added, so removing one doesn't bring it back.
// alt: "YYYY-MM-DD" makes it every other day, counted from that date, and days is ignored.
// FU.log: {"YYYY-MM-DD":{"item@slot" | "x-…":{n,k,d,u,p,at}}}. An entry copies the name and dose, so later edits don't rewrite the past.
const FUK={shake:"Shake",drink:"Drink",supp:"Supplement"};
const FUU=["scoop","g","mg","mcg","IU","ml","capsule","softgel","tablet","drop","tsp","capful","glass","cup"];
const FUQ=[["Protein shake","shake","scoop","wb"],["Morning drink","drink","glass","07:00"],["Creatine","supp","g","07:00"],["Multivitamin","supp","tablet","07:00"],["Vitamin D","supp","IU","07:00"],["Omega-3","supp","capsule","07:00"],["Magnesium","supp","mg","21:00"]];
const FUG=[["am","Morning"],["wb","Before training"],["mid","Daytime"],["wo","After training"],["pm","Evening"]];
const FU=(()=>{let v=null;try{v=JSON.parse(localStorage.getItem("kb-fuel")||"null")}catch(e){}return{items:v?.items||{},log:v?.log||{},seed:v?.seed||0}})();
const fuSave=()=>{try{localStorage.setItem("kb-fuel",JSON.stringify(FU))}catch(e){toast("Couldn't save on this phone. Storage is full.");return false}fuPushSoon();return true};
const p2=n=>String(n).padStart(2,"0");
const fuKey=t=>{const d=new Date(t);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())};
const fuT0=k=>{const[y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d).getTime()};
const fuWd=k=>(new Date(fuT0(k)).getDay()+6)%7;
const fuHM=t=>{const d=new Date(t);return p2(d.getHours())+":"+p2(d.getMinutes())};
const fuNum=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)&&n>0?Math.round(n*100)/100:0};
const fuClock=t=>{const[h,m]=t.split(":").map(Number);return new Date(2020,0,1,h,m).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})};
const fuDose=(d,u)=>d?d+" "+(d!==1&&/^(scoop|capsule|softgel|tablet|drop|capful|cup)$/.test(u)?u+"s":d!==1&&u==="glass"?"glasses":u):"";
const fuTr=t=>t==="wo"||t==="wb";
const fuGrp=t=>fuTr(t)?t:t<"11:00"?"am":t<"17:00"?"mid":"pm";
const fuOnDay=(i,k)=>i.alt?Math.round((fuT0(k)-fuT0(i.alt))/86400000)%2===0:i.days.includes(fuWd(k));
const fuTrained=k=>sesList().some(([,s])=>fuKey(s.start)===k);
// Everything planned for a day, ticked or not. "Before training" counts from the moment a session starts, "After training" once one is saved.
const fuPlan=k=>{const tr=fuTrained(k),go=tr||(!!S.act?.start&&fuKey(S.act.start)===k),lg=FU.log[k]||{},o=[];
  Object.entries(FU.items).forEach(([id,i])=>{if(i.from>k||(i.to&&k>=i.to)||!fuOnDay(i,k))return;i.slots.forEach(s=>{const key=id+"@"+s.id;o.push({key,id,i,t:s.t,log:lg[key],need:s.t==="wo"?tr||!!lg[key]:s.t==="wb"?go||!!lg[key]:true})})});
  return o.sort((a,b)=>a.t.localeCompare(b.t)||a.i.name.localeCompare(b.i.name))};
const fuScore=k=>{const p=fuPlan(k).filter(x=>x.need);return{n:p.filter(x=>x.log).length,of:p.length}};
const fuLate=()=>{const hm=fuHM(Date.now());return fuPlan(fuKey(Date.now())).filter(x=>x.need&&!x.log&&(fuTr(x.t)||x.t<=hm))};
const fuParts=l=>(l||[]).map(x=>({n:String(x.n||"").trim(),a:String(x.a||"").trim()})).filter(x=>x.n);
const fuPartTxt=l=>(l||[]).map(x=>[x.n,x.a].filter(Boolean).join(" ")).join(" · ");
const fuEntry=(i,at)=>({n:i.name,k:i.kind,d:i.dose||0,u:i.unit,p:i.protein||0,at,...(i.parts?.length?{parts:fuParts(i.parts)}:{})});
const fuDay=()=>S.fday||fuKey(Date.now());
const fuAt=k=>k===fuKey(Date.now())?Date.now():fuT0(k)+12*3600000;
const fuPut=(k,key,v)=>{const l={...(FU.log[k]||{})};if(v)l[key]=v;else delete l[key];if(Object.keys(l).length)FU.log[k]=l;else delete FU.log[k];return fuSave()};
const fuDraw=()=>{const a=sh.querySelector(".sheet"),y=a?a.scrollTop:0;draw();const b=sh.querySelector(".sheet");if(b)b.scrollTop=y};

const FUI={shake:'<path d="M6 9h12l-1.4 10.2a1.5 1.5 0 0 1-1.5 1.3H8.9a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M12 9l1.5-5.5H16.5M6.7 14h10.6"/>',drink:'<path d="M5.5 8.5h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16.5 10.5h1.3a2.3 2.3 0 0 1 0 4.6h-1.5M9 5.5V3.8M13 5.5V3.8"/>',supp:'<rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="M9.3 9.3l5.4 5.4"/>'};
const fuIcon=(k,s=20)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FUI[k]||FUI.supp}</svg>`;
const fuWhen=(x,late)=>x.t==="wo"?(x.need?"After today's session":"On training days"):x.t==="wb"?(x.need?"Due with today's session":"On training days"):(late?"Due since ":"")+fuClock(x.t);
const fuTick='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// A drink or shake with ingredients is one line too; its arrow opens the recipe (S.fxp holds the open ones).
const fuRow=(x,late)=>{const l=x.log,ds=l?fuDose(l.d,l.u):fuDose(x.i.dose,x.i.unit),nm=l?l.n:x.i.name,parts=(l||x.i).parts||[],pr=l?l.p:x.i.protein,k=esc(x.key),due=!l&&(late||(fuTr(x.t)&&x.need));
  const sub=l?"Taken at "+fuClock(fuHM(l.at)):fuWhen(x,late),box=`<button class="fuc" data-a="futick" data-k="${k}" aria-pressed="${!!l}" aria-label="${esc(nm)} taken">${l?fuTick:""}</button>`,cls=`fur ${l?"on":""} ${due?"late":""}`;
  if(!parts.length)return `<div class="${cls}">${box}<button class="fub" data-a="fuopen" data-k="${k}"><span class="t"><strong>${esc(nm)}</strong><small>${esc(sub)}</small></span>${ds?`<span class="fud">${esc(ds)}</span>`:""}</button></div>`;
  const o=!!S.fxp?.[x.key],tag=ds||(pr?pr+" g protein":"");
  return `<div class="${cls}">${box}<button class="fub" data-a="fuexp" data-k="${k}" aria-expanded="${o}"><span class="t"><strong>${esc(nm)}</strong><small>${esc(sub)}</small></span>${tag?`<span class="fud">${esc(tag)}</span>`:""}<span class="fux ${o?"o":""}">${chev("M6 9l6 6 6-6")}</span></button></div>${o?`<div class="furx"><ul>${parts.map(q=>`<li class="i"><button class="fuii" data-a="fuinfo" data-n="${esc(q.n)}" data-v="${esc(q.a)}"><span>${esc(q.n)}</span><span class="fuiv">${esc(q.a)}</span><span class="fuic">${chev("M9 5l7 7-7 7")}</span></button></li>`).join("")}</ul><div class="fuxb">${FU.items[x.id]&&!FU.items[x.id].to?`<button class="btn sm" data-a="fuedit" data-time="1" data-id="${esc(x.id)}">Change time</button>`:""}<button class="btn sm" data-a="fuopen" data-k="${k}">Change amounts</button></div></div>`:""}`};

const fuStrip=()=>{const td=fuKey(Date.now()),sel=fuDay(),end=new Date(fuT0(td));end.setDate(end.getDate()+(S.fwk||0)*7);
  const ds=Array.from({length:7},(_,j)=>{const d=new Date(end);d.setDate(d.getDate()-6+j);return fuKey(d)}),C=2*Math.PI*17;
  return `<div class="fuw"><button class="fua" data-a="fuwk" data-d="-1" aria-label="Earlier week">${chev("M15 5l-7 7 7 7")}</button><div class="fuds">${ds.map(k=>{const s=fuScore(k),d=new Date(fuT0(k)),f=s.of?s.n/s.of:0;return `<button class="fuday ${k===sel?"sel":""}" data-a="fuday" data-k="${k}" aria-pressed="${k===sel}" aria-label="${esc(d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}))}, ${s.n} of ${s.of} taken"><span>${k===td?"Today":d.toLocaleDateString(undefined,{weekday:"short"})}</span><i><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/>${f?`<circle class="a" cx="20" cy="20" r="17" stroke-dasharray="${C*f} ${C}"/>`:""}</svg><b>${d.getDate()}</b></i></button>`}).join("")}</div><button class="fua" data-a="fuwk" data-d="1" ${S.fwk?"":"disabled"} aria-label="Later week">${chev("M9 5l7 7-7 7")}</button></div>`};

const fuChips=()=>FUQ.map((q,j)=>`<button class="chip" data-a="funew" data-q="${j}">${esc(q[0])}</button>`).join("");
const vFuel=()=>{const k=fuDay(),td=fuKey(Date.now()),live=Object.values(FU.items).some(i=>!i.to);
  
  if(!live&&!Object.keys(FU.log).length)return `<div class="card"><h3>What do you take?</h3><p class="mute" style="margin:6px 0 14px">Add each shake, drink and supplement once with its dose and time. Then you just tick them off each day.</p><div class="chips">${fuChips()}<button class="chip" data-a="funew">Something else</button><button class="chip" data-a="fupasteo">Paste a list</button></div></div>`;
  const pl=fuPlan(k),keys=new Set(pl.map(x=>x.key)),lg=FU.log[k]||{},ex=Object.entries(lg).filter(([q])=>!keys.has(q)).sort((a,b)=>a[1].at-b[1].at),s=fuScore(k);
  const pr=Math.round(Object.values(lg).reduce((t,e)=>t+(+e.p||0),0)),hasP=pr>0||Object.values(FU.items).some(i=>!i.to&&i.protein),lt=k===td?new Set(fuLate().map(x=>x.key)):new Set();
  return fuStrip()+`<div class="card fusum"><div><b class="dot">${s.n}/${s.of}</b><span>${k===td?"taken today":"taken "+esc(new Date(fuT0(k)).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"}))}</span></div>${hasP?`<div><b class="dot">${pr} g</b><span>protein</span></div>`:""}<button class="btn" data-a="funew">Add</button></div>`
  +FUG.map(([g,n])=>{const l=pl.filter(x=>fuGrp(x.t)===g);if(!l.length)return "";const open=l.filter(x=>!x.log);return `<div class="fug"><div class="fuh"><h3>${n}</h3>${open.length>1?`<button class="btn g sm" data-a="fuall" data-g="${g}">Tick all</button>`:""}</div><div class="card ful">${l.map(x=>fuRow(x,lt.has(x.key))).join("")}</div></div>`}).join("")
  +(pl.length?"":`<div class="empty">Nothing planned for this day.</div>`)
  +(ex.length?`<div class="fug"><div class="fuh"><h3>Also logged</h3></div><div class="card ful">${ex.map(([q,e])=>`<div class="fur on"><span class="fuki">${fuIcon(e.k)}</span><button class="fub" data-a="fuopen" data-k="${esc(q)}"><span class="t"><strong>${esc(e.n)}</strong><small>${esc(fuClock(fuHM(e.at)))}</small>${e.parts?.length?`<small class="fupt">${esc(fuPartTxt(e.parts))}</small>`:""}</span>${e.d?`<span class="fud">${esc(fuDose(e.d,e.u))}</span>`:""}</button></div>`).join("")}</div></div>`:"")
  +`<button class="btn" style="width:100%;margin:4px 0 16px" data-a="fulog">Log a one-off shake, drink or supplement</button>`+fuRemCard()+`<p class="sm mute" style="margin:0 4px">Your plan and log are saved on this phone only.</p>`};

// ---- Built-in items: each is added to the plan once per phone, then edited or removed like anything else ----
// v is the FU.seed version that brought the item in, so a later addition reaches phones that already have the earlier ones.
const FUD=[
  {v:1,id:"mdrink",name:"Morning drink",kind:"drink",t:"07:00",unit:"glass",protein:0,parts:[["Creatine monohydrate","10 g"],["GRNS greens powder","10 g"],["Cinnamon powder","½ tsp"],["Turmeric","½ tsp"],["Cayenne pepper","½ tsp"],["Apple cider vinegar","1 capful"],["Lemon juice","1 large lemon"]]},
  {v:1,id:"pshake",name:"Protein shake",kind:"shake",t:"wb",unit:"scoop",protein:22,parts:[["Earth Protein","1 heaped scoop"],["Nespresso NOLA pod","1 long black"],["Water",""]]},
  {v:3,id:"omega3",name:"Omega-3 fish oil",kind:"supp",t:"08:00",dose:2,unit:"softgel"},
  {v:3,id:"d3k2",name:"Vitamin D3 + K2",kind:"supp",t:"08:00",dose:1,unit:"capsule",alt:true},
  {v:3,id:"magnes",name:"Magnesium",kind:"supp",t:"21:00",dose:3,unit:"tablet"}];
if(FU.seed<3){const k=fuKey(Date.now()),z=FU.seed===1&&FU.items.pshake?.slots.find(q=>q.id==="s1"&&q.t==="wo");if(z)z.t="wb"; // version 1 had the shake after training
  FUD.forEach(d=>{if(d.v<=FU.seed||Object.values(FU.items).some(i=>i.name.toLowerCase()===d.name.toLowerCase()))return;
    FU.items[d.id]={name:d.name,kind:d.kind,dose:d.dose||0,unit:d.unit,protein:d.protein||0,parts:(d.parts||[]).map(([n,a])=>({n,a})),days:[0,1,2,3,4,5,6],slots:[{id:"s1",t:d.t}],rem:true,from:k,...(d.alt?{alt:k}:{})}});
  FU.seed=3;try{localStorage.setItem("kb-fuel",JSON.stringify(FU))}catch(e){}}

// ---- Sheets ----
const fuUnits=e=>`<label class="f">Unit<select id="fuu" data-e="unit">${[...new Set([...FUU,e.unit])].map(u=>`<option ${u===e.unit?"selected":""}>${esc(u)}</option>`).join("")}</select></label>`;
const fuKinds=e=>`<div class="chips" role="group" aria-label="Type">${Object.entries(FUK).map(([k,n])=>`<button class="chip fuk ${e.kind===k?"on":""}" aria-pressed="${e.kind===k}" data-a="fukind" data-k="${k}">${fuIcon(k,17)}${n}</button>`).join("")}</div>`;
const fuPartsEd=e=>`<div><div class="sm mute" style="margin-bottom:6px">What goes in it</div><div style="display:grid;gap:6px">${(e.parts||[]).map((x,j)=>`<div class="fupr"><input type="text" id="fupn${j}" data-fupj="${j}" data-fupf="n" maxlength="60" value="${esc(x.n)}" placeholder="Ingredient" aria-label="Ingredient ${j+1}"><input type="text" id="fupa${j}" data-fupj="${j}" data-fupf="a" maxlength="30" value="${esc(x.a)}" placeholder="Amount" aria-label="Amount of ingredient ${j+1}"><button class="btn g" data-a="fuprm" data-j="${j}" aria-label="Remove ingredient ${j+1}">✕</button></div>`).join("")}</div><button class="btn g sm" data-a="fupadd" style="margin-top:4px">+ Ingredient</button></div>`;
const fuBasics=e=>`${fuKinds(e)}<label class="f">Name<input type="text" id="fun" data-e="name" maxlength="60" value="${esc(e.name)}" placeholder="${e.kind==="shake"?"e.g. Whey protein":e.kind==="drink"?"e.g. Lemon water, greens":"e.g. Creatine"}"></label>
<div class="grid2"><label class="f">Dose<input type="text" inputmode="decimal" id="fudz" data-e="dose" value="${esc(e.dose||"")}" placeholder="${e.parts?.length?"Optional":"Check the label"}"></label>${fuUnits(e)}</div>
${e.kind==="supp"?"":`${fuPartsEd(e)}<label class="f">Protein, grams (optional)<input type="text" inputmode="decimal" id="fup" data-e="protein" value="${esc(e.protein||"")}"></label>`}`;
const fuWhenEd=e=>`<div><div class="sm mute" style="margin-bottom:6px">When</div><div style="display:grid;gap:8px">${e.slots.map((x,j)=>`<div class="fus"><select data-fuw="${j}" id="fuw${j}" aria-label="When ${j+1}">${[["","At a set time"],["wb","Before training"],["wo","After training"]].map(([v,n])=>`<option value="${v}" ${(fuTr(x.t)?x.t:"")===v?"selected":""}>${n}</option>`).join("")}</select>${fuTr(x.t)?"":`<input type="time" id="fut${j}" data-fut="${j}" value="${esc(x.t)}" aria-label="Time ${j+1}">`}${e.slots.length>1?`<button class="btn g" data-a="fusrm" data-j="${j}" aria-label="Remove this time">✕</button>`:""}</div>`).join("")}</div>${e.slots.length<6?`<button class="btn g sm" data-a="fusadd" style="margin-top:4px">+ Another time of day</button>`:""}${e.slots.some(x=>fuTr(x.t))?`<p class="sm mute" style="margin:6px 0 0">Before training is due when you start a session, after training once you save one. Reminders only go out at set times.</p>`:""}</div>`;
const fuRemEd=e=>`<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="fur" data-e="rem" ${e.rem?"checked":""}>Remind me at the set times</label>`;
const fuItemForm=s=>{const e=s.e;if(s.time)return `<div class="bar"><h2>${esc(e.name)}: time</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:14px"><p class="mute" style="margin:0">This moves it in your plan, not just for today.</p>${fuWhenEd(e)}${fuRemEd(e)}</div><div class="cfoot"><button class="btn p" style="flex:1" data-a="fusave">Save time</button></div>`;return `<div class="bar"><h2>${s.id?"Edit "+esc(FU.items[s.id]?.name||""):"Add to your plan"}</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:14px">${s.id||s.q?"":`<div class="chips">${fuChips()}<button class="chip" data-a="fupasteo">Paste a list</button></div>`}${fuBasics(e)}
${fuWhenEd(e)}
<div><div class="sm mute" style="margin-bottom:6px">Days</div><div class="chips" style="margin-bottom:8px"><button class="chip ${e.alt?"":"on"}" aria-pressed="${!e.alt}" data-a="fualt" data-v="">Days of the week</button><button class="chip ${e.alt?"on":""}" aria-pressed="${!!e.alt}" data-a="fualt" data-v="0">Every other day</button></div>${e.alt?`<div class="chips">${["Today","Tomorrow"].map((n,j)=>{const on=fuOnDay(e,fuKey(Date.now()))===!j;return `<button class="chip ${on?"on":""}" aria-pressed="${on}" data-a="fualt" data-v="${j}">Next one ${n.toLowerCase()}</button>`}).join("")}</div>`:`<div class="fudd">${["M","T","W","T","F","S","S"].map((n,j)=>`<button class="${e.days.includes(j)?"on":""}" data-a="fudd" data-j="${j}" aria-pressed="${e.days.includes(j)}" aria-label="${["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][j]}">${n}</button>`).join("")}</div>`}</div>
${fuRemEd(e)}</div>
<div class="cfoot"><button class="btn p" style="flex:1" data-a="fusave">Save</button>${s.id?`<button class="btn d" data-a="fudel" data-id="${esc(s.id)}">Remove</button>`:""}</div>`};
const fuSched=(i,key)=>{const t=i.slots.find(q=>key.endsWith("@"+q.id))?.t;return t==="wb"?"Before training":t==="wo"?"After training":t?fuClock(t):""};
const fuDayForm=s=>{const e=s.e,id=s.key?.includes("@")?s.key.split("@")[0]:"",i=FU.items[id];
  return `<div class="bar"><h2>${s.key?esc(e.name):"Log a one-off"}</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:14px">${i||id?`${!e.dose&&!i?.dose&&e.parts?.length?"":`<div class="grid2"><label class="f">Dose this time<input type="text" inputmode="decimal" id="fudz" data-e="dose" value="${esc(e.dose||"")}"></label>${fuUnits(e)}</div>`}${i&&i.dose?`<p class="sm mute" style="margin:0">Your plan is ${esc(fuDose(i.dose,i.unit))}. A change here only affects this day.</p>`:i&&e.parts?.length?`<p class="sm mute" style="margin:0">A change here only affects this day.</p>`:""}${e.parts?.length||i?.parts?.length?fuPartsEd(e):""}`:fuBasics(e)}
${i&&!i.to?`<div class="fusch"><span>Scheduled<strong>${esc(fuSched(i,s.key))}</strong></span><button class="btn" data-a="fuedit" data-time="1" data-id="${esc(id)}">Change time</button></div>`:""}${!e.parts?.length&&fuInfo(e.name)?`<button class="btn" data-a="fuinfo" data-n="${esc(e.name)}" data-v="${esc(fuDose(e.dose,e.unit))}">Benefits and daily amount</button>`:""}${i&&!s.was&&s.day===fuKey(Date.now())?"":`<label class="f">Taken at<input type="time" id="fuat" data-e="at" value="${esc(e.at)}"></label>`}</div>
<div class="cfoot"><button class="btn p" style="flex:1" data-a="fudsave">${s.was?"Save":"Mark as taken"}</button>${s.was?`<button class="btn d" data-a="fuundo">${id?"Not taken":"Delete"}</button>`:""}${i&&!i.to?`<button class="btn" data-a="fuedit" data-id="${esc(id)}">Edit plan</button>`:""}</div>`};

// ---- Reminders: Web Push from supabase/functions/kb-remind ----
const FUR=(window.KB_CONFIG?.supabaseUrl||"")+"/functions/v1/kb-remind";
const fuCan=()=>"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const fuOn=()=>{try{return localStorage.getItem("kb-remind")==="1"}catch(e){return false}};
const fuFlag=v=>{try{v?localStorage.setItem("kb-remind","1"):localStorage.removeItem("kb-remind")}catch(e){}};
const fuCall=async b=>{const r=await fetch(FUR,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Reminder service error "+r.status);return j};
const fuState=()=>{const k=fuKey(Date.now()),slots=[];Object.entries(FU.items).forEach(([id,i])=>{if(i.to||!i.rem)return;i.slots.forEach(s=>{if(!fuTr(s.t))slots.push({id:id+"@"+s.id,t:s.t,days:i.days,...(i.alt?{alt:i.alt}:{}),label:[i.name,fuDose(i.dose,i.unit)].filter(Boolean).join(" ")})})});
  return{tz:Intl.DateTimeFormat().resolvedOptions().timeZone,slots:slots.slice(0,100),done:{d:k,ids:Object.keys(FU.log[k]||{}).filter(x=>x.includes("@"))}}};
const fuSub=async make=>{const reg=await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();if(s||!make)return s;
  const {key}=await fuCall({a:"key"});const b=atob(key.replace(/-/g,"+").replace(/_/g,"/"));return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(b,c=>c.charCodeAt(0))})};
const fuSync=async()=>{if(!fuOn()||!fuCan()||!navigator.onLine)return;try{if(Notification.permission!=="granted")return;const s=await fuSub(true);await fuCall({a:"save",sub:s.toJSON(),state:fuState()})}catch(e){console.warn("reminder sync failed",e)}};
let fuPT;const fuPushSoon=()=>{clearTimeout(fuPT);fuPT=setTimeout(fuSync,700)};
addEventListener("online",fuPushSoon);setTimeout(fuSync,4000);
const fuRemCard=()=>{const ios=/iPhone|iPad/.test(navigator.userAgent),on=fuOn()&&fuCan()&&Notification.permission==="granted";
  const [txt,btn]=!fuCan()?[ios?"To get reminders on your lock screen, open the app from its home-screen icon.":"This browser can't show reminders.",""]
    :Notification.permission==="denied"?["Notifications are blocked for this app. Allow them in your phone's Settings, under Notifications.",""]
    :on?["You get a notification at each set time if something isn't ticked yet.",`<button class="btn sm" data-a="futest">Send a test</button><button class="btn g sm" data-a="furoff">Turn off</button>`]
    :["Get a notification at each set time if something isn't ticked yet. The reminder service gets the names, doses and times.",`<button class="btn p sm" data-a="furon">Turn on reminders</button>`];
  return `<div class="card"><h3>Reminders${on?` <span class="flag">on</span>`:""}</h3><p class="sm mute" style="margin:6px 0 0">${txt}</p>${btn?`<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${btn}</div>`:""}</div>`};

// ---- Badge on the tab: how many are due now ----
const fuBadge=()=>{const a=document.querySelector('#nav a[data-v="nutrition"]');if(!a)return;const n=S.got<3?0:fuLate().length;let b=a.querySelector(".fubg");if(!n){b?.remove();a.setAttribute("aria-label","Supplements and nutrition");return}
  if(!b){b=document.createElement("b");b.className="fubg";a.appendChild(b)}b.textContent=n;a.setAttribute("aria-label",`Supplements and nutrition, ${n} due`)};
let fuDaySeen=fuKey(Date.now());
const fuBeat=()=>{const k=fuKey(Date.now());if(k!==fuDaySeen){fuDaySeen=k;S.fday="";S.fwk=0;fuPushSoon()}if(S.v==="nutrition"&&!S.sheet)draw();else fuBadge()};
setInterval(fuBeat,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)fuBeat()});
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.go==="nutrition"){S.fday="";S.fwk=0;S.sheet=null;S.lock=false;if(location.hash==="#nutrition")draw();else location.hash="nutrition"}});

// Pasted plan. One line per item, "Name | drink | 1 glass | 07:00, 21:00 | Mon Wed | protein 22 g"; "- ingredient: amount" lines go inside it.
const fuUnit=u=>{const x=u.toLowerCase().replace(/^teaspoons?$/,"tsp").replace(/^caps?$/,"capsule").replace(/^(grams?|gm)$/,"g").replace(/^glasses$/,"glass"),y=FUU.find(k=>k.toLowerCase()===x||k.toLowerCase()+"s"===x);return y||u.slice(0,20)};
const fuParse=txt=>{const out=[],bad=[];String(txt).split(/\r?\n/).forEach(raw=>{const ln=raw.replace(/```/g,"").trim();if(!ln)return;
  const ing=ln.match(/^[-•*–]\s*(.+)$/);if(ing){const it=out[out.length-1];if(!it){bad.push(ln);return}const k=ing[1].lastIndexOf(":");it.parts.push(k>0?{n:ing[1].slice(0,k).trim(),a:ing[1].slice(k+1).trim()}:{n:ing[1].trim(),a:""});return}
  const f=ln.split("|").map(x=>x.trim()).filter(Boolean),it={name:f.shift()||"",kind:"",dose:0,unit:"",protein:0,ts:[],days:[],parts:[]};if(!it.name){bad.push(ln);return}
  f.forEach(x=>{let m;const l=x.toLowerCase();
    if(/^(shake|drink|supplement)$/.test(l)){it.kind=l==="supplement"?"supp":l;return}
    if((m=l.match(/^protein\s+([\d.,]+)\s*g?$/))){it.protein=fuNum(m[1]);return}
    const bits=l.split(/\s*,\s*|\s+and\s+/),ts=bits.map(b=>{if(/^after (training|workout)$/.test(b))return "wo";if(/^before (training|workout)$/.test(b))return "wb";const t=b.match(/^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/);if(!t||(!t[2]&&!t[3]))return null;const h=t[3]?(+t[1]%12)+(t[3]==="pm"?12:0):+t[1],n=+(t[2]||0);return h<24&&n<60?p2(h)+":"+p2(n):null});
    if(ts.every(Boolean)){it.ts.push(...ts);return}
    if(l==="every day"||l==="daily"){it.days=[0,1,2,3,4,5,6];return}
    if(/^every (other|second) day$/.test(l)){it.alt=true;return}
    if(l==="weekdays"){it.days=[0,1,2,3,4];return}
    const ds=l.split(/[\s,]+/).map(d=>["mon","tue","wed","thu","fri","sat","sun"].indexOf(d.slice(0,3)));if(ds.every((d,q)=>d>=0&&/^[a-z]+$/.test(l.split(/[\s,]+/)[q]))){it.days=[...new Set(ds)].sort();return}
    if((m=x.match(/^([\d.,]+)\s*(\D.*)$/))&&fuNum(m[1])){it.dose=fuNum(m[1]);it.unit=fuUnit(m[2].trim());return}
    bad.push(x+" ("+it.name+")")});
  out.push(it)});return{out,bad}};
const fuPasteForm=s=>`<div class="bar"><h2>Paste a list</h2><button class="btn g" data-a="close">Close</button></div><p class="mute" style="margin:0 0 10px">One item per line, with its ingredients under it. Items you already have with the same name are updated.</p><textarea id="fupaste" data-e="txt" rows="10" style="min-height:220px" placeholder="Morning drink | drink | 07:00&#10;- Lemon juice: 1 lemon&#10;Vitamin D | supplement | 1 tablet | 07:00">${esc(s.e.txt)}</textarea>${s.bad?.length?`<div class="prov" role="alert">Nothing was added. I couldn't read: ${esc(s.bad.slice(0,5).join("; "))}</div>`:""}<div class="cfoot"><button class="btn p" style="flex:1" data-a="fupsave">Add to my plan</button></div>`;
const fuBlank=q=>({kind:q?q[1]:"supp",name:q?q[0]:"",dose:"",unit:q?q[2]:"capsule",protein:"",parts:[],days:[0,1,2,3,4,5,6],slots:[{id:uid("t"),t:q?q[3]:"07:00"}],rem:true});
const fuFrom=l=>({kind:l.k,name:l.n,dose:l.d,unit:l.u,protein:l.p,parts:fuParts(l.parts),at:fuHM(l.at)});
Object.assign(acts,{
  fuday:d=>{S.fday=d.k===fuKey(Date.now())?"":d.k;draw()},
  fuwk:d=>{S.fwk=Math.min(0,(S.fwk||0)+ +d.d);const e=new Date(fuT0(fuKey(Date.now())));e.setDate(e.getDate()+S.fwk*7);S.fday=S.fwk?fuKey(e):"";draw()},
  futick:d=>{const k=fuDay(),x=fuPlan(k).find(p=>p.key===d.k);if(!x)return;fuPut(k,d.k,x.log?null:fuEntry(x.i,fuAt(k)));navigator.vibrate?.(12);draw()},
  fuall:d=>{const k=fuDay();fuPlan(k).filter(x=>fuGrp(x.t)===d.g&&!x.log).forEach(x=>{(FU.log[k]=FU.log[k]||{})[x.key]=fuEntry(x.i,fuAt(k))});fuSave();navigator.vibrate?.(12);draw()},
  fuexp:d=>{S.fxp={...(S.fxp||{}),[d.k]:!S.fxp?.[d.k]};draw()},
  fuopen:d=>{const k=fuDay(),l=FU.log[k]?.[d.k],i=FU.items[d.k.split("@")[0]];if(!l&&!i)return;S.sheet={k:"fuday",day:k,key:d.k,was:!!l,e:fuFrom(l||fuEntry(i,fuAt(k)))};draw()},
  fulog:()=>{const k=fuDay();S.sheet={k:"fuday",day:k,key:"",e:{kind:"shake",name:"",dose:"",unit:"scoop",protein:"",at:fuHM(fuAt(k))}};draw()},
  fudsave:()=>{const s=S.sheet,e=s.e,nm=String(e.name).trim();if(!nm){toast("Give it a name");return}const d=fuNum(e.dose),[h,m]=(e.at||"12:00").split(":").map(Number),t=new Date(fuT0(s.day));t.setHours(h,m);
    const i=FU.items[(s.key||"").split("@")[0]],old=FU.log[s.day]?.[s.key];let p=e.kind==="supp"?0:fuNum(e.protein);
    if(s.key?.includes("@")){const bd=i?i.dose:old?.d,bp=i?i.protein:old?.p,bu=i?i.unit:old?.u;p=bp?(bd&&d&&bu===e.unit?Math.round(bp*d/bd*10)/10:bp):0} // half a scoop is half the protein
    fuPut(s.day,s.key||uid("x"),{n:nm,k:e.kind,d,u:e.unit,p,at:t.getTime(),...(e.kind!=="supp"&&fuParts(e.parts).length?{parts:fuParts(e.parts)}:{})});S.sheet=null;draw()},
  fuundo:()=>{const s=S.sheet;fuPut(s.day,s.key,null);S.sheet=null;draw()},
  funew:d=>{S.sheet={k:"fuitem",id:"",q:d.q!=null,e:fuBlank(d.q!=null?FUQ[+d.q]:null)};draw()},
  fupasteo:()=>{S.sheet={k:"fupaste",e:{txt:""}};draw()},
  fupsave:()=>{const s=S.sheet,{out,bad}=fuParse(s.e.txt);if(!out.length&&!bad.length){toast("Paste your list first");return}if(bad.length){s.bad=bad;fuDraw();return}
    const k=fuKey(Date.now());out.forEach(x=>{const o=Object.entries(FU.items).find(([,i])=>!i.to&&i.name.toLowerCase()===x.name.toLowerCase()),old=o?.[1],kind=x.kind||old?.kind||"supp",ts=[...new Set(x.ts)];
      FU.items[o?o[0]:uid("f")]={name:x.name.slice(0,60),kind,dose:x.dose||old?.dose||0,unit:x.unit||old?.unit||{shake:"scoop",drink:"glass",supp:"capsule"}[kind],protein:x.protein||old?.protein||0,parts:x.parts.length?fuParts(x.parts):old?.parts||[],days:x.days.length?x.days:old?.days||[0,1,2,3,4,5,6],
        slots:ts.length?ts.map(t=>old?.slots.find(q=>q.t===t)||{id:uid("t"),t}):old?.slots||[{id:uid("t"),t:"07:00"}],rem:old?old.rem:true,from:old?.from||k,...(x.alt?{alt:old?.alt||k}:old?.alt&&!x.days.length?{alt:old.alt}:{})}});
    navigator.storage?.persist?.().catch(()=>{});if(fuSave())toast(out.length===1?out[0].name+" added":out.length+" items added");S.sheet=null;S.fday="";S.fwk=0;draw()},
  fuedit:d=>{const i=FU.items[d.id];if(!i)return;S.sheet={k:"fuitem",id:d.id,time:!!d.time,e:JSON.parse(JSON.stringify(i))};draw()},
  fukind:d=>{const e=S.sheet.e;e.kind=d.k;if(!e.dose)e.unit={shake:"scoop",drink:"glass",supp:"capsule"}[d.k];fuDraw()},
  fupadd:()=>{const e=S.sheet.e;(e.parts=e.parts||[]).push({n:"",a:""});fuDraw();document.getElementById("fupn"+(e.parts.length-1))?.focus()},
  fuprm:d=>{S.sheet.e.parts.splice(+d.j,1);fuDraw()},
  fusadd:()=>{S.sheet.e.slots.push({id:uid("t"),t:"19:00"});fuDraw()},
  fusrm:d=>{S.sheet.e.slots.splice(+d.j,1);fuDraw()},
  fualt:d=>{const e=S.sheet.e;if(d.v==="")delete e.alt;else{const t=new Date(fuT0(fuKey(Date.now())));t.setDate(t.getDate()+ +d.v);e.alt=fuKey(t)}fuDraw()},
  fudd:d=>{const e=S.sheet.e,j=+d.j;e.days=e.days.includes(j)?e.days.filter(x=>x!==j):[...e.days,j].sort();fuDraw()},
  fusave:()=>{const s=S.sheet,e=s.e,nm=String(e.name).trim();if(!nm){toast("Give it a name");return}if(!e.alt&&!e.days.length){toast("Pick at least one day");return}if(e.slots.some(x=>!x.t)){toast("Set a time");return}
    const seen=new Set(),slots=e.slots.filter(x=>!seen.has(x.t)&&seen.add(x.t)),first=!Object.keys(FU.items).length;
    FU.items[s.id||uid("f")]={...e,name:nm,dose:fuNum(e.dose),protein:e.kind==="supp"?0:fuNum(e.protein),parts:e.kind==="supp"?[]:fuParts(e.parts),slots,rem:!!e.rem,from:e.from||fuKey(Date.now())};
    if(first)navigator.storage?.persist?.().catch(()=>{});if(fuSave())toast(s.time?"Time changed":s.id?"Plan updated":nm+" added");S.sheet=null;draw()},
  fudel:d=>{const i=FU.items[d.id];ask("Remove "+i.name+"?","It leaves your plan from today. Days you've already logged stay as they are.","Remove",()=>{const k=fuKey(Date.now());if(i.from===k&&!Object.values(FU.log).some(l=>Object.keys(l).some(q=>q.startsWith(d.id+"@"))))delete FU.items[d.id];else i.to=k;fuSave()},true)},
  furon:async()=>{try{if(await Notification.requestPermission()!=="granted"){draw();return}const s=await fuSub(true);await fuCall({a:"save",sub:s.toJSON(),state:fuState()});fuFlag(true);toast("Reminders are on")}catch(e){console.warn(e);toast("Couldn't reach the reminder service. Try again later.")}draw()},
  furoff:async()=>{try{const s=await fuSub(false);if(s){await fuCall({a:"off",sub:s.toJSON()});await s.unsubscribe()}fuFlag(false);toast("Reminders are off")}catch(e){toast("Couldn't turn them off. Check your connection.")}draw()},
  futest:async()=>{try{const s=await fuSub(true);await fuCall({a:"save",sub:s.toJSON(),state:fuState()});await fuCall({a:"test",sub:s.toJSON()});toast("Test sent")}catch(e){toast("The test didn't go through. Try again later.")}},
});
document.addEventListener("input",ev=>{const t=ev.target,pj=t.dataset?.fupj;if(pj!=null&&S.sheet?.e?.parts?.[+pj])S.sheet.e.parts[+pj][t.dataset.fupf]=t.value;const w=t.dataset?.fuw;if(w!=null&&S.sheet?.e?.slots){S.sheet.e.slots[+w].t=t.value||"07:00";fuDraw();return}const j=t.dataset?.fut;if(j!=null&&S.sheet?.e?.slots)S.sheet.e.slots[+j].t=ev.target.value});

{const st=document.createElement("style");st.textContent=`
nav a{position:relative}
.fubg{position:absolute;top:-2px;right:-2px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:var(--act);color:#fff;font-size:11px;font-weight:700;line-height:19px;text-align:center}
.fux{flex:none;width:24px;display:grid;place-items:center;color:var(--mute);transition:transform .2s}.fux.o{transform:rotate(180deg)}
.furx{padding:0 0 14px 44px}.furx ul{list-style:none;margin:0 0 10px;padding:0}.furx li{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.3}.furx li span:last-child{color:var(--mute);text-align:right}
.fuxb{display:flex;gap:8px;flex-wrap:wrap}.fuxb .btn{padding-inline:14px}
.fusch{display:flex;align-items:center;justify-content:space-between;gap:12px}.fusch span{display:grid;font-size:13px;color:var(--mute)}.fusch strong{font-size:16px;font-weight:500;color:var(--ink)}
@media(prefers-reduced-motion:reduce){.fux{transition:none}}
.fuw{display:flex;align-items:center;gap:2px;margin:0 -8px 14px}
.fua{flex:none;width:32px;height:44px;border:0;background:none;color:var(--mute);display:grid;place-items:center;padding:0}.fua:disabled{opacity:.25}
.fuds{flex:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.fuday{border:0;background:none;padding:4px 0;color:var(--mute);display:grid;justify-items:center;gap:5px;font-size:11px}
.fuday i{position:relative;width:38px;height:38px;display:grid;place-items:center;font-style:normal;max-width:100%}
.fuday svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.fuday circle{fill:none;stroke:rgba(255,255,255,.12);stroke-width:3}.fuday circle.a{stroke:var(--act);stroke-linecap:round}
.fuday b{font-size:14px;font-weight:500;color:var(--ink);position:relative}
.fuday.sel{color:var(--ink);font-weight:600}.fuday.sel circle:first-child{fill:rgba(255,255,255,.14)}
.fusum{display:flex;align-items:center;gap:28px}.fusum>.btn{margin-left:auto}.fusum>div{display:grid;gap:6px}.fusum b{font-size:32px}.fusum span{font-size:13px;color:var(--mute)}
.fuh{display:flex;justify-content:space-between;align-items:center;min-height:44px;margin:4px 4px 2px}.fuh h3{font-size:17px}
.fug{margin-bottom:8px}.card.ful{padding:4px 14px}
.fur{display:flex;align-items:center;gap:6px;border-top:1px solid var(--line)}.fur:first-child{border-top:0}
.fuc{flex:none;width:48px;height:56px;margin-left:-10px;border:0;background:none;color:#fff;display:grid;place-items:center;padding:0;position:relative}
.fuc::before{content:"";position:absolute;width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #8a8a8a}
.fuc svg{position:relative}.fur.on .fuc::before{background:var(--act);box-shadow:none}.fur.late .fuc::before{box-shadow:inset 0 0 0 2px var(--act)}
.fuki{flex:none;width:48px;margin-left:-10px;display:grid;place-items:center;color:var(--mute)}
.fub{flex:1;display:flex;align-items:center;gap:12px;min-height:60px;border:0;background:none;text-align:left;padding:8px 0;color:var(--ink)}
.fub .t{flex:1;display:grid}.fub strong{font-weight:500;overflow-wrap:anywhere}.fub small{font-size:13px;color:var(--mute)}
.fur.late small:not(.fupt){color:#ff8a8e}.fur.on strong{color:var(--mute)}
.fub .fupt{margin-top:3px;line-height:1.45}
.fupr{display:grid;grid-template-columns:minmax(0,1fr) 38% 40px;gap:6px}.fupr .btn{padding:0;min-width:0}
.fud{flex:none;font-size:14px;background:rgba(255,255,255,.08);border-radius:8px;padding:4px 9px;font-variant-numeric:tabular-nums}
.chip.fuk{display:inline-flex;align-items:center;gap:7px}
.fus{display:flex;align-items:center;gap:8px}.fus select{flex:1.2;min-width:0}.fus input{flex:1}
.sheet input[type=time]{-webkit-appearance:none;appearance:none;background:rgba(255,255,255,.07);border:1px solid transparent;border-radius:14px;padding:9px 14px;font-size:16px;min-height:46px;width:100%;color:var(--ink);text-align:left}
.sheet input[type=time]::-webkit-date-and-time-value{text-align:left}
.fudd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.fudd button{border:0;height:44px;border-radius:22px;background:rgba(255,255,255,.08);color:var(--mute);font-weight:500;padding:0}.fudd button.on{background:#fff;color:#161616}
`;document.head.appendChild(st)}
