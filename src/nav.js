// ===== Tab bar stays put =====
// The bar is pinned to the bottom of the screen at every width, so it no longer scrolls away with the header when the
// phone is on its side. It has a solid fill: a blurred fixed bar over a scrolling page is a suspected cause of iPhones
// painting it part-way up the screen. iOS 26 can also leave the visible area shifted after the keyboard closes
// (WebKit bug 297779), so once things settle the bar is measured against what is really visible and moved back if it's off.
{const nav=document.getElementById("nav"),vv=window.visualViewport;let t=0,off=0;
  const put=y=>{if(y===off)return;off=y;nav.style.translate=y?`0 ${y}px`:""};
  const settle=()=>{if(!vv)return;
    const kb=typing()&&document.documentElement.clientHeight-vv.height*vv.scale>120;
    document.body.classList.toggle("kbup",kb); // keyboard open: a bar floating above it only covers what's being typed
    const r=nav.getBoundingClientRect();
    if(kb||!r.height||Math.abs(vv.scale-1)>.02)return put(0); // hidden, or zoomed in by hand
    const gap=vv.offsetTop+vv.height-(r.bottom-off+parseFloat(getComputedStyle(nav).bottom));
    put(Math.abs(gap)>3&&Math.abs(gap)<=120?Math.round(gap):0)};
  const soon=()=>{clearTimeout(t);t=setTimeout(settle,150)};
  if(vv){vv.addEventListener("resize",soon);vv.addEventListener("scroll",soon)}
  for(const e of ["scroll","resize","orientationchange","pageshow","hashchange"])addEventListener(e,soon,{passive:true});
  document.addEventListener("visibilitychange",soon);
  document.addEventListener("focusin",soon);
  // Keyboard gone: a scroll to the same spot makes iOS line the page up with the screen again.
  document.addEventListener("focusout",()=>setTimeout(()=>{if(!typing())scrollTo(scrollX,scrollY);soon()},350))}

{const st=document.createElement("style");st.textContent=`
#nav{position:fixed;left:0;right:0;width:fit-content;margin:0 auto;transform:none;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:10}
body.dk #nav{background:#2b2727;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 30px rgba(0,0,0,.5)}
body.kbup #nav{visibility:hidden}
`;document.head.appendChild(st)}
