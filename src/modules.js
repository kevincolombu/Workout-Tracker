// ===== Modules: groups of 3 or 4 exercises for one or two muscle groups. They sit between exercises and routines =====
// Train one on its own, or combine a few into a longer workout. A combined workout is a normal session: each round goes through every exercise.
// Yours are saved as modules/{id} {name,groups[1-2 of MUS],items[same shape as a routine's]}. The starters below live in the code and use
// each exercise's own weight and reps, until you edit one: that saves your version under the same id. {off:true} means you removed a starter.
const MD_MIN=3,MD_MAX=4;
const MD0=[
  ["md-legs","Legs",["Legs"],["dbl-front-squat","sa-swing","behind-squat","lunge-plate-reach"]],
  ["md-back","Back",["Back"],["gorilla-row","sa-row","row-rotation","trap-shrug"]],
  ["md-shoulders","Shoulders",["Shoulders"],["sa-press","halo","upright-row-front-raise"]],
  ["md-arms","Arms",["Arms"],["supinated-curl","oh-tri-ext","curl-front-raise"]],
  ["md-abs","Abs",["Core"],["v-up","toe-touch","scissor","hollow"]],
  ["md-obliques","Obliques",["Core"],["hk-woodchop","russian-twist","side-bend","plank-hip-dip"]],
  ["md-legs-shoulders","Legs & Shoulders",["Legs","Shoulders"],["dbl-thruster","tire-deficit-squat-front-raise","rot-thruster"]],
  ["md-legs-core","Legs & Core",["Legs","Core"],["alt-swing","suitcase-carry","dbl-front-squat","belt-chop-swing"]],
  ["md-back-arms","Back & Arms",["Back","Arms"],["two-hand-row","supinated-curl","sa-row","oh-tri-ext"]],
  ["md-chest-shoulders","Chest & Shoulders",["Chest","Shoulders"],["decline-pushup","sa-press","press-side-pull"]],
  ["md-shoulders-core","Shoulders & Core",["Shoulders","Core"],["lth-woodchop","kneel-ots-throw","chop-halo","oh-carry"]]];
const MDG=MUS.map(g=>g[0]),mdMus=gs=>new Set(MUS.filter(g=>gs.includes(g[0])).flatMap(g=>g[1]));
const exId=id=>S.ex[id]?id:Object.keys(S.ex).find(k=>(S.ex[k].aliases||[]).includes(id)); // still found after a rename or merge
const exItem=id=>{const e=S.ex[id];return{ex:id,load:num(e.load),n:num(e.n,1),amount:num(e.amount,12),sets:num(e.sets,1),perSide:!!e.perSide,unit:e.unit||"reps"}};
const mdAll=()=>{const db=S.md||{},o={};
  MD0.forEach(([id,name,groups,ids])=>{if(db[id])return;const l=ids.map(exId).filter(Boolean);if(l.length>=MD_MIN)o[id]={name,groups,items:l.map(exItem)}});
  Object.entries(db).forEach(([id,m])=>{if(!m.off)o[id]={...m,groups:m.groups||[],items:(m.items||[]).map(i=>({...i,ex:exId(i.ex)})).filter(i=>i.ex)}});
  return o};
const mdList=()=>Object.entries(mdAll()).sort(([,a],[,b])=>a.groups.length-b.groups.length||MDG.indexOf(a.groups[0])-MDG.indexOf(b.groups[0])||a.name.localeCompare(b.name));
const mdUsing=id=>mdList().filter(([,m])=>m.items.some(i=>i.ex===id)).map(([,m])=>m.name+" (module)");
// Several modules as one workout. An exercise that is in two of them goes in once.
const mdJoin=ids=>{const all=mdAll(),ms=ids.map(id=>all[id]).filter(Boolean),seen=new Set(),twice=[],items=[];
  ms.forEach(m=>m.items.forEach(i=>{if(seen.has(i.ex)){twice.push(exOf(i.ex).name);return}seen.add(i.ex);items.push({...i,mod:m.name})}));
  return{name:ms.map(m=>m.name).join(" + "),items,twice}};
const mdLen=(items,rounds)=>`${items.length} exercise${items.length===1?"":"s"} · ${rounds} round${rounds===1?"":"s"} · about ${estMin("",{items,rounds})} min`;
const mdIcon=m=>{const c={},ms=mdMus(m.groups);m.items.forEach(i=>(exOf(i.ex).m1||[]).forEach(x=>{if(ms.has(x))c[x]=(c[x]||0)+1}));const t=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return t?micon(t,40):""};
const mdText=m=>`<span class="t"><h3>${esc(m.name)}</h3><span class="sm mute">${esc(m.items.map(i=>exOf(i.ex).name).join(", "))}</span></span>`;
const mdGroups=(l,row)=>[["One muscle group",1],["Two muscle groups",2]].map(([t,n])=>{const x=l.filter(([,m])=>(m.groups.length>1?2:1)===n);return x.length?`<h4 class="stg">${t}</h4>${x.map(row).join("")}`:""}).join("");

