/* Keeps the whole game on the phone. Each release has its own complete copy, swapped in only once it has fully downloaded,
   so an old page never meets a new script. Raise V together with the ?v= numbers in index.html. */
const V='15',NAME='sixes-'+V;
const FILES=['./','game.js?v='+V,'net.js?v='+V,'lib/peerjs.min.js','lib/qrcode.js','manifest.webmanifest','icons/apple-touch-icon.png?v=4','icons/icon-192.png?v=4','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('sixes-')&&n!=NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET'||u.origin!=location.origin||!u.href.startsWith(self.registration.scope))return;
 /* the page itself: newest when online, the saved copy when offline or when the connection stalls */
 if(q.mode=='navigate')return e.respondWith((async()=>{const saved=await caches.match('./',{cacheName:NAME}),net=fetch(q.url,{cache:'no-cache'}).then(r=>r.ok?r:Promise.reject(r));if(!saved)return net.catch(r=>r instanceof Response?r:Response.error());
  return Promise.race([net.catch(()=>saved.clone()),new Promise(r=>setTimeout(()=>r(saved),2500))])})());
 e.respondWith(caches.match(q).then(r=>r||fetch(q)))});
