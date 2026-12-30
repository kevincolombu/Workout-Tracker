// ===== Account: gym gear, sign-in, your data and the gym pass, opened from the round icon at the top left =====
// Injected by build.py. ACCT holds the cards in order, so another feature can add its own with ACCT.push(()=>html).
// Gear lives in kb_docs as gear/top, gear/bottom and gear/shoes: {name,brand,material,g,per,url,img}.
// g is grams. Shops give a shoe's weight for one shoe, so per is "each" or "pair"; the total counts both shoes.
const GEAR=[["top","Top","M8 4L3.5 7l2 4L8 10v10h8V10l2.5 1 2-4L16 4c-.7 1.5-2.2 2.4-4 2.4S8.700 5.500 8 4z"],["bottom","Bottom","M6 4h12l1.500 15h-6L12 10l-1.500 9h-6zM6 7.500h12"],["shoes","Shoes","M3.500 8.500v8.500h17v-2c0-1.900-1.600-2.600-3.600-3.200-2.200-.7-3.600-2-4.900-4.300l-2.500 1.500c-2 .8-4 .6-6-.5zM3.500 14.500h17"]];
const grOf=k=>(S.gr||{})[k],grWear=(k,x)=>x?.g?x.g*(k==="shoes"&&x.per!=="pair"?2:1):0;
const grG=g=>g>=1000?(g/1000).toFixed(2)+" kg":g+" g";
const grLink=u=>{let s=String(u||"").trim();if(!s)return"";if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s="https://"+s;try{const x=new URL(s);return /^https?:$/.test(x.protocol)&&x.hostname.includes(".")?x.href:null}catch(e){return null}};
const grPic=(k,x)=>`<span class="grp"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GEAR.find(g=>g[0]===k)[2]}"/></svg>${x?.img?`<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}</span>`;
const grRow=([k,l])=>{const x=grOf(k),u=x&&grLink(x.url);
  if(!x)return `<div class="grr"><button class="grb" data-a="gredit" data-s="${k}">${grPic(k)}<span class="t"><strong>${l}</strong><small>Not added yet</small></span><span class="gra">Add</span></button></div>`;
  return `<div class="grr"><button class="grb" data-a="gredit" data-s="${k}" aria-label="Edit ${l.toLowerCase()}: ${esc(x.name)}">${grPic(k,x)}<span class="t"><small>${esc([l,x.brand].filter(Boolean).join(" · "))}</small><strong>${esc(x.name)}</strong>${x.material?`<small>${esc(x.material)}</small>`:""}</span>${x.g?`<span class="grw">${grG(x.g)}${k==="shoes"?`<small>${x.per==="pair"?"the pair":"each"}</small>`:""}</span>`:""}</button>${u?`<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">View product ↗</a>`:""}</div>`};
const gearCard=()=>{const w=GEAR.map(([k])=>grWear(k,grOf(k))),n=w.filter(Boolean).length,sum=w.reduce((a,b)=>a+b,0);
  return `<div class="card grc"><h3>Gym gear</h3>${GEAR.map(grRow).join("")}${n===3?`<div class="grt"><span>Everything on, both shoes</span><b class="dot">${grG(sum)}</b></div>`:""}</div>`};
const passCard=()=>`<div class="card grline"><div><h3>Gym pass</h3><p class="sm mute">The photo stays on this phone only.</p></div><button class="btn" data-a="pass">Open</button></div>`;
const ACCT=[gearCard,dataCard,passCard];
const vAcct=()=>ACCT.map(f=>f()).join("");

const grForm=s=>{const e=s.e,l=GEAR.find(g=>g[0]===s.slot)[1].toLowerCase(),busy=s.st==="busy";
  return `<div class="bar"><h2>${s.had?"Edit":"Add"} gym ${l}</h2><button class="btn g" data-a="close">Close</button></div><div style="display:grid;gap:14px">