// ---------- Library side
const vLibM=()=>{const l=mdList(),off=Object.values(S.md||{}).filter(m=>m.off).length;
  return `<button class="lrow stdk" data-a="mdbuild"><span class="t"><h3>Combine modules</h3><span class="sm mute">Put a few together for a longer workout</span></span><span class="mute">Build</span></button>${mdGroups(l,([id,m])=>`<button class="lrow mdr" data-a="mdopen" data-id="${esc(id)}">${mdIcon(m)}${mdText(m)}<span class="mute">${m.items.length}</span></button>`)||`<div class="empty">No modules yet. Tap + to make one.</div>`}${off?`<button class="btn g sm" data-a="mdback0">Bring back ${off} removed module${off===1?"":"s"}</button>`:""}`};

// ---------- Sheets
const mdInfoForm=s=>{const m=mdAll()[s.id];if(!m)return `<div class="bar"><h2>Module</h2><button class="btn g" data-a="close">Close</button></div><div class="empty">This module was removed.</div>`;
  return `<div class="bar"><h2>${esc(m.name)}</h2><button class="btn g" data-a="close">Close</button></div><p class="sm mute" style="margin:0 0 12px">${esc(m.groups.join(" and "))} · ${mdLen(m.items,3)}</p>
  ${m.items.map(i=>{const e=exOf(i.ex);return `<button class="lrow" data-a="mdex" data-id="${esc(i.ex)}">${bell(i.load,e.equip)}<span class="t"><strong>${esc(e.name)}</strong><br><span class="sm mute">${esc(loadTxt(i.load,i.n,e.equip))} · ${esc(amtTxt(i.amount,i.unit,i.perSide,i.sets))} · ${esc((e.m1||[]).join(", "))}</span></span></button>`}).join("")}
  <div class="mdb"><button class="btn p big" data-a="mdstart" data-id="${esc(s.id)}">Start</button><button class="btn big" data-a="mdbuild" data-id="${esc(s.id)}">Combine</button><button class="btn big" data-a="mdedit" data-id="${esc(s.id)}">Edit</button></div>`};
const mdBuildForm=s=>{const j=mdJoin(s.sel),l=mdList().filter(([,m])=>!s.g||m.groups.includes(s.g));
  return `<div class="bar"><h2>Combine <em>modules</em></h2><button class="btn g" data-a="close">Close</button></div>
  <div class="chips" role="group" aria-label="Filter by muscle group"><button class="chip ${s.g?"":"on"}" data-a="mdfil" data-g="">All</button>${MDG.map(g=>`<button class="chip ${s.g===g?"on":""}" data-a="mdfil" data-g="${g}">${g}</button>`).join("")}</div>
  ${mdGroups(l,([id,m])=>{const n=s.sel.indexOf(id);return `<button class="lrow mdr ${n<0?"":"on"}" data-a="mdsel" data-id="${esc(id)}" aria-pressed="${n>=0}"><span class="ck ${n<0?"":"on"}">${n<0?"":n+1}</span>${mdText(m)}<span class="mute">${m.items.length}</span></button>`})||`<div class="empty">No modules for ${esc(s.g)} yet.</div>`}
  <div class="cfoot mdf"><div class="mds">${j.items.length?`<strong>${esc(j.name)}</strong><span class="sm mute">${mdLen(j.items,s.rounds)}${j.twice.length?`. ${esc(j.twice.join(", "))} ${j.twice.length===1?"is in two modules, so it's":"are in two modules, so they're"} in once`:""}</span>`:`<span class="mute">Tap modules in the order you want to do them.</span>`}</div>
  <div class="step"><button data-a="mdrnd" data-d="-1" aria-label="Fewer rounds">−</button><span class="mdn">${s.rounds} round${s.rounds===1?"":"s"}</span><button data-a="mdrnd" data-d="1" aria-label="More rounds">+</button></div>
  <button class="btn" data-a="mdsave" ${j.items.length?"":"disabled"}>Save as routine</button><button class="btn p" data-a="mdgo" ${j.items.length?"":"disabled"}>Start</button></div>`};
