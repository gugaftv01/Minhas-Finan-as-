const C='minhas-financas-v3';
/* Só guarda arquivos públicos: os da própria página, o Firebase da gstatic e as fontes.
   Pedidos ao Firestore e ao login do Google nunca passam pelo cache (são dados da pessoa). */
const PUB=u=>u.origin===location.origin||(u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))||u.origin==='https://fonts.googleapis.com'||u.origin==='https://fonts.gstatic.com';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.svg']).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!PUB(new URL(e.request.url)))return;e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