<div><label class="f">Product link<input type="url" id="grurl" data-e="url" value="${esc(e.url)}" placeholder="Paste the shop's page" autocapitalize="off" autocorrect="off" maxlength="1500"></label><button class="btn" style="margin-top:8px;width:100%" data-a="grfill" ${busy?"disabled":""}>${busy?"Reading the page…":"Fill in from the link"}</button><p class="sm ${s.st==="bad"?"grbad":"mute"}" role="status" style="margin:8px 0 0">${esc(s.msg||"Or type the details in yourself.")}</p></div>
<label class="f">Name<input type="text" id="grname" data-e="name" maxlength="120" value="${esc(e.name)}"></label>
<label class="f">Brand<input type="text" id="grbrand" data-e="brand" maxlength="60" value="${esc(e.brand)}"></label>
<label class="f">Material<input type="text" id="grmat" data-e="material" maxlength="200" value="${esc(e.material)}" placeholder="${s.slot==="shoes"?"e.g. Mesh upper, rubber sole":"e.g. 88% polyester, 12% elastane"}"></label>
<div class="${s.slot==="shoes"?"grid2":""}"><label class="f">Weight in grams<input type="text" inputmode="decimal" id="grg" data-e="g" value="${esc(e.g)}"></label>${s.slot==="shoes"?`<label class="f">That's for<select id="grper" data-e="per"><option value="each" ${e.per==="pair"?"":"selected"}>One shoe</option><option value="pair" ${e.per==="pair"?"selected":""}>The pair</option></select></label>`:""}</div></div>
<div class="cfoot"><button class="btn p" style="flex:1" data-a="grsave">Save</button>${s.had?`<button class="btn d" data-a="grdel">Remove</button>`:""}</div>`};
const grDraw=()=>{const a=sh.querySelector(".sheet"),y=a?a.scrollTop:0;draw();const b=sh.querySelector(".sheet");if(b)b.scrollTop=y};
const GRE={signin:"Sign in first, then the link can be read. You can still type the details in.",offline:"No connection, so the link can't be read. Type the details in, or try again later.",badlink:"That doesn't look like a product link. Copy the full address from the shop's page.",gone:"That page no longer exists. Check the link, or type the details in.",notproduct:"That link opens a page that isn't a product. Check it, or type the details in.",blocked:"This shop doesn't let apps read its pages. The link is kept, so type in what you can see there."};
const grFill=async s=>{const e=s.e,u=grLink(e.url);if(s.st==="busy")return;
  if(!u){s.st="bad";s.msg=e.url.trim()?GRE.badlink:"Paste a product link first.";grDraw();return}
  document.activeElement?.blur?.();s.st="busy";s.msg="";grDraw();const r=await window.KB_PRODUCT(u);
  if(S.sheet!==s&&S.sheet?.back!==s)return; // closed while the page was being read
  if(e.url.trim()&&grLink(e.url)!==u){s.st="";s.msg="The link changed. Tap to read the new one.";if(S.sheet===s)grDraw();return}
  if(r.error){s.st="bad";s.msg=GRE[r.error]||"Couldn't read that page just now. Try again, or type the details in."}
  else{const v={name:r.name,brand:r.brand,material:r.material,g:r.weight?String(r.weight):""},was=s.auto||{};
    // Only fills what is empty or came from a link, so nothing typed by hand is replaced
    const own=[];for(const k in v){if(!e[k]||e[k]===was[k])e[k]=v[k]||"";else if(v[k]&&v[k]!==e[k])own.push(k)}
    if(e.g&&e.g===v.g&&r.per)e.per=r.per;
    s.auto=v;e.url=r.url||u;e.img=r.img||"";
    const miss=[!e.material&&"material",!e.g&&"weight"].filter(Boolean);s.st="";
    s.msg=(miss.length?`Filled in. The page doesn't give the ${miss.join(" or ")}, so add ${miss.length>1?"them":"it"} if you know ${miss.length>1?"them":"it"}.`:"Filled in. Check it before you save.")+(own.length?" What you typed was kept.":"")}
  if(S.sheet===s)grDraw()};
Object.assign(acts,{
  account:()=>{if(S.v==="account"){history.length>1&&S.acctIn?history.back():location.hash="train"}else{S.acctIn=true;location.hash="account"}},
  gredit:d=>{const x=grOf(d.s)||{};S.sheet={k:"gear",slot:d.s,had:!!grOf(d.s),e:{url:x.url||"",name:x.name||"",brand:x.brand||"",material:x.material||"",g:x.g?String(x.g):"",per:x.per||"each",img:x.img||""}};
    if(x.name)S.sheet.auto=x.auto||{};draw()},
  grfill:()=>grFill(S.sheet),
  grsave:async()=>{const s=S.sheet,e=s.e,u=grLink(e.url),g=e.g.trim()?Math.round(parseFloat(e.g.replace(",","."))):0;
    if(u===null){toast("Check the product link");return}
    if(!e.name.trim()){toast("Give it a name");return}
    if(e.g.trim()&&!(g>0&&g<=5000)){toast("Check the weight. It should be in grams.");return}
    S.sheet=null;await put("gear/"+s.slot,{name:e.name.trim(),brand:e.brand.trim(),material:e.material.trim(),g:g||null,...(s.slot==="shoes"?{per:e.per}:{}),url:u,img:u?e.img:"",...(s.auto?{auto:s.auto}:{})});draw()},
  grdel:async()=>{const k=S.sheet.slot,old=JSON.parse(JSON.stringify(grOf(k)));S.sheet=null;await del("gear/"+k);draw();undoBar(GEAR.find(g=>g[0]===k)[1]+" removed",()=>put("gear/"+k,old))},
});
// A pasted link is read straight away
document.addEventListener("paste",ev=>{if(ev.target.id!=="grurl")return;const s=S.sheet;setTimeout(()=>{if(S.sheet===s&&s?.k==="gear"&&grLink(s.e.url))grFill(s)},0)});
document.addEventListener("error",ev=>{if(ev.target.matches?.(".grp img"))ev.target.remove()},true);
{const st=document.createElement("style");st.textContent=`
button.mark{border:0;padding:0;cursor:pointer;position:relative}button.mark::after{content:"";position:absolute;inset:-4px}button.mark:active{transform:scale(.94)}
.grc{display:grid;gap:4px}.grc h3{margin:0 0 6px}
.grr{display:grid;gap:4px;padding:10px 0;border-top:1px solid var(--line)}.grr .btn{justify-self:start;margin-left:68px;text-decoration:none;display:inline-flex;align-items:center;min-height:44px}
.grb{display:flex;gap:12px;align-items:center;width:100%;min-height:56px;padding:0;border:0;background:none;text-align:left;color:var(--ink)}
.grb .t{flex:1;min-width:0;display:grid;gap:2px}.grb strong{font-weight:500;overflow-wrap:anywhere}.grb small{color:var(--mute);font-size:13px;overflow-wrap:anywhere}
.grp{position:relative;flex:none;width:56px;height:56px;border-radius:14px;background:rgba(255,255,255,.07);display:grid;place-items:center;overflow:hidden}.grp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}
.gra{flex:none;padding:8px 16px;border-radius:99px;background:rgba(255,255,255,.1);font-weight:500}.grw{flex:none;text-align:right;font-weight:500}.grw small{display:block}
.grt{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:12px;border-top:1px solid var(--line)}.grt span{color:var(--mute);font-size:14px}.grt b{font-size:20px}
.grline{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:14px}.grline h3,.grline p{margin:0}.grbad{color:#ff8d8d}
`;document.head.appendChild(st)}
