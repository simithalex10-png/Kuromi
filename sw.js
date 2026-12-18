'use strict';
const CACHE='sanrio-life-shell-v3';
const SHELL=['./','./index.html','./js/sanrio-core.js','./css/sanrio-life.css','./css/sanrio-redesign.css','./manifest.webmanifest','./assets/sanrio-icon.svg'];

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

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;

 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone());}
    return response;
   }catch(error){
    const cached=await caches.match('./index.html');
    if(cached)return cached;
    throw error;
   }
  })());
  return;
 }

 event.respondWith((async()=>{
  const cached=await caches.match(request);
  const network=fetch(request).then(async response=>{
   if(response.ok&&response.type==='basic'){
    const cache=await caches.open(CACHE);
    await cache.put(request,response.clone());
   }
   return response;
  });
  if(cached){event.waitUntil(network.catch(()=>{}));return cached;}
  try{return await network;}catch(error){throw error;}
 })());
});