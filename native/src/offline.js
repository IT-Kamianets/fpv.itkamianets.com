const key='aervyx38-__HASH__';
const files=__FILES__;
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('aervyx38-')&&k!==key)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=='GET'||(u.search&&!(u.pathname==='/main.js'&&u.search==='?v=__JSVERSION__'))||!files.includes(u.pathname.slice(1)||'index.html'))return;
 e.respondWith((async()=>{
 const c=await caches.open(key),path=u.pathname==='/'?'/index.html':u.pathname;
 try{const resp=await fetch(e.request);if(resp.ok)await c.put(path,resp.clone());return resp}
 catch{return await c.match(path)||Response.error()}
 })());
});
