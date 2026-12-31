// trạng thái tải về máy
window.OFFLINE={ok:false,msg:'Đang tải bài về máy…',set(ok,m){this.ok=ok;this.msg=m;const e=document.getElementById('off');if(e)e.textContent=m}};
const DONE='Đã tải hết bài về máy. Tắt mạng vẫn học được.';
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{if(navigator.onLine)OFFLINE.set(false,'Chưa tải được về máy. Mở lại app khi có mạng.')});
  navigator.serviceWorker.ready.then(()=>{OFFLINE.set(true,DONE);
    try{if(!localStorage.getItem('off-ok')){localStorage.setItem('off-ok','1');const t=document.getElementById('toast');t.textContent=DONE;t.className='on';setTimeout(()=>t.className='',4000)}}catch{}});
}else OFFLINE.set(false,'Trình duyệt này không lưu app về máy được. Mở bằng Safari.');
// có bản mới: tải nền, đang ở trang chính thì mở luôn, đang học thì đợi về trang chính
if('serviceWorker' in navigator){const sw=navigator.serviceWorker;let had=!!sw.controller,at=Date.now();
  const look=()=>{if(document.visibilityState==='visible'&&navigator.onLine&&Date.now()-at>6e4){at=Date.now();sw.getRegistration().then(r=>r?.update()).catch(()=>{})}};
  document.addEventListener('visibilitychange',look);window.addEventListener('online',look);
  sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}const t=setInterval(()=>{if(document.querySelector('.metro')){clearInterval(t);location.reload()}},1000)})}
navigator.storage?.persist?.().catch(()=>{});
// dọn giọng làm sẵn của bản cũ
window.caches?.keys().then(k=>k.filter(x=>x.startsWith('giong-')).forEach(x=>caches.delete(x))).catch(()=>{});