const mdAddForm=()=>`<div class="bar"><h2>Add a module</h2><button class="btn g" data-a="close">Close</button></div>${mdGroups(mdList(),([id,m])=>`<button class="lrow mdr" data-a="mdput" data-id="${esc(id)}">${mdIcon(m)}${mdText(m)}<span class="mute">Add</span></button>`)}`;
const mdEditForm=s=>{const e=s.e,ms=mdMus(e.groups),hits=x=>(x.m1||[]).some(m=>ms.has(m)),full=e.items.length>=MD_MAX;
  if(s.pick){const l=Object.entries(S.ex).filter(([id,x])=>hits(x)&&!e.items.some(i=>i.ex===id)).sort((a,b)=>a[1].name.localeCompare(b[1].name));
    return `<div class="bar"><h2>Add exercise</h2><button class="btn g" data-a="mdpick">Back</button></div><p class="sm mute" style="margin:0 0 12px">Exercises with a main muscle in ${esc(e.groups.join(" or "))}.</p>${l.map(x=>exRow(x,"mdadd")).join("")||`<div class="empty">No more exercises for ${esc(e.groups.join(" or "))}. Add some under Exercises.</div>`}`}
  return `<div class="bar"><h2>${e.id?"Edit":"New"} <em>module</em></h2><button class="btn g" data-a="close">Close</button></div>
  <label class="f">Name<input type="text" id="mdn" data-mdn="1" placeholder="${esc(e.groups.join(" & ")||"For example, Heavy legs")}" value="${esc(e.name)}"></label>
  <h4 class="stg">Muscle groups <span class="sm mute">one or two</span></h4><div class="chips">${MDG.map(g=>`<button class="chip ${e.groups.includes(g)?"on":""}" aria-pressed="${e.groups.includes(g)}" data-a="mdgrp" data-g="${g}">${g}</button>`).join("")}</div>
  <h4 class="stg">Exercises <span class="sm mute">${e.items.length} added, a module holds ${MD_MIN} or ${MD_MAX}</span></h4>
  ${e.items.map((it,k)=>{const x=exOf(it.ex);return `<div class="it"><div><strong>${k+1}. ${esc(x.name)}</strong>${e.groups.length&&!hits(x)?`<div class="sm" style="color:var(--act2)">Doesn't mainly work ${esc(e.groups.join(" or "))}</div>`:""}</div>
  <div class="ord"><button data-a="mdup" data-k="${k}" aria-label="Move up" ${k?"":"disabled"}>↑</button><button data-a="mdrm" data-k="${k}" aria-label="Remove">✕</button></div>
  <div class="vals">${[["load","Weight kg","decimal"],["n","Bells","numeric"],["amount",it.unit==="m"?"Metres":it.unit==="s"?"Seconds":"Reps","decimal"],["sets","Sets per round","numeric"]].map(([f,l,im])=>`<label>${l}<input type="number" inputmode="${im}" id="md-${f}${k}" data-mdk="${k}" data-mdf="${f}" value="${esc(it[f])}"></label>`).join("")}</div>
  <label class="sm mute" style="grid-column:1/-1;display:flex;gap:8px;align-items:center"><input type="checkbox" id="md-side${k}" data-mdk="${k}" data-mdf="perSide" ${it.perSide?"checked":""}> Each side</label></div>`}).join("")}
  <button class="btn" style="width:100%;margin-top:8px" data-a="mdpick" ${e.groups.length&&!full?"":"disabled"}>${full?"Four is the most a module holds":e.groups.length?"+ Add exercise":"Pick a muscle group first"}</button>
  <div class="cfb">${e.id?`<button class="btn d" data-a="mddel">Delete</button><span style="flex:1"></span>`:""}<button class="btn p" data-a="mdkeep">Save module</button></div>`};

// ---------- Start a session card, and module headings in a session made from more than one
const mdCard=()=>mdList().length?`<div class="card bes" style="margin-bottom:12px"><div><h3>Modules</h3><div class="sm mute">Do one, or combine a few.</div></div><div class="besb"><button class="btn" data-a="mdbuild">Pick modules</button></div></div>`:"";
const mdHead=(a,k)=>{const m=a.items[k].mod;if(!m||new Set(a.items.map(i=>i.mod).filter(Boolean)).size<2)return"";const p=a.items.slice(0,k).reverse().find(i=>i.mod);return p?.mod===m?"":`<div class="mdh">${esc(m)}</div>`};

