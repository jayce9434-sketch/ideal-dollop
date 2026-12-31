const CACHE='kodeai-v4.1-'+self.registration.scope
const ASSETS=['./','update.js','memory.js','recovery.js','context.js','edits.js','api-events.js','inference.js','infer-worker.js', 'MicroPython-LICENSE.txt', 'ai.js', 'checks.js', 'compat.wasm', 'engine.js', 'extras.js', 'forge.js', 'geometry.js', 'graphics.js', 'grotesk.woff2', 'icon.svg', 'icon180.png', 'icon192.png', 'icon512.png', 'icons.js', 'index-data.js', 'index.html', 'inference.wasm', 'luau.js', 'main.js', 'manifest.webmanifest', 'manrope.woff2', 'mark.svg', 'material.js', 'organic.js', 'plex.woff2', 'python.js', 'python.wasm', 'requests.js', 'research.js', 'runner.js', 'sculpt.js', 'shape.js', 'style.css', 'touch.js', 'tuning.js', 'view.js']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 await c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('kodeai-')&&k.endsWith('-'+self.registration.scope))await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const c=await caches.open(CACHE)
  let r
  if(u.searchParams.has('safe')&&e.request.mode==='navigate'){
    try{const net=await fetch(e.request,{cache:'reload'});if(net.ok)r=net}catch{}
  }
  r=r||await c.match(e.request,{ignoreSearch:true})||await fetch(e.request)
  if(!r.ok||r.type==='opaque'||!['document','worker','sharedworker'].includes(e.request.destination))return r
  const headers=new Headers(r.headers)
  headers.set('Cross-Origin-Opener-Policy','same-origin')
  headers.set('Cross-Origin-Embedder-Policy','require-corp')
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers})
 })())
})