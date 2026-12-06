const C='mybook-v26',F=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./badge-96.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Cache first for instant start, refresh in the background for next time.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    const net=fetch(e.request).then(r=>{
      if(r&&r.ok){
        const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));
        if(hit&&e.request.mode==='navigate'){
          const a=hit.headers.get('etag'),b=r.headers.get('etag');
          if(a&&b&&a!==b)self.clients.matchAll().then(l=>l.forEach(c=>c.postMessage('update')));
        }
      }
      return r;
    }).catch(()=>hit);
    return hit||net;
  }));
});
// Tapping a notification. A running-session notification stays in the bar
// until the session stops: Android closes it on tap, so we post it again.
self.addEventListener('notificationclick',e=>{
  const n=e.notification,d=n.data||{},stop=e.action==='stop'&&d.key,isSess=(n.tag||'').indexOf('mybook-s-')===0;
  n.close();
  const url=stop?'./index.html?stop='+encodeURIComponent(d.key):(d.url||'./index.html');
  const keep=(isSess&&!stop)?self.registration.showNotification(n.title,{body:n.body,tag:n.tag,icon:n.icon,badge:n.badge,data:d,actions:n.actions,silent:true,requireInteraction:true}):Promise.resolve();
  const go=self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){
      if('focus' in c){c.postMessage(stop?{act:'stop',key:d.key}:{act:'open',url});return c.focus()}
    }
    return self.clients.openWindow(url);
  });
  e.waitUntil(Promise.all([keep,go]));
});
