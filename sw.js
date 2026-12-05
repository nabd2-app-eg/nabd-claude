var V="nabd-v1.1.0",SHELL=["./","index.html","css/style.css","js/data.js","js/config.js","js/app.js","js/nabd.js","manifest.json","icons/logo.svg","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==V&&n!=="nabd-pages"}).map(function(n){return caches.delete(n)}))}));self.clients.claim()});
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;
e.respondWith(caches.match(e.request,{ignoreSearch:false}).then(function(h){return h||fetch(e.request).then(function(r){if(e.request.destination==="image"){var c=r.clone();caches.open("nabd-pages").then(function(ch){ch.put(e.request,c)})}return r}).catch(function(){return h})}))});
