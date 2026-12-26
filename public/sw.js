// Bump the version when changing any bundled asset. A failed installation
// leaves the previous complete map available to existing users.
const cacheName='park-city-v14'
const assets=['/gps-data.js','/location.js','/skier.js','/skier.css','/planner.js','/trips.js','/trips.css','/', '/app.js','/style.css','/icons.js','/lib/leaflet.js','/lib/leaflet.css',
 '/lib/inter.woff2','/192.png','/512.png','/app.webmanifest','/terrain.js','/routes.json']

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(assets.map(path=>new Request(new URL(path,self.location.origin),{cache:'reload'})))
 await self.skipWaiting()
})()))

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 const keys=await caches.keys()
 await Promise.all(keys.filter(key=>/^park-city-v\d+$/.test(key)&&key!==cacheName)
  .map(key=>caches.delete(key)))
})()))

self.addEventListener('fetch',event=>{
 const {request}=event
 const url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin)return
 const path=url.pathname==='/index.html'?'/':url.pathname
 // Status requests bypass the shell cache. The app stores the latest valid report.
 if(!assets.includes(path))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(path)
  if(saved)return saved
  const response=await fetch(request)
  if(response.ok)await cache.put(path,response.clone()).catch(()=>{})
  return response
 })())
})
