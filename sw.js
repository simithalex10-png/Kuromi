'use strict';
const CACHE='sanrio-life-shell-v7';
const SHELL=[
 './','./index.html','./js/sanrio-core.js','./js/save-vault.js','./js/sanrio-exploration.js',
 './css/sanrio-life.css','./css/sanrio-redesign.css','./css/sanrio-life-polish.css',
 './manifest.webmanifest','./assets/sanrio-icon.svg'
];

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL);
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('sanrio-life-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

// Network-first evita que CSS e JavaScript antigos continuem sendo exibidos
// depois de uma publicação. O cache continua disponível quando estiver offline.
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;

 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(request);
   if(response.ok&&response.type==='basic'){
    const key=request.mode==='navigate'?'./index.html':request;
    await cache.put(key,response.clone());
   }
   return response;
  }catch(error){
   const cached=await cache.match(request);
   if(cached)return cached;
   if(request.mode==='navigate'){
    const shell=await cache.match('./index.html');
    if(shell)return shell;
   }
   throw error;
  }
 })());
});
