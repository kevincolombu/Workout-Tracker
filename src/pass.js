// ===== Gym pass: an icon beside the greeting opens the pass photo full screen =====
// Injected by build.py after split.js. The pass is a working entry barcode, so the photo is kept only in this
// phone's own IndexedDB ("kb-pass"). It must never go through assets/db: kb_docs and kb-media are open to anyone
// with the site's key, and the repo and site files are readable too.
const passDb=(mode,fn)=>new Promise((res,rej)=>{const r=indexedDB.open("kb-pass",1);r.onupgradeneeded=()=>r.result.createObjectStore("p");r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const d=r.result,t=d.transaction("p",mode),q=fn(t.objectStore("p"));t.oncomplete=()=>{d.close();res(q.result)};t.onabort=t.onerror=()=>{d.close();rej(t.error)}}});
// Redrawn as a JPEG: drops the photo's location data, and keeps more detail than shrink() so the bars stay sharp.
const passImg=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("not an image"))};
  im.onload=()=>{const k=Math.min(1,2000/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    c.toBlob(b=>b?b.arrayBuffer().then(res,rej):rej(new Error("no image")),"image/jpeg",.92)};im.src=u});
let passEl=null,passUrl="",passLock=null,passFrom=null;
const passWake=async()=>{try{const l=await navigator.wakeLock?.request("screen");if(passEl)passLock=l;else l?.release()}catch(e){}};
const passShow=buf=>{
  if(!passEl){passFrom=document.activeElement;passEl=document.createElement("div");passEl.id="pass";passEl.setAttribute("role","dialog");passEl.setAttribute("aria-modal","true");passEl.setAttribute("aria-label","Gym pass");document.body.appendChild(passEl);passWake()}
  if(passUrl)URL.revokeObjectURL(passUrl);passUrl=buf?URL.createObjectURL(new Blob([buf],{type:"image/jpeg"})):"";
  passEl.innerHTML=(buf?`<button class="pimg" data-a="passx" aria-label="Close gym pass"><img src="${passUrl}" alt="Gym pass"></button>`
    :`<div class="pnew"><h2>Add your gym pass</h2><p>Choose the photo once. It stays on this phone and isn't uploaded.</p><button class="btn p big" data-a="passpick">Choose photo</button></div>`)
    +`<div class="pbar">${buf?`<button data-a="passpick">Change photo</button>`:""}<button data-a="passx">Close</button></div>`;
  passEl.querySelector(".pbar button:last-child").focus({preventScroll:true})};
const passClose=()=>{if(!passEl)return;passEl.remove();passEl=null;if(passUrl)URL.revokeObjectURL(passUrl);passUrl="";passLock?.release().catch(()=>{});passLock=null;passFrom?.focus?.({preventScroll:true});passFrom=null};
const passFile=async f=>{if(!f)return;let buf;
  try{buf=await passImg(f)}catch(e){toast("Couldn't open that photo. Try another one.");return}
  try{await passDb("readwrite",st=>st.put(buf,"pass"))}catch(e){toast("Couldn't save the pass on this phone.");return}
  navigator.storage?.persist?.().catch(()=>{});passShow(buf)};
Object.assign(acts,{
  pass:async()=>{let b=null;try{b=await passDb("readonly",st=>st.get("pass"))}catch(e){}passShow(b);if(b)gymSeen()},
  passx:passClose,
  passpick:()=>{let f=document.getElementById("pfile");if(!f){f=document.createElement("input");f.type="file";f.accept="image/*";f.id="pfile";f.hidden=true;document.body.appendChild(f);f.addEventListener("change",()=>{const x=f.files[0];f.value="";passFile(x)})}f.click()},
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&passEl)passClose()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&passEl)passWake()});
(()=>{const c=document.createElement("style");c.textContent=`
.passb{flex:none;width:44px;height:44px;margin-left:auto;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);color:var(--ink)}
@media (max-width:600px){.hello{width:100%}}
.passb[hidden]{display:none}
#toast{z-index:1001!important}
.passb:active{transform:scale(.94)}
#pass{position:fixed;inset:0;z-index:1000;background:#fff;color:#1c1c1c;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
#pass .pimg{flex:1;min-height:0;border:0;background:none;padding:16px;display:block;width:100%}
#pass .pimg img{width:100%;height:100%;object-fit:contain;display:block}
#pass .pnew{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:24px;max-width:420px;width:100%;margin:0 auto;box-sizing:border-box}
#pass .pnew h2,#pass .pnew p{margin:0;color:inherit}#pass .pnew .btn{margin-top:8px}
#pass .pbar{display:flex;justify-content:center;gap:12px;padding:12px 16px 20px}
#pass .pbar button{min-height:44px;padding:0 20px;border:0;border-radius:22px;background:#ececec;color:#1c1c1c;font:inherit;font-weight:500}
`;document.head.appendChild(c)})();
