'use strict';

const prefix='holybook:'+new URL(self.registration.scope).pathname+':';
const cacheName=prefix+'1.10.09';
const files=['./','./index.html','./manifest.webmanifest','./catalog.js','./starter.sqlite3','./language.js','./app.js','./chords.js','./music.js','./style.css','./web.js','./copy-toolbar.png','./ivan-signature.png','./icon-180.png','./icon-192.png','./icon-512.png','./vendor/sql-wasm.js','./vendor/sql-wasm.wasm'];
const shell=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',event=>{
    event.waitUntil((async()=>{
        const cache=await caches.open(cacheName);
        await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
    })());
});
self.addEventListener('message',event=>{
    if(event.data?.type==='get-version')event.source?.postMessage({type:'release-version',version:cacheName.slice(prefix.length)});
    if(event.data?.type==='apply-update')event.waitUntil(self.skipWaiting());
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
