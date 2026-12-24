// Service Worker Phoenix Darts (#071): Sofortstart + offline.
// VERSION bei jedem Release mit der App-Version hochzählen (Richtlinie §10).
const VERSION='20.3.5', CACHE='darts-'+VERSION, APP='/';
const FILES=['/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/apple-touch-icon-180.png','/icons/favicon-32.png'];

const version=html=>(html.match(/<title>Phoenix Darts (V[\d.]+)<\/title>/)||[])[1];
// Holt die App vom Server und speichert sie. Nur die echte App zählt: Render liefert beim Aufwachen
// eine eigene Ladeseite, WLAN-Anmeldeseiten antworten ebenfalls mit HTML. Beides darf nie in den Cache.
async function holeApp(){
  const res=await fetch(APP,{cache:'no-store',redirect:'follow'});
  const html=await res.text(), v=version(html);
  if(!res.ok||!v||!html.trimEnd().endsWith('</html>')) throw new Error('keine App-Antwort');
  await (await caches.open(CACHE)).put(APP,new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}}));
  return v;
}
async function melde(v){
  for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true})) c.postMessage({dartsVersion:v});
}

self.addEventListener('install',e=>e.waitUntil((async()=>{
  await holeApp();
  const c=await caches.open(CACHE);
  await Promise.all(FILES.map(f=>fetch(f,{cache:'no-store'}).then(r=>{ if(r.ok&&!/html/.test(r.headers.get('content-type')||'')) return c.put(f,r); }).catch(()=>{})));
  await self.skipWaiting();   // betrifft nur den Cache, die offene Seite lädt nie von selbst neu
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('darts-')&&k!==CACHE) await caches.delete(k);
  await self.clients.claim();
  const r=await (await caches.open(CACHE)).match(APP);
  if(r) await melde(version(await r.text()));
})()));

self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(e.request.mode==='navigate'){
    if(u.pathname!=='/'&&u.pathname!=='/index.html') return;      // andere Seiten (kamera-test.html, alte Versionen) unberührt
    const neu=holeApp();
    e.waitUntil(neu.then(melde).catch(()=>{}));
    e.respondWith((async()=>{
      const r=await (await caches.open(CACHE)).match(APP);
      return r||fetch(e.request);
    })());
  } else if(FILES.includes(u.pathname)){
    e.respondWith((async()=>(await (await caches.open(CACHE)).match(u.pathname))||fetch(e.request))());
  }
});
