/* Opens the app without internet: always tries the network first, so a new version is never hidden by the saved copy. */
const C='makhzan-shell-3',SHELL=['./index.html','./fb.js','./config.js','./qr.js','./scan.js','./paper.js','./words.js','./zxing_reader.wasm','./manifest.json','./icon.png','./items.csv'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('makhzan-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function netFirst(req,key,ms){const c=await caches.open(C),old=await c.match(key);
  const net=fetch(req.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
  if(!old)return net;
  net.catch(()=>{});
  return Promise.race([net.then(r=>r.ok?r:old,()=>old),new Promise(ok=>setTimeout(()=>ok(old),ms))])}
async function cacheFirst(req){const c=await caches.open(C),old=await c.match(req);if(old)return old;const r=await fetch(req);if(r.ok||r.type==='opaque')await c.put(req,r.clone());return r}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.origin===location.origin){const base=new URL('./',location).pathname,f=u.pathname.slice(base.length);if(!u.pathname.startsWith(base)||f==='ver.txt'||f==='sw.js')return;
    if(r.mode==='navigate'){if(f===''||f==='index.html')e.respondWith(netFirst(r,'./index.html',5000));return}
    e.respondWith(netFirst(r,'./'+f,5000));return}
  if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com')e.respondWith(cacheFirst(r))});
