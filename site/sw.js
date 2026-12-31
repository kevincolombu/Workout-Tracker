// App shell: always opened from the copy saved on the phone, so a weak or stalled signal can't hold the app up.
// Every release changes V; the new shell is downloaded in one go, then shim.js switches to it when the app is idle.
const V="kb-v59",SHELL=["/","/index.html","/shim.js","/config.js","/vendor/supabase.js","/manifest.webmanifest","/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const saved=k=>caches.open(V).then(c=>c.match(k));
const fresh=req=>fetch(req).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(V).then(x=>x.put(req,c))}return r});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  const same=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!same&&!font)return;
  if(same&&e.request.mode==="navigate"&&e.request.destination!=="iframe"&&u.pathname!=="/swing3d.html"){e.respondWith(saved("/").then(r=>r||fetch(e.request)));return}
  if(font||SHELL.includes(u.pathname)){e.respondWith(saved(font?e.request:u.pathname).then(r=>r||fresh(e.request)));return}
  e.respondWith(fresh(e.request).catch(()=>saved(e.request).then(r=>r||Response.error())))});
// Supplement reminders (supabase/functions/kb-remind)
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.title||"Supplements due",{body:d.body||"Open the app to tick them off.",tag:d.tag||"kb",icon:"/icon-192.png",badge:"/icon-192.png"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async l=>{const c=l[0];if(!c)return self.clients.openWindow("/#nutrition");c.postMessage({go:"nutrition"});return c.focus()}))});