const mdStart=(ids,rounds)=>{const j=mdJoin(ids);if(!j.items.length)return;if(S.act){toast("Finish or discard the current session first");return}S.sheet=null;startR(null,{name:j.name,rounds,items:j.items});location.hash="train";route();scrollTo(0,0)};
const mdSwap=(k,on)=>{S.sheet[k]=on;S.sheet&&redraw();const q=document.querySelector(".sheet");if(q)q.scrollTop=0};
Object.assign(acts,{
  mdopen:d=>{S.sheet={k:"mdi",id:d.id};draw()},
  mdex:d=>{S.sheet={k:"info",id:d.id,back:S.sheet};draw()},
  mdstart:d=>mdStart([d.id],3),
  mdbuild:d=>{S.sheet={k:"mdb",sel:d.id?[d.id]:[],rounds:3,g:""};draw()},
  mdfil:d=>{S.sheet.g=d.g;redraw()},
  mdsel:d=>{const a=S.sheet.sel,i=a.indexOf(d.id);i<0?a.push(d.id):a.splice(i,1);redraw()},
  mdrnd:d=>{S.sheet.rounds=Math.max(1,Math.min(10,S.sheet.rounds+ +d.d));redraw()},
  mdgo:()=>mdStart(S.sheet.sel,S.sheet.rounds),
  mdsave:async()=>{const s=S.sheet,j=mdJoin(s.sel);await put("routines/"+slug(j.name)+"-"+Math.random().toString(36).slice(2,5),{name:j.name,rounds:s.rounds,order:Object.keys(S.rt).length,note:"Made from modules",items:j.items});toast("Saved as routine “"+j.name+"”")},
  mdadda:()=>{S.sheet={k:"mda"};draw()},
  mdput:d=>{const have=new Set(S.er.items.map(i=>i.ex)),l=mdJoin([d.id]).items.filter(i=>!have.has(i.ex));S.er.items.push(...l);S.sheet=null;toast(l.length?`Added ${l.length} exercise${l.length===1?"":"s"}`:"Those exercises are already in this routine");draw()},
  mdnew:()=>{S.sheet={k:"mde",e:{id:"",name:"",groups:[],items:[]}};draw()},
  mdedit:d=>{const m=mdAll()[d.id];if(!m)return;S.sheet={k:"mde",e:JSON.parse(JSON.stringify({id:d.id,name:m.name,groups:m.groups,items:m.items}))};draw()},
  mdgrp:d=>{const g=S.sheet.e.groups,i=g.indexOf(d.g);if(i>=0)g.splice(i,1);else if(g.length>1){toast("A module covers two muscle groups at most");return}else g.push(d.g);redraw()},
  mdpick:()=>mdSwap("pick",!S.sheet.pick),
  mdadd:d=>{const e=S.sheet.e;if(e.items.length<MD_MAX)e.items.push(exItem(d.id));mdSwap("pick",false)},
  mdup:d=>{const a=S.sheet.e.items,k=+d.k;if(k>0)[a[k-1],a[k]]=[a[k],a[k-1]];redraw()},
  mdrm:d=>{S.sheet.e.items.splice(+d.k,1);redraw()},
  mdkeep:async()=>{const e=S.sheet.e,name=e.name.trim()||e.groups.join(" & ");
    if(!e.groups.length){toast("Pick one or two muscle groups");return}
    if(e.items.length<MD_MIN||e.items.length>MD_MAX){toast("A module needs 3 or 4 exercises");return}
    const items=e.items.map(i=>({...i,load:num(i.load),n:Math.max(1,num(i.n,1)),amount:num(i.amount,12),sets:Math.max(1,num(i.sets,1))}));
    S.sheet=null;await put("modules/"+(e.id||slug(name)+"-"+Math.random().toString(36).slice(2,5)),{name,groups:e.groups,items});toast("Module saved");draw()},
  mddel:()=>{const {id,name}=S.sheet.e,back=S.sheet;ask("Delete module?",`“${name}” will be removed. Its exercises stay in your library, and so do routines made from it.`,"Delete",async()=>{
    const old=S.md?.[id]&&JSON.parse(JSON.stringify(S.md[id])),st=MD0.some(m=>m[0]===id);
    await(st?put("modules/"+id,{off:true}):del("modules/"+id));undoBar("Module deleted",()=>old?put("modules/"+id,old):del("modules/"+id))},true);S.sheet.back=back;draw()},
  mdback0:async()=>{for(const[id,m]of Object.entries(S.md||{}))if(m.off)await del("modules/"+id)},
});
document.addEventListener("input",ev=>{const t=ev.target,d=t.dataset,e=S.sheet?.k==="mde"&&S.sheet.e;if(!e||!d)return;if(d.mdn)e.name=t.value;else if(d.mdf)e.items[+d.mdk][d.mdf]=t.type==="checkbox"?t.checked:t.value});

{const st=document.createElement("style");st.textContent=`
.mdr .t{min-width:0}.mdr .t .sm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.mdr h3{margin:0}.mdr.on{box-shadow:inset 0 0 0 1.5px var(--act2)}
.mdb{display:flex;gap:8px;margin-top:14px}.mdb .btn{flex:1;padding-left:10px;padding-right:10px}
.mdf .mds{flex:1 0 100%;display:grid;gap:2px}.mdn{flex:1;text-align:center;white-space:nowrap;font-size:15px}.mdf .step{flex:1 0 100%}.mdf>.btn{flex:1}
.mdh{margin:16px 2px 8px;font-weight:600}
.ord button:disabled{opacity:.35}
`;document.head.appendChild(st)}
