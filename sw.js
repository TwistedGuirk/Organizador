/* SERVICE WORKER: faz o app abrir sem internet.
   Estratégia "rede primeiro": tenta baixar a versão nova; se estiver offline, usa a cópia guardada.
   Para forçar todo mundo a baixar de novo, aumente o número da versão abaixo. */
const CACHE='organizador-v4';
const ARQUIVOS=['./','index.html','style.css','app.js','storage.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];

self.addEventListener('install',e=>{
  // guarda um por um: se algum arquivo faltar (ex.: ícone), os outros continuam valendo
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ARQUIVOS.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith(
    fetch(req,{cache:'no-cache'}).then(res=>{
      if(res.ok){const copia=res.clone();caches.open(CACHE).then(c=>c.put(req,copia))}
      return res;
    }).catch(()=>caches.match(req).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):undefined)))
  );
});
