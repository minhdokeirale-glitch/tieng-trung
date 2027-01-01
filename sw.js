// Lưu cả app vào máy, lần sau mở từ máy trước. Có bản mới thì tải nền rồi trang tự mở lại (off.js).
const V='tt-9d4750a0a6',FILES=["./", "app.js", "bo.js", "cautruc.js", "cloud.js", "data.js", "grade.js", "icon-180.png", "icon-192.png", "icon-512.png", "manifest.webmanifest", "off.js", "style.css", "truyen.js"],FONT="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;800&display=swap";
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);
  await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  try{const r=await fetch(FONT);const css=await r.clone().text();await c.put(FONT,r);
    for(const [,u] of css.matchAll(/url\((https:[^)]+)\)/g))await c.put(u,await fetch(u))}catch{} // thiếu phông thì dùng phông máy
  await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('tt-')&&k!==V)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:e.request.url.startsWith(self.location.origin)});return h||fetch(e.request)})())});
