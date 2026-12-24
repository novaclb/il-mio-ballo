// Il mio ballo · service worker
// L'app si apre subito dalla copia salvata sul telefono (anche senza rete);
// intanto controlla in sottofondo se c'è una versione nuova e, se c'è, avvisa la pagina.
const C='imb-v4';
const SHELL=['./','index.html','firebase-config.js','dmsans.woff','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const avvisa=async()=>{for(const ms of [2500,6000]){await new Promise(r=>setTimeout(r,ms));const L=await self.clients.matchAll({type:'window'});L.forEach(c=>c.postMessage({t:'upd'}))}};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  // dati di Firebase: mai dalla cache (ci pensa Firestore)
  if(/googleapis\.com|firebaseio|identitytoolkit|securetoken/.test(u.host))return;
  // librerie di Firebase (versione fissa): prima la cache
  if(u.host==='www.gstatic.com'){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));return}
  if(u.origin!==location.origin)return;
  const key=r.mode==='navigate'?'index.html':r;
  let fine;const bg=new Promise(ok=>fine=ok);e.waitUntil(bg);
  e.respondWith(caches.open(C).then(async c=>{const old=await c.match(key,{ignoreSearch:true}),oc=old&&r.mode==='navigate'?old.clone():null;
    const net=fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r).then(async res=>{if(res&&res.ok){
        let cambiata=false;
        if(oc){try{const [a,b]=await Promise.all([oc.text(),res.clone().text()]);cambiata=a!==b}catch(x){}}
        await c.put(key,res.clone());if(cambiata)await avvisa()}return res}).catch(()=>null);
    net.finally(fine);
    if(old)return old;
    return (await net)||(await c.match('index.html'))||new Response('Sei offline',{status:503})}).catch(()=>{fine();return fetch(r)}))});
