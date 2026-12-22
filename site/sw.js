// App-shell cache so the tracker opens without signal. Data lives in the page's local cache.
const V="kb-v29",SHELL=["/","/index.html","/shim.js","/config.js","/vendor/supabase.js","/manifest.webmanifest","/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  const same=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!same&&!font)return;
  if(same&&e.request.mode==="navigate"){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put("/",c));return r}).catch(()=>caches.match("/")));return}
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
// Supplement reminders (supabase/functions/kb-remind)
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.title||"Supplements due",{body:d.body||"Open the app to tick them off.",tag:d.tag||"kb",icon:"/icon-192.png",badge:"/icon-192.png"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async l=>{const c=l[0];if(!c)return self.clients.openWindow("/#nutrition");c.postMessage({go:"nutrition"});return c.focus()}))});
