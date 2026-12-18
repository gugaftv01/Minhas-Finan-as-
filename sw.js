const C='minhas-financas-v48';
/* Só guarda arquivos públicos: os da própria página, o Firebase da gstatic e as fontes.
   Pedidos ao Firestore e ao login do Google nunca passam pelo cache (são dados da pessoa). */
const PROPRIOS=['./','index.html','style.css?v=48','app.js?v=48','icones.js?v=1','emojis.js?v=1','nuvem.js?v=48','firebase-config.js','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png','icon-mask-512.png'];
const FIXO=u=>(u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))||u.origin==='https://fonts.googleapis.com'||u.origin==='https://fonts.gstatic.com';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PROPRIOS).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
const guarda=(req,r)=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp)).catch(()=>{})}return r};
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
  /* Firebase e fontes têm versão no endereço e não mudam: usa a cópia guardada, sem esperar a internet. */
  if(FIXO(u)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(x=>guarda(e.request,x))));return}
  if(u.origin!==location.origin)return;
  /* Arquivos do site: busca a versão nova (conferindo só se mudou); se a internet demorar mais de 3 s, abre a guardada. */
  e.respondWith(new Promise(res=>{let feito=false;const fim=r=>{if(!feito&&r){feito=true;res(r)}};
    const velha=()=>caches.match(e.request).then(r=>r||caches.match('index.html'));
    fetch(e.request,{cache:'no-cache'}).then(r=>fim(guarda(e.request,r))).catch(()=>velha().then(r=>fim(r||Response.error())));
    setTimeout(()=>caches.match(e.request).then(fim),3000)}))});
