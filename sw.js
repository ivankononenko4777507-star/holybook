'use strict';

const prefix='holybook:'+new URL(self.registration.scope).pathname+':';
const cacheName=prefix+'2026-12-06.1';
const files=['./','./index.html','./manifest.webmanifest','./catalog.js','./app.js','./chords.js','./style.css','./web.js','./ivan-signature.png','./icon-180.png','./icon-192.png','./icon-512.png','./vendor/sql-wasm.js','./vendor/sql-wasm.wasm'];
const shell=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',event=>{
    event.waitUntil((async()=>{
        const cache=await caches.open(cacheName);
        await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
    })());
});
self.addEventListener('activate',event=>{
    event.waitUntil((async()=>{
        const names=await caches.keys();
        await Promise.all(names.filter(name=>name.startsWith(prefix)&&name!==cacheName).map(name=>caches.delete(name)));
        await self.clients.claim();
    })());
});
self.addEventListener('fetch',event=>{
    const req=event.request;
    if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
    event.respondWith((async()=>{
        const cache=await caches.open(cacheName);
        const cached=await cache.match(req.mode==='navigate'?shell:req);
        return cached||fetch(req);
    })());
});
