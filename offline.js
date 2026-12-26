const key='aervyx38-404cc6e42952d1';
const files=["aervyx.svg","assets/academy.pdf","assets/drone.glb","assets/electronics/irregular.webp","assets/electronics/joined.webp","assets/electronics/paired.webp","assets/electronics/round.webp","assets/firebase-config.json","assets/radio/amplitude.webp","assets/radio/bands.webp","assets/radio/noise.webp","assets/radio/polarization.webp","assets/radio/safety.webp","assets/radio/units.webp","assets/renders/all.webp","assets/renders/antenna.webp","assets/renders/battery.webp","assets/renders/board.webp","assets/renders/camera.webp","assets/renders/esc.webp","assets/renders/exploded.webp","assets/renders/frame.webp","assets/renders/motors.webp","assets/renders/props.webp","assets/renders/rx.webp","assets/renders/vtx.webp","assets/theory/coordinates.webp","assets/theory/energy.webp","assets/theory/frames.webp","assets/theory/frequency.webp","assets/theory/histogram.webp","assets/theory/interval.webp","assets/theory/logarithm.webp","assets/theory/measurements.webp","assets/theory/motion.webp","assets/theory/noise.webp","assets/theory/ohm.webp","assets/theory/polarization.webp","assets/theory/refraction.webp","assets/theory/rotation.webp","assets/theory/sampling.webp","assets/theory/scores.webp","assets/theory/sine.webp","assets/theory/spring.webp","auth-client.js","index.html","lab44.js","main.js","manifest.webmanifest","rc42.js","release.json","styles-cf333cc97cb5.css","styles.css"];
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('aervyx38-')&&k!==key)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=='GET'||(u.search&&!(u.pathname==='/main.js'&&u.search==='?v=f5c706b980c3'))||!files.includes(u.pathname.slice(1)||'index.html'))return;
 e.respondWith((async()=>{
 const c=await caches.open(key),path=u.pathname==='/'?'/index.html':u.pathname;
 try{const resp=await fetch(e.request);if(resp.ok)await c.put(path,resp.clone());return resp}
 catch{return await c.match(path)||Response.error()}
 })());
});
