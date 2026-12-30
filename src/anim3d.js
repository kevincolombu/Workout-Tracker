// ---------- 3D anatomy demo ----------
// "Watch in 3D" on exercises that have one. The viewer (/swing3d.html) is public code; the body model itself sits in the
// private kb-models bucket that only the owner's signed-in account can read (window.KB_MODEL in shim.js). Signed out, the
// button isn't shown and nothing is downloaded.
window.KB3D={ids:{"sa-swing":"/swing3d.html"},has(id){return !!this.ids[id]&&!!window.KB_DATA?.signedIn&&!!window.KB_MODEL}};
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest('[data-a="v3d"]');if(!b)return;ev.preventDefault();ev.stopPropagation();
  const u=window.KB3D.ids[b.dataset.id];if(!u)return;
  const w=document.createElement("div");w.id="kb3d";w.style.cssText="position:fixed;inset:0;z-index:2147483000;box-sizing:border-box;overflow:hidden;background:#f3f0ea;padding-top:calc(env(safe-area-inset-top) + 8px);padding-bottom:env(safe-area-inset-bottom)";
  w.innerHTML=`<iframe src="${u}" title="3D exercise demo" style="border:0;width:100%;height:100%;display:block"></iframe>`;document.body.appendChild(w);document.body.style.overflow="hidden";},true);
window.addEventListener("message",ev=>{if(ev.origin===location.origin&&ev.data==="kb3d-close"){document.getElementById("kb3d")?.remove();document.body.style.overflow="";}});
