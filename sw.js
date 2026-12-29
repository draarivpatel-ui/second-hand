const CACHE='second-hand-v1'
const files=['./index.html','./style.css','./manifest.webmanifest',
  './src/app.js','./src/art.js','./src/audio.js','./src/demo.js','./src/draw.js','./src/engine.js','./src/save.js']
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if (e.request.method!=='GET' || !u.href.startsWith(self.registration.scope)) return
  const file='./'+u.pathname.slice(new URL(self.registration.scope).pathname.length)
  const target=file==='./'?'./index.html':file
  if (!files.includes(target)) return
  e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(target)) || fetch(e.request)))
})
