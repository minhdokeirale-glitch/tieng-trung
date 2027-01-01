{
const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {days,book,cards,pairs}=DATA,TG=G.TAG;
const DAYS=['Phản xạ khi nói chuyện','Nhập cảnh, số, giá, giờ','Taxi, tàu điện, Baidu Maps','Gọi món, dặn món, trả tiền','Mua sắm, mặc cả, đổi trả','Khách sạn, thuốc, sự cố','Làm quen, thi tổng hợp','Ôn câu sai rồi bay'];
const lc=s=>s[0].toLowerCase()+s.slice(1);
const NAME=p=>PARTS[p][0];
const PARTS={1:['Ôn câu cũ'],2:['Từ và mẫu câu mới'],3:['Nghe hiểu'],4:['Hội thoại có bất ngờ'],5:['Đóng vai, chỉ nghe'],thi:['Thi 15 câu'],7:['Ôn trước khi ngủ'],8:['Gọi lại bài buổi sáng'],
  b1:['Tìm chỗ trên Baidu Maps'],b2:['Chọn đường trên Baidu Maps'],b3:['Đi metro bằng Baidu Maps'],b4:['Gọi xe trên Baidu Maps'],bt:['Thi dùng Baidu Maps'],br:['Đọc lộ trình Baidu Maps'],nd:['Nghe và đáp nhanh'],tr:['Truyện: chiếc vali đen']};
// lịch: [ca, phút, [[phần, phút]]]. Học mới buổi sáng, gọi lại buổi trưa, thi và ôn trước khi ngủ, sáng hôm sau ôn lại
const EVE=[['Ca chiều',90,[[4,90]]],['Ca tối',60,[[5,20],['thi',15],['tr',5],[7,20]]]],MOR=['Ca sáng',90,[[1,25],[2,65]]],NOON=(b,m)=>['Ca trưa',60,[[8,10],...(b?[[b,m]]:[]),[3,50-(m||0)]]];
const WEEK={0:[['Tối nay',60,[[2,40],['nd',10],[7,10]]]],1:[['Ca sáng',90,[[2,65],['b1',25]]],NOON(),...EVE],2:[['Ca sáng',90,[[1,20],[2,45],['b2',25]]],NOON('b3',25),...EVE],3:[MOR,NOON('b4',25),...EVE],4:[MOR,NOON('bt',10),...EVE],5:[MOR,NOON('br',15),...EVE],6:[['Ca sáng',90,[[1,10],[2,35],[4,25],['thi',15],['tr',5]]]],7:[['Ôn nhẹ',20,[[1,20]]]]};
const BDAY={0:2,1:1,2:2,3:2,4:3},isB=p=>/^b/.test(p);
// tối 31/12 có học trước thì sáng Ngày 1 mở đầu bằng gọi lại
const DAY1B=[['Ca sáng',90,[[1,10],[2,55],['b1',25]]],...WEEK[1].slice(1)],plan=n=>n===1&&st.d[0]?.t?.[2]?DAY1B:WEEK[n];
const parts=n=>plan(n).flatMap(c=>c[2]),dayGoal=n=>plan(n).reduce((a,c)=>a+c[1],0),dayList=()=>today()<1||st.d[0]?[0,1,2,3,4,5,6,7]:[1,2,3,4,5,6,7];
const isDone=(n,p)=>/^b\d/.test(p)?!!st.bm?.l?.[p[1]]?.done:p==='bt'?!!st.bm?.test:p==='thi'?!!st.d[n]?.test:!!st.d[n]?.done?.[p],nextPart=n=>parts(n).map(x=>x[0]).find(p=>!isDone(n,p));
const hm=m=>m<60?m+' phút':(m/60|0)+' tiếng'+(m%60?' '+m%60:'');
const NOW=()=>Date.now(),MIN=6e4,HR=36e5;
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a},pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+(Math.random()*(b-a+1)|0);

/* ---------- mục lục câu ---------- */
const ITEM={};
for(const d of days){for(const x of d.items)ITEM[x.id]={...x,d:x.to||d.n};
  for(const p of d.pats)for(const x of p.s)ITEM[x.id]={...x,d:d.n};
  for(const g of d.dlgs)for(const t of g.x)for(const a of t)ITEM[a.u.id]={...a.u,k:'u',ks:a.u.k,d:d.n,said:a,v:a.u.v,b:g.b}}
// chữ Baidu Maps: bản người dùng tự sửa (st.be) đè lên bản gốc
for(const l of DATA.bm.l)for(const x of l.x)Object.defineProperty(ITEM,x.id,{enumerable:true,get:()=>({...x,d:BDAY[l.k],...st.be?.[x.id]})});
const words=n=>[...days[n].items.filter(x=>!x.off&&!x.to),...days.flatMap(d=>d.items.filter(x=>x.to===n))]; // từ dạy trong ngày
const idsOf=n=>Object.values(ITEM).filter(x=>x.d===n&&x.k!=='u'&&x.k!=='b'&&!x.off).map(x=>x.id);

/* ---------- lưu tiến độ ---------- */
const KEY='tieng-trung-7-ngay',fresh=()=>({v:1,u:0,r:0,s:{},d:{},e:{},x:{},h:{lv:1,w:[]},set:{theme:'',voice:'',rate:1},c:null});
let st=fresh(),dbdoc=null,memOnly=false;
try{const j=localStorage.getItem(KEY);if(j)st={...st,...JSON.parse(j)}}catch{memOnly=true}
const day=n=>st.d[n]??={t:{},p2:0,done:{},test:null,weak:[]};
function merge(a,b){ // gộp hai máy: câu nào chấm sau thì giữ, phút lấy số lớn
  if((a.r||0)!==(b.r||0))return structuredClone((a.r||0)>(b.r||0)?a:b);
  const n=structuredClone(a.u>=b.u?a:b),o=a.u>=b.u?b:a;
  for(const k in o.s)if(!n.s[k]||o.s[k][2]>n.s[k][2])n.s[k]=o.s[k];
  for(const k in o.d){const p=o.d[k],q=n.d[k];if(!q){n.d[k]=p;continue}
    for(const t in p.t)q.t[t]=Math.max(q.t[t]||0,p.t[t]);q.p2=Math.max(q.p2||0,p.p2||0);if(p.p2b!=null||q.p2b!=null)q.p2b=Math.max(q.p2b||0,p.p2b||0);q.done={...p.done,...q.done};for(const k of ['miss','dl','rl','sn','pre','hw','dr','dt','hk','nd'])if(p[k]||q[k])q[k]={...p[k],...q[k]};
    if(p.test&&(!q.test||p.test.at>q.test.at)){q.test=p.test;q.weak=p.weak}}
  for(const k in o.e)if(!n.e[k]||o.e[k].n>n.e[k].n)n.e[k]=o.e[k];
  if(o.pb||n.pb){const a=o.pb||{},b=n.pb??={};if(a.cap&&(!b.cap||a.cap<b.cap))b.cap=a.cap;if((a.dua||0)>(b.dua||0))b.dua=a.dua}
  if(o.tr)n.tr={...o.tr,...n.tr};
  for(const k in o.x)n.x[k]=[...new Set([...(n.x[k]||[]),...o.x[k]])];
  for(const k in o.be||{})if(!n.be?.[k]||o.be[k].at>n.be[k].at)(n.be??={})[k]=o.be[k];
  if(o.bm){const B=n.bm??={l:{}};B.l??={};for(const k in o.bm.l||{}){const p=o.bm.l[k],q=B.l[k];B.l[k]=q?{i:q.done||p.done?q.i:Math.max(q.i,p.i),done:q.done||p.done}:p}for(const k of ['test','f'])if(o.bm[k]&&(!B[k]||o.bm[k].at>B[k].at))B[k]=o.bm[k]}
  if(!n.c)n.c=o.c;return n}
let sent='',saveT=0,busy=false,again=false,sync='Đang lưu trên máy này.',tryAt=0;
function save(){st.u=NOW();local();if(cloud()){saveT||=setTimeout(push,3e4);return}clearTimeout(saveT);saveT=setTimeout(push,2500)}
const cloud=()=>window.CLOUD?.user;
function local(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch{memOnly=true}}
// gộp bản trên tài khoản vào st tại chỗ, để bài đang học không bị đứt
function absorb(r){const m={...fresh(),...merge(st,r)};
  if(m.r!==st.r){st=m}else{for(const k in m)if(k==='d')for(const n in m.d)Object.assign(st.d[n]??={},m.d[n]);else if(k!=='h'||r.u>st.u)st[k]=m[k]}local()}
async function push(){clearTimeout(saveT);saveT=0;if(busy){again=true;return}busy=true;
  if(window.CLOUD?.on){try{if(cloud()){const r=await CLOUD.pull();if(r)absorb(r);const j=JSON.stringify(st);
      if(st.u&&j!==sent){await CLOUD.push(JSON.parse(j));sent=j}
      sync='Đã đồng bộ lúc '+new Date().toLocaleTimeString('vi',{hour:'2-digit',minute:'2-digit'})+'.'}
    }catch{sync=cloud()?'Chưa đồng bộ được, tiến độ vẫn lưu trên máy này. Có mạng app sẽ tự thử lại.':'Phiên đăng nhập đã hết. Đăng nhập lại để đồng bộ tiếp.'}
    busy=false;const e=$('#sync');if(e)e.textContent=sync;if(again){again=false;return push()}return}
  try{if(!dbdoc)await connect();
    if(dbdoc){const s=await dbdoc.get();if(s.exists)absorb(JSON.parse(s.data().json)); // máy khác có thể vừa lưu
      if(st.u)await dbdoc.set({u:st.u,json:JSON.stringify(st)});sync='Đã lưu lên tài khoản Claude của bạn.'}
  }catch{sync='Chưa lưu được lên tài khoản, mới lưu trên máy này.'}
  busy=false;if(again){again=false;push()}}
async function connect(){if(!window.claude?.use||NOW()-tryAt<15000)return;tryAt=NOW();
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=db&&await user?.id();if(id)dbdoc=db.doc('data/users/'+id+'/progress')}
push().then(()=>{theme();if(view.n==='home'||view.n==='stat')render()});
const pullNow=()=>{if(cloud()&&navigator.onLine)push().then(()=>{theme();if(view.n==='home'||view.n==='stat')render()})};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(saveT);saveT=0;if(st.u)push()}else pullNow()});
addEventListener('online',pullNow);
function theme(){const r=document.documentElement;if(st.set.theme){r.dataset.theme=st.set.theme}else if(theme.own){delete r.dataset.theme}theme.own=!!st.set.theme;document.querySelectorAll('meta[name=theme-color]').forEach((e,i)=>{e.dataset.c??=e.content;e.content=st.set.theme?(st.set.theme==='dark'?'#33270f':'#ffe0a8'):e.dataset.c})}
theme();
const toast=m=>{const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2600)};

/* ---------- lặp lại ngắt quãng ---------- */
const GAP=[MIN,10*MIN,8*HR,30*HR,54*HR,4*24*HR]; // ô 0..5
function mark(id,sc){const o=st.s[id],box=o?o[0]:-1;let b;
  if(sc===1){b=!o?2:(o[1]<=NOW()||box<2?Math.min(5,Math.max(2,box+1)):box)}else b=sc?1:0;
  st.s[id]=[b,NOW()+GAP[b],NOW(),(o?o[3]:0)+(sc===1),(o?o[4]:0)+(sc<1)]}
const mastered=()=>Object.values(st.s).filter(x=>x[0]>=3).length;
function note(tags,ex){for(const t of [...new Set(tags)]){const e=st.e[t]??={n:0,ex:''};e.n++;e.ex=ex}}
const LV=['','Pinyin + nghĩa','Chữ Hán','Chỉ âm thanh'];
function level(sc){const h=st.h;h.w.push(sc);if(h.w.length>15)h.w.shift();
  if(h.lv<3&&h.w.length>=10&&h.w.reduce((a,b)=>a+b,0)/h.w.length>.8){h.lv++;h.w=[];setTimeout(()=>toast(`Trên 80%, lên mức gợi ý: ${LV[h.lv]}.`),300)}}

/* ---------- giọng đọc ---------- */
const synth=window.speechSynthesis;let voices=[],utt=null;
const loadV=()=>{voices=(synth?.getVoices()||[]).filter(v=>/^(zh|cmn)[-_](CN|Hans)/i.test(v.lang))};loadV();
if(synth&&'onvoiceschanged' in synth)synth.onvoiceschanged=()=>{loadV();if(view.n==='set')render()};
const NOVEL=/Eddy|Flo|Grand|Reed|Rocko|Sandy|Shelley/i;
const voice=()=>voices.find(v=>v.voiceURI===st.set.voice)||voices.find(v=>/premium|enhanced|cao cấp|nâng cao/i.test(v.name+v.voiceURI))||voices.find(v=>/Ting|Li-?mu|Yue|Google/i.test(v.name))||voices.find(v=>!NOVEL.test(v.name))||voices[0];
// có giọng làm sẵn thì phát, còn lại dùng giọng của máy. Bài phân biệt thanh và âm luôn dùng giọng của máy: sai thanh là chấm oan
const maydoc=()=>{const q=view?.n==='lesson'&&S?.q;return !!q&&['pair','tone'].includes((q.t==='how'?q.q:q)?.t)};
async function speak(t,slow){const G=window.GIONG;G?.stop();if(G&&!maydoc()&&st.set.ai!==0&&G.has(t)){synth?.cancel();if(await G.play(t,slow?.7:+st.set.rate||1))return}return speakM(t,slow)}
function speakM(t,slow){return new Promise(ok=>{if(!synth){toast('Trình duyệt này không có giọng đọc.');return ok()}
  loadV();synth.cancel();utt=new SpeechSynthesisUtterance(t.replace(/＿/g,''));utt.lang='zh-CN';const v=voice();if(v)utt.voice=v;utt.rate=slow?.55:st.set.rate;
  let done=0;const f=()=>{if(!done++)ok()};utt.onend=f;utt.onerror=f;setTimeout(f,1500+t.length*900);
  if(!v&&!speak.w){speak.w=1;toast('Máy chưa có giọng zh-CN. Xem cách tải trong Cài đặt.')}
  synth.speak(utt)})}

/* ---------- ghi âm ---------- */
let rec=null,clip=null,player=new Audio();
const recBox=z=>`<div class="rec" data-z="${esc(z)}"><div class="row eq"><button data-a="rec">Ghi âm</button><button data-a="mine" ${clip?.z===z?'':'disabled'}>Nghe tôi</button><button data-a="ab" ${clip?.z===z?'':'disabled'}>Mẫu → tôi</button></div><p></p></div>`;
async function record(b){const box=b.closest('.rec'),z=box.dataset.z,msg=box.querySelector('p');
  if(rec){rec.stop();return}
  synth?.cancel();window.GIONG?.stop();
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){msg.textContent='Trình duyệt này không cho ghi âm.';return}
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){msg.textContent=e.name==='NotFoundError'?'Không thấy micro.':'Micro chưa được phép. Trong app Claude thì không ghi âm được: mở trang này bằng Safari, đăng nhập claude.ai rồi bấm Cho phép. Trang sẽ tải lại một lần.';return}
  const ch=[];rec=new MediaRecorder(s);rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
  const stop=setTimeout(()=>rec?.stop(),20000);
  rec.onstop=()=>{clearTimeout(stop);s.getTracks().forEach(t=>t.stop());const type=rec.mimeType;rec=null;if(clip)URL.revokeObjectURL(clip.url);
    clip={z,url:URL.createObjectURL(new Blob(ch,{type}))};if(!box.isConnected)return;b.textContent='Ghi lại';b.className='';box.querySelectorAll('button').forEach(x=>x.disabled=false);msg.textContent='Bấm "Mẫu → tôi" rồi tự so tai. App không đo được phát âm nên không chấm.'};
  rec.start();b.textContent='Dừng';b.className='live';msg.textContent='Đang ghi, tối đa 20 giây.'}
const mine=()=>{player.src=clip.url;return player.play().catch(()=>toast('Bấm "Nghe tôi" thêm lần nữa.'))};
async function ab(z){player.src=clip.url;player.muted=true;player.play().then(()=>{player.pause();player.muted=false;player.currentTime=0}).catch(()=>{player.muted=false});await speak(z);player.muted=false;mine()}

/* ---------- giờ học ---------- */
let last=NOW(),run=null; // run: {day,part}
for(const e of ['pointerdown','keydown'])addEventListener(e,()=>last=NOW(),true);
setInterval(()=>{if(!run||document.hidden||NOW()-last>90000)return;const d=day(run.day);d.t[run.part]=(d.t[run.part]||0)+1;const s=d.t[run.part];
  const c=$('#clock');if(c&&!S?.exam)c.textContent=clock(s);if(s%20===0)save();
  const g=goal(run.day,run.part)*60;
  if(run.part!=='thi'&&s===g){if(!isB(run.part)&&run.part!==2)d.done[run.part]=1;save();toast(run.part===2?`Đủ ${g/60} phút mà còn từ chưa học. Mệt thì bấm Nghỉ, lát học tiếp đúng chỗ này.`:`Đủ ${g/60} phút. Làm nốt câu này rồi nghỉ.`)}
  else if(g>=3600&&s%1800===0&&s<g)toast('Được 30 phút rồi. Đứng dậy, uống nước 5 phút rồi học tiếp.')},1000);
const goal=(n,p)=>parts(n).find(x=>x[0]===p)?.[1]||0;
const clock=s=>`${s/60|0} phút`;

/* ---------- ngày ---------- */
const today=()=>{const d=new Date(NOW()-4*HR),a=new Date(2027,0,1);return Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-a)/864e5)+1};
let view={n:'home'},cur=Math.min(7,Math.max(0,today()));
const hush=()=>{synth?.cancel();window.GIONG?.stop()};
function go(n,o={}){hush();if(rec)rec.stop();run=null;view={n,...o};render();scrollTo(0,0)}
const TABS=[['home','Học'],['book','Sổ tay'],['stat','Tiến độ'],['set','Cài đặt']];
function render(){const f=VIEWS[view.n];const inLesson=!TABS.some(t=>t[0]===view.n);app.className=inLesson?'full':'';app.innerHTML=f();
  $('#tabs').hidden=inLesson;$('#tabs').innerHTML=TABS.map(([k,t])=>`<button data-a="tab" data-k="${k}" class="${view.n===k?'on':''}" ${view.n===k?'aria-current="page"':''}>${t}</button>`).join('')}

const secs=(n,p)=>st.d[n]?.t?.[p]||0,mins=n=>Object.values(st.d[n]?.t||{}).reduce((a,b)=>a+b,0)/60;
const full=n=>!nextPart(n);
function home(){const n=cur,t=today(),d=st.d[n]||{t:{},done:{}},prev=st.d[n-1],weak=n>1&&prev?.test&&prev.test.sc<.8&&!d.done?.[1];
  const nx=nextPart(n),ca=nx&&plan(n).find(c=>c[2].some(x=>x[0]===nx))[0].split(',')[0],left=t<1&&n!==t?(n?`Còn ${n-t} ngày nữa. Học trước cũng được.`:'Buổi mở đầu, tối 31/12.'):t>7?'Lộ trình đã xong. Vào ngày nào cũng luyện lại được.':n===t?(n?'Hôm nay':'Buổi mở đầu, 1 tiếng. Bấm nút xanh là học.'):n?`Ngày ${n}/1`:'Tối 31/12';
  return `<header class="top"><h1>${n===7?'Ngày 7: ôn nhẹ rồi bay':n?`Ngày ${n}: ${DAYS[n]}`:(t>0?'Tối 31/12':'Tối nay')+': phản xạ khi nói chuyện'}</h1><p>${left}</p>
  <div class="metro">${dayList().map(i=>`<button data-a="day" data-n="${i}" class="${i===n?'on':full(i)?'dn':''}" aria-label="${i?`Ngày ${i}`:'Tối 31/12'}: ${DAYS[i]}" ${i===n?'aria-current="true"':''}><i>${i||31}</i><span>${i?i+'/1':'31/12'}</span></button>`).join('')}</div>
  <button class="go" data-a="part" data-p="${nx||(n===7?1:n?4:7)}">${nx?(n?`${ca}: ${lc(NAME(nx))}`:`${secs(0,nx)?'Học tiếp':'Bắt đầu'}: ${lc(NAME(nx))}`):n?'Luyện thêm':'Ôn thêm một lượt'}</button></header>
  ${weak?`<div style="padding-top:0"><p class="note">Bài thi ngày ${n-1} được ${Math.round(prev.test.sc*100)}%, dưới 80%. Phần ôn hôm nay hỏi lại ${prev.weak.length} chỗ yếu trước.</p></div>`:''}
  <section>${plan(n).map(([ten,ph,ls])=>`<h2 class="ca"><span>${n||t<1?ten:'Tối 31/12'}</span><span>${hm(ph)}</span></h2><div class="legs">${ls.map(([p,g])=>{const s=secs(n,p),ok=isDone(n,p),D=days[n];
    const sub={1:n===7?'Chỉ câu từng sai, câu sai nhiều hỏi trước':`${dueN(n)} câu đang chờ`,2:n<7?`${words(n).length} từ, ${D.pats.length} mẫu câu. Học, nhận mặt, rồi tự nói`:'',3:'Câu đã học, giá tiền, giờ, số phòng, âm dễ lẫn',4:n<7?`${D.dlgs.length} tình huống. Học từ và cấu trúc câu trước, rồi đáp 3 lượt`:'',5:'App bốc tình huống, không hiện chữ, không gợi ý',thi:(n===6?'Gộp cả 6 ngày. ':'')+'Dưới 80% thì mai ôn chỗ yếu trước',7:`${todayWrong(n).length} câu sai trong ngày, rồi câu còn yếu`,nd:'16 câu người ta hay nói. Chọn câu đáp, rồi tự đáp',8:'Không nhìn bài, nhớ được bao nhiêu nói bấy nhiêu',b1:'10 chữ: tìm quán, nhà vệ sinh, xem quán còn mở không',b2:'11 chữ: đi bằng gì, ít đổi tàu, ít đi bộ',b3:'12 chữ: tuyến mấy, hướng nào, xuống ga nào',b4:'12 chữ: xem giá, điểm đón, nút nào là gọi xe thật',bt:'3 nhiệm vụ, không gợi ý. Đạt từ 80%',tr:n<7&&n?`Tập ${n}/6: ${lc(TRUYEN[n].t)}. Người ta nói, bạn đáp`:'',br:'10 câu trên thẻ lộ trình, rồi chạm nhanh 20 nút'}[p];
    return `<button data-a="part" data-p="${p}"><b>${p==='thi'&&n===6?'Thi tổng hợp':NAME(p)}</b><em>${p==='thi'&&ok?Math.round(d.test.sc*100)+'%':(ok?'Xong, ':'')+(s/60|0)+'/'+g+' phút'}</em><span>${sub}</span><div class="bar"><i class="${ok?'f':''}" style="width:${ok&&p==='thi'?100:Math.min(100,s/g/.6)}%"></i></div></button>`}).join('')}</div>`).join('')}${choiHome()}
  <p class="dim">Dừng lúc nào cũng được, từng câu đã lưu.${memOnly?' <b>Trình duyệt đang chặn lưu trên máy: hãy xuất dữ liệu trước khi đóng.</b>':''}</p></section>`}

/* ---------- hàng đợi ôn ---------- */
const known=n=>Object.keys(st.s).filter(i=>ITEM[i]&&ITEM[i].d<=Math.max(n,0)||ITEM[i]&&n>=7);
const due=n=>known(7).filter(i=>st.s[i][1]<=NOW()).sort((a,b)=>st.s[a][0]-st.s[b][0]||st.s[a][1]-st.s[b][1]);
const wrongs=()=>known(7).filter(i=>st.s[i][4]>0&&st.s[i][0]<4).sort((a,b)=>st.s[b][4]-st.s[a][4]);
function queue(n){if(n===7){const w=wrongs();return (w.length?w:known(7).sort((a,b)=>st.s[a][0]-st.s[b][0])).slice(0,goal(7,1)*4).map(say)}
  const pw=[...((st.d[n-1]?.test?.sc<.8&&!st.d[n]?.done?.[1]?st.d[n-1].weak:[])||[])];
  const bt=st.bm?.test;if(bt&&bt.sc<.8&&n>bt.day&&!st.d[n]?.done?.[1])pw.unshift(...bt.weak.map(id=>({id}))); // thi Baidu Maps chưa đạt: hôm sau hỏi lại chữ sai trước
  const q=[...pw.map(w=>w.id?say(w.id):gen(w.l,Math.max(1,n-1))),...due(n).filter(i=>!pw.some(w=>w.id===i)).map(say)];return q.filter(Boolean).slice(0,goal(n,1)*4)} // khoảng 4 câu mỗi phút, phần dư để hôm sau
const todayWrong=(n=cur)=>Object.entries(st.d[n]?.miss||{}).filter(([i,v])=>v&&ITEM[i]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
const dueN=n=>queue(n).length;
const say=id=>ITEM[id]&&{t:{u:'u',b:'read'}[ITEM[id].k]||'say',id};

/* ---------- bài nghe tự sinh ---------- */
// câu ghép số: [chữ Hán, pinyin, nghĩa], X là chỗ điền số. 一 trước 百, 千 đọc yì, trước 刻 đọc yí, còn lại yī
const SOPY={零:'líng',一:'yī',二:'èr',两:'liǎng',三:'sān',四:'sì',五:'wǔ',六:'liù',七:'qī',八:'bā',九:'jiǔ',十:'shí',百:'bǎi',千:'qiān',万:'wàn',幺:'yāo',块:'kuài',点:'diǎn',半:'bàn',刻:'kè',差:'chà',分:'fēn'};
const soPy=z=>[...z].map((c,i)=>c==='一'&&/[百千]/.test(z[i+1]||'')?'yì':c==='一'&&z[i+1]==='刻'?'yí':SOPY[c]).join(' ');
const ghep=(L,z,v)=>{const a=pick(L),hoa=t=>t[0].toUpperCase()+t.slice(1);return {z:a[0].replace('X',z),p:hoa(a[1].replace('X',soPy(z))),vi:hoa(a[2].replace('X',v)),c:z}};
const te=v=>v.toLocaleString('vi')+' tệ';
function price(){const k=rnd(1,8);let v,z;
  if(k===1){v=pick([12,20]);z=G.num(v)+'块'}
  else if(k===2){const h=rnd(1,9),t=rnd(2,9);v=h*100+t*10;z=G.num(h*100)+(Math.random()<.7?G.num(t):G.num(t*10)+'块')}
  else if(k===3){const h=rnd(1,9),u=rnd(1,9);v=h*100+u;z=G.num(v)+'块'}
  else if(k===4){const a=rnd(3,99),j=rnd(1,9);v=a+j/10;z=G.num(a)+'块'+(j===2?'二':G.num(j))}
  else if(k===5){const t=rnd(1,9),h=rnd(2,9);v=t*1000+h*100;z=G.num(t*1000)+G.num(h)}
  else if(k===6){v=pick([13,30,14,40,15,50,16,60,18,80]);z=G.num(v)+'块'}
  else {v=rnd(21,999);z=(v===2?'两':G.num(v))+'块'}
  return {t:'price',v,...ghep([['一共X。','yígòng X.','Tổng cộng X.'],['X，扫这里。','X, sǎo zhèlǐ.','X, quét ở đây.'],['这个X。','zhège X.','Cái này X.'],['收您X。','shōu nín X.','Thu của bạn X.'],['便宜一点，X吧。','piányi yìdiǎn, X ba.','Bớt một chút, X nhé.']],z,te(v))}}
function time(){const h=rnd(1,12),H=h===2?'两':G.num(h),k=rnd(1,6);let m,z;
  if(k===1){m=30;z=H+'点半'}else if(k===2){m=15;z=H+'点一刻'}else if(k===3){m=pick([5,10]);const nx=h;z='差'+G.num(m)+'分'+H+'点';const ph=m;m=60-m;const g=nx===1?12:nx-1;return {t:'time',h:g,m,...wrapT(z,`${gio(g,m)} (${nx} giờ kém ${ph})`)}}
  else if(k===4){m=0;z=H+'点'}else if(k===5){m=pick([10,20,40,50,12]);z=H+'点'+G.num(m)}else{m=45;z=H+'点三刻'}
  return {t:'time',h,m,...wrapT(z,gio(h,m))}}
const gio=(h,m)=>h+':'+String(m).padStart(2,'0'),wrapT=(z,v)=>ghep([['我们X见。','wǒmen X jiàn.','Mình gặp nhau lúc X.'],['X开门。','X kāimén.','X mở cửa.'],['现在X。','xiànzài X.','Bây giờ là X.'],['X出发，别晚了。','X chūfā, bié wǎn le.','X xuất phát, đừng trễ nhé.'],['航班改到X。','hángbān gǎi dào X.','Chuyến bay đổi sang X.']],z,v);
function room(){const f=rnd(2,28),r=rnd(1,28),v=''+f+String(r).padStart(2,'0');const z=[...v].map(c=>c==='1'?'幺':G.num(+c)).join('');return {t:'room',v,...ghep([['您的房间是X。','nín de fángjiān shì X.','Phòng của bạn là X.'],['X号房。','X hào fáng.','Phòng số X.'],['尾号X，对吗？','wěihào X, duì ma?','Số đuôi X, đúng không?']],z,v)}}
function pair(only){const [g,o]=pick(only?pairs.filter(p=>p[0]===only):pairs.filter(p=>p[0]!=='Thanh điệu')),i=rnd(0,1);return {t:'pair',g,o,i,z:o[i][0]}}
const TONES='āēīōūǖ|áéíóúǘ|ǎěǐǒǔǚ|àèìòùǜ'.split('|');
const toneOf=o=>TONES.findIndex(s=>[...o[1]].some(c=>s.includes(c)));
function tone(){const L=pairs.filter(p=>p[1][0][0].length===1).flatMap(p=>p[1]),H=L.filter(o=>[0,3].includes(toneOf(o))),o=pick(Math.random()<.6?H:L),k=toneOf(o);return {t:'tone',z:o[0],p:o[1],k,v:o[2]}}
// câu đã dạy: mẫu câu đã luyện, hội thoại đã nghe bài mẫu. Ngày n trước, thiếu thì lấy thêm ngày cũ
const heard=(n,i)=>st.d[n]?.pre?.[i]||st.d[n]?.dl?.[i]!=null;
function taught(n){const of=k=>[...Object.values(ITEM).filter(x=>x.d===k&&x.k==='p'&&st.s[x.id]),...(days[k]?.dlgs||[]).flatMap((g,i)=>heard(k,i)?g.x.map(v=>({...v[0],n:'',a:[]})):[])];
  const r=of(n);for(let k=n-1;k>0&&r.length<12;k--)r.push(...of(k));return r.length<6?Object.values(ITEM).filter(x=>x.d===n&&x.k==='p'):r}
function dict(n){const x=pick(taught(n).filter(a=>a.z.length<18));return {t:'dict',it:x,id:x.id}}
function mean(n){const L=taught(n),a=pick(L),o=shuf([a.v,...shuf([...new Set(L.map(x=>x.v))].filter(v=>v!==a.v)).slice(0,2)]);return {t:'mean',z:a.z,p:a.p,v:a.v,o,k:o.indexOf(a.v)}}
const gen=(k,n)=>k==='tpair'?pair('Thanh điệu'):k==='npair'?pair('Số hay lẫn'):k==='mean'?mean(n):({price,time,room,pair:()=>pair(),tone}[k]||(()=>dict(n)))();

/* ---------- ba tầng: pinyin / chữ Hán / Hán Việt ---------- */
const HAN=/[\u4e00-\u9fff]/,SYL={};for(const k in CHARS)for(const c of CHARS[k])(SYL[c]??=[]).push(k);
const low=c=>c.toLowerCase().normalize('NFD').replace(/u\u0308/,'v').replace(/[\u0300-\u036f]/g,'');
function split3(z,p){ // -> [[chữ, pinyin, Hán Việt]]; ok=false khi pinyin không khớp chữ
  const L=[...(p||'').normalize('NFC')].filter(c=>/[\p{L}\d]/u.test(c)),Q=L.map(low).join(''),T=z.match(/[\u4e00-\u9fff]|[A-Za-z0-9]+|\s+|[^]/gu)||[];
  const go=(i,j)=>{if(i===T.length)return j===Q.length?[]:null;const t=T[i];
    if(HAN.test(t)){for(const y of [...(SYL[t]||[]),...(t==='儿'?['r']:[])])if(Q.startsWith(y,j)){const r=go(i+1,j+y.length);if(r)return [L.slice(j,j+y.length).join(''),...r]}return null}
    const k=/[A-Za-z0-9]/.test(t)?t.toLowerCase():'';if(!Q.startsWith(k,j))return null;const r=go(i+1,j+k.length);return r&&['',...r]};
  const P=p?go(0,0):null,V=T.map((t,i)=>HV.p[t+'/'+(P?.[i]||'').toLowerCase()]||HV.c[t]||'');
  for(const w in HV.w)for(let i=0;i<=T.length-w.length;i++)if(T.slice(i,i+w.length).join('')===w)HV.w[w].forEach((h,k)=>V[i+k]=h);
  return {ok:!!P||!p,t:T.map((t,i)=>[t,P?.[i]||'',V[i]])}}
// cls: lớp cỡ chữ; dấu câu đi liền chữ trước để không rớt đầu dòng
function rb(z,p,cls='zh'){const {ok,t}=split3(z,p),g=[];
  for(const [c,y,h] of t){if(!c.trim())continue;const col=`<span class="c"><i>${esc(y)||'&nbsp;'}</i><b>${esc(c)}</b><u>${h||'&nbsp;'}</u></span>`;/[\u4e00-\u9fffA-Za-z0-9＿]/.test(c)||!g.length?g.push(col):g[g.length-1]+=col}
  return `<p class="${cls} rb" lang="zh-CN" role="img" aria-label="${esc(z)}">${g.map(x=>`<span class="g">${x}</span>`).join('')}</p>${ok?'':`<p class="py">${esc(p)}</p>`}`}

/* ---------- một câu hỏi ---------- */
let S=null; // phiên: {title,part,day,next(),i,sum,cnt,q,res,exam}
const LISTEN=['price','time','room'];
// xáo từ, không bao giờ để trùng thứ tự của câu đúng
function mix(w){const J=a=>a.map(b=>b[1]).join(''),t=J(w);let r=w;for(let i=0;i<30&&J(r)===t;i++)r=shuf(w);if(J(r)===t)r=[...w.slice(1),w[0]];return r}
function strip(x,lv,id){ // gợi ý theo mức
  if(lv===3)return `<div class="play"><button data-a="say" data-z="${esc(x.z)}">Nghe gợi ý</button><button data-a="say" data-slow="1" data-z="${esc(x.z)}">Chậm</button></div>`;
  const k=lv===1?1:0;let w=x.w.map(a=>[a[k],a[0],a[1]]);
  if(x.k==='w'){const o=shuf(idsOf(x.d).filter(i=>ITEM[i].k==='w'&&i!==x.id)).slice(0,2).map(i=>ITEM[i].w),J=(w,k)=>w.map(a=>a[k]).join(k?' ':'');w=[x.w,...o].map(w=>[J(w,k),J(w,0),J(w,1)])}
  const one=x.k==='w',many=w.length>1,tip=one?'Một trong 3 từ này là đúng. Gõ từ đó:':many?'Từ rời, chưa đúng thứ tự. Tự xếp lại thành câu:':'Từ cần dùng:';
  return `<p class="tip">${tip}</p><div class="chips">${(S.q.chips??=one?shuf(w):mix(w)).map(([c,z,p])=>`<span ${lv===2?'lang="zh-CN"':''}>${lv===1?rb(z,p,'zc'):esc(c)}</span>`).join('')}</div>`}
const lvBar=()=>S.exam?'':`<div class="lv" role="group" aria-label="Mức gợi ý">${[1,2,3].map(i=>`<button data-a="lv" data-n="${i}" class="${st.h.lv===i?'on':''}" aria-pressed="${st.h.lv===i}">${LV[i]}</button>`).join('')}</div>`;
// câu chỉ nghe: một nút loa to là nhân vật chính, nghe chậm là nút phụ
const loa=z=>`<div class="play loa"><button class="to" data-a="say" data-z="${esc(z)}" aria-label="Nghe lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/><path d="M15 9a4.200 4.200 0 0 1 0 6M17.600 6.400a8 8 0 0 1 0 11.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button data-a="say" data-slow="1" data-z="${esc(z)}">Nghe chậm</button></div>`;
const ears=z=>`<div class="play"><button data-a="say" data-z="${esc(z)}">Nghe thường</button><button data-a="say" data-slow="1" data-z="${esc(z)}">Nghe chậm</button></div>`;
const box=(ph,num)=>num?`<input id="ans" type="text" inputmode="${num}" autocomplete="off" aria-label="Câu trả lời" placeholder="${ph}">`:`<textarea id="ans" rows="2" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời" placeholder="${ph}"></textarea>`;
const hero=(z,p,v='',to=76)=>{const n=[...z].filter(c=>HAN.test(c)).length||1;return `<div class="hero" style="--hs:${Math.max(36,Math.min(to,Math.floor(290/n)))}px">${rb(z,p)}${v?`<p class="vi">${v}</p>`:''}</div>`};
const tron=(z,p)=>{const n=[...z].filter(c=>HAN.test(c)).length||1,s=Math.max(36,Math.min(84,Math.floor(300/n)));return `<div class="hero tron" data-z="${esc(z)}" data-p="${esc(p)}" style="--hs:${s}px"><p class="zh" lang="zh-CN">${esc(z)}</p></div><div class="play"><button data-a="hien">Quên rồi, hiện cách đọc</button></div>`};
// hiện pinyin và Hán Việt cho chữ trơn
const hien=(e=document)=>{const h=e.querySelector('.tron');if(!h)return;h.className='hero';h.innerHTML=rb(h.dataset.z,h.dataset.p);e.querySelector('[data-a=hien]')?.parentNode.remove()};
const laTu=q=>mcX(q).k!=='p';
const check=`<div class="row" style="margin-top:12px"><button class="go" data-a="check">Chấm</button><button class="txt" data-a="giveup">Không biết, xem đáp án</button></div>`;
const PH='Gõ chữ Hán hoặc pinyin';
function said(a,lv){return `<div class="said">${lv===3?'<p class="dim">Chỉ nghe. Mức này không hiện chữ.</p>':lv===1?rb(a.z,a.p):`<p class="zh" lang="zh-CN">${esc(a.z)}</p>`}${lv===1?`<p class="vi">${esc(a.v)}</p>`:''}${ears(a.z)}</div>`}
/* từ nào xuất hiện lần đầu ở mẫu câu hay hội thoại nào thì dạy ngay trước đó. Chỉ tính là đã biết: từ mới, từ trong mẫu câu */
const ITW={};for(const d of days)for(const x of d.items)if(x.k==='w')ITW[x.z]=x.v;for(const l of DATA.bm.l)for(const x of l.x)ITW[x.z]??=x.v;
const wd=([w,p])=>{const v=DATA.tu[w]||ITW[w],q={'不':'bù','一':'yī'}[w]||p;return {z:w,p:/^[A-ZĐ]/.test(DATA.tu[w]||'')?q[0].toUpperCase()+q.slice(1):q,v:v[0].toUpperCase()+v.slice(1)}};
const wordsOf=(L,known=new Set())=>{const r=[],s=new Set(known);for(const x of L)for(const a of x.w)if(HAN.test(a[0])&&!s.has(a[0])){s.add(a[0]);r.push(wd(a))}return r};
const NC=n=>Math.max(Math.ceil(words(n).length/4),Math.ceil(days[n].pats.length/2)); // số cụm trong ngày
const patAt=(g,N,P)=>Math.round((g+1)*P/N); // hết cụm g thì đã học bao nhiêu mẫu câu
let NW;function newW(){if(NW)return NW;NW={p:{},d:{},cu:{}};let K=new Set();const A=new Set(); // cu: từ mới mà thật ra đã gặp trước đó
  for(let n=0;n<=6;n++){if(n<2)K=new Set();const W=words(n),P=days[n].pats,N=NC(n);let pi=0;
    for(let g=0;g<N;g++){W.slice(g*4,g*4+4).forEach(x=>{if(A.has(x.z))NW.cu[x.id]=1;K.add(x.z);A.add(x.z)});for(const e=patAt(g,N,P.length);pi<e;pi++){const r=NW.p[n+'_'+pi]=wordsOf(P[pi].s,K);r.forEach(x=>K.add(x.z));P[pi].s.forEach(x=>x.w.forEach(w=>A.add(w[0])))}}
    days[n].dlgs.forEach((g,i)=>{NW.d[n+'_'+i]=wordsOf(g.x.flat().flatMap(a=>[a,a.u]),K);g.x.flat().forEach(a=>[...a.w,...a.u.w].forEach(w=>A.add(w[0])))});if(!n)DAP.forEach(x=>x.w.forEach(w=>A.add(w[0])))}
  return NW}
const wl=L=>`<div class="list wl">${L.map(x=>`<button data-a="say" data-z="${esc(x.z)}">${rb(x.z,x.p)}<span>${esc(x.v)}</span></button>`).join('')}</div>`;
const mcX=q=>q.x||ITEM[q.mid];
// câu ví dụ cho từ: câu viết riêng, không có thì câu ngắn nhất trong bài có từ đó
const EXC={};
function exOf(x){if(x.id in EXC)return EXC[x.id];const d0=ITEM[x.id].d,D=[d0,...[1,2,3,4,5,6].filter(k=>k!==d0)];let r=DATA.ex[x.z];
  for(const k of D){if(r)break;const L=[...days[k].pats.flatMap(p=>p.s),...days[k].dlgs.flatMap(g=>g.x.flat()).flatMap(a=>[a,a.u])];r=L.filter(a=>a.z.includes(x.z)&&a.z.length>x.z.length+1).sort((a,b)=>a.z.length-b.z.length)[0]}
  return EXC[x.id]=r||null}
// dạy cách nghe, hiện một lần trước dạng bài đó
const hl=a=>`<div class="list ex">${a.map(([z,p,v])=>line({z,p,v})).join('')}</div>`;
function HOW({h,q}){const K='<p class="kind">Học cách nghe trước</p>';
  if(h==='price')return K+'<h2>Nghe giá tiền</h2><p>块 là tệ. Số đứng sau 块 là hào. Sau 百 hoặc 千 mà chỉ còn một số lẻ, số đó thuộc hàng ngay dưới.</p>'+hl([['一二三四五','yī èr sān sì wǔ','1 2 3 4 5'],['六七八九十','liù qī bā jiǔ shí','6 7 8 9 10'],['二十八块五','èrshíbā kuài wǔ','28,5 tệ'],['两百块','liǎngbǎi kuài','200 tệ. Số 2 trước 百, 块 hay đọc là liǎng'],['一百五','yìbǎi wǔ','150: 5 là 5 chục'],['一百零五块','yìbǎi líng wǔ kuài','105 tệ: có 零 mới là lẻ 5'],['三千四','sānqiān sì','3.400: 4 là 4 trăm']]);
  if(h==='time')return K+'<h2>Nghe giờ</h2><p>点 là giờ. 半 là rưỡi, 一刻 là 15 phút. 差 là còn thiếu: nói số phút thiếu trước, giờ sau.</p>'+hl([['两点','liǎng diǎn','2:00'],['八点半','bā diǎn bàn','8:30'],['八点一刻','bā diǎn yí kè','8:15'],['八点三刻','bā diǎn sān kè','8:45'],['差五分八点','chà wǔ fēn bā diǎn','7:55, tức 8 giờ kém 5']]);
  if(h==='room')return K+'<h2>Nghe số phòng, số điện thoại</h2><p>Đọc từng số một. Số 1 đọc là yāo cho khỏi lẫn với số 7 (qī).</p>'+hl([['幺','yāo','1'],['零','líng','0'],['幺二零八','yāo èr líng bā','1208'],['八幺五','bā yāo wǔ','815']]);
  if(h==='tone')return K+'<h2>Bốn thanh</h2><p>Bấm nghe lần lượt vài vòng, đọc theo cho ra khác biệt.</p>'+hl([['妈','mā','Thanh 1: cao và ngang, kéo đều'],['麻','má','Thanh 2: đi lên, gần giống dấu sắc'],['马','mǎ','Thanh 3: xuống thấp, gần giống dấu hỏi'],['骂','mà','Thanh 4: rơi mạnh và dứt khoát']]);
  return K+`<h2>Phân biệt: ${q.g}</h2><p>${TG[pairTag(q)]?.[1]||''}</p>`+hl(q.o)}
const pairTag=q=>({'Thanh điệu':'tone','Số hay lẫn':q.o[0][0]==='十二'?'12-20':'num','Cốc hay chai':'bp-coc'}[q.g]||q.g);
function ask(q){const lv=S.exam?0:st.h.lv;
  switch(q.t){
  case 'teach':{const x=q.x,e=x.k==='w'&&exOf(x);return `<p class="kind">${q.lab||'Học từ mới'}</p>${hero(x.z,x.p,x.v)}${x.n?`<p class="why">${x.n}</p>`:''}<div class="nut">${ears(x.z)}${recBox(x.z)}</div>${x.k==='c'?`<h3 style="margin-top:18px">Từng từ</h3>${wl(wordsOf([x]))}`:''}${e?`<h3 style="margin-top:18px">Trong câu</h3><div class="list ex">${line(e)}</div>`:''}<button class="go" data-a="next">Tiếp</button>`}
  case 'pat':{const p=q.p;return `<p class="kind">${q.lab||'Học mẫu câu mới'}</p>${hero(p.t.z,p.t.p,p.t.v,40)}<p class="why">${p.n}</p><h3 style="margin-top:20px">Thay chỗ trống, được ${p.s.length} câu</h3><p class="dim">Bấm từng câu để nghe, đọc theo.</p><div class="list ex">${p.s.map(line).join('')}</div>${recBox(p.s[0].z)}<button class="go" data-a="next">Đã hiểu, luyện thôi</button>`}
  case 'ct':{const c=q.c;return `<p class="kind">${q.lab}</p>${hero(c[1],c[2],c[3],40)}<p class="why">${c[4]}</p><h3 style="margin-top:20px">Trong đoạn sắp nghe</h3><p class="dim">Bấm từng câu để nghe, đọc theo.</p><div class="list ex">${q.v.map(line).join('')}</div>${q.them.length?`<h3 style="margin-top:20px">Câu khác cùng khuôn</h3><div class="list ex">${q.them.map(line).join('')}</div>`:''}<button class="go" data-a="next">Đã hiểu, luyện thôi</button>`}
  case 'voc':return `<p class="kind">${q.lab}</p><h2 style="margin-top:10px">Học ${q.L.length} từ này trước</h2><p class="dim">Bấm từng từ để nghe, đọc theo. ${q.nd?'Đoạn sắp nghe có những từ này.':'Mẫu câu sắp học dùng mấy từ này.'}</p>${wl(q.L)}<button class="go" data-a="next">Thuộc mặt rồi, tiếp</button>`;
  case 'mc':{const x=mcX(q);return `<p class="kind">${q.lab||'Nghĩa là gì?'}</p>${laTu(q)?tron(x.z,x.p):hero(x.z,x.p)+ears(x.z)}<div class="two one mc">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${o}</button>`).join('')}</div>`}
  case 'dap':{q.o??=shuf([q.r,...q.x.no]);q.k=q.o.indexOf(q.r);return `<p class="kind">${q.lab}</p>${said(q.x,lv)}<div class="two one mc dap">${q.o.map((id,i)=>`<button data-a="opt" data-i="${i}">${rb(ITEM[id].z,ITEM[id].p,'zc')}</button>`).join('')}</div>${lvBar()}`}
  case 'noi':return `<p class="kind">${q.lab}</p>${said(q.x,lv)}<p class="q">Đáp: ${lc(ITEM[q.id].v)}</p>${box(PH)}${check}${lvBar()}`;
  case 'how':return HOW(q)+'<button class="go" data-a="next">Đã hiểu, nghe thử</button>';
  case 'say':{const x=ITEM[q.id];return `<p class="kind">${q.lab||(x.k==='w'?'Từ này nói sao?':'Nói câu này bằng tiếng Trung')}</p><p class="q">${x.v}</p>${lv?strip(x,lv)+(lv<3?ears(x.z):''):''}${box(PH)}${check}${lv?lvBar():''}`}
  case 'u':{const x=ITEM[q.id];return `${S.past?.length?'':`<p class="kind">${x.b}</p>`}${S.exam||S.rl||S.rd===3?said(x.said,3):S.rd===2?said(x.said,2):lvBar()+said(x.said,lv)}<p class="q">${x.q}</p>${box(PH)}${check}`}
  case 'dict':return `<p class="kind">Nghe rồi chép lại nguyên câu</p>${lvBar()}${loa(q.it.z)}${lv===1?`<p class="vi">${q.it.v}</p>`:''}${lv&&lv<3?strip(q.it,lv):''}${box(PH)}${check}`;
  case 'price':return `<p class="kind">Nghe giá, gõ số tiền</p>${loa(q.z)}${box('Ví dụ 28.5','decimal')}${check}`;
  case 'time':return `<p class="kind">Nghe giờ, gõ giờ và phút</p>${loa(q.z)}${box('Ví dụ 8:30 hoặc 830','text')}${check}`;
  case 'room':return `<p class="kind">Nghe số phòng hoặc số đuôi. Số 1 đọc là yāo.</p>${loa(q.z)}${box('Ví dụ 1208','numeric')}${check}`;
  case 'pair':return `<p class="kind">${q.g}: bạn nghe thấy cái nào?</p>${loa(q.z)}<div class="two">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${rb(o[0],o[1])}${o[2]||''}</button>`).join('')}</div>`;
  case 'mean':return `<p class="kind">${q.lab||'Người ta vừa nói gì?'}</p>${q.chu?rb(q.z,q.p):''}${(q.chu?ears:loa)(q.z)}<div class="two one">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${o}</button>`).join('')}</div>`;
  case 'tone':return `<p class="kind">Thanh mấy?</p><p class="q">${G.plain(q.p)}</p>${loa(q.z)}<div class="two">${['1 ngang cao','2 đi lên','3 xuống thấp','4 giáng mạnh'].map((o,i)=>`<button data-a="opt" data-i="${i}" style="min-height:72px">${o}</button>`).join('')}</div>`;
  }}
const autoplay=q=>{const z=q.t==='u'?ITEM[q.id].said.z:q.t==='dict'?q.it.z:q.t==='say'?(S.exam?null:ITEM[q.id].z):q.t==='teach'?q.x.z:q.t==='mc'?(laTu(q)?null:mcX(q).z):q.t==='mat'||q.t==='bo'?null:q.t==='how'||q.t==='voc'?null:q.t==='bt'||q.t==='read'?ITEM[q.id].z:q.t==='tap'&&q.lv===1?ITEM[q.id].z:q.t==='pat'?q.p.s[0].z:q.z;if(z)speak(z)};
// câu trả lời số gõ kiểu nào cũng nhận: 20, 3.400, 二十块, cả câu 一共二十块, ershi kuai. docSo đổi hết về chuỗi chữ Hán chỉ số
const SYSO={ling:'零',yi:'一',er:'二',liang:'两',san:'三',si:'四',wu:'五',liu:'六',qi:'七',ba:'八',jiu:'九',shi:'十',bai:'百',qian:'千',yao:'幺',kuai:'块',yuan:'块',mao:'毛',dian:'点',ban:'半',ke:'刻',cha:'差',fen:'分'},CS='零一二三四五六七八九';
function docSo(raw,q){let r=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/(\d)\s*(?:kuai|元|圆)\s*(?=\d)/g,'$1块');
  if(q.t==='price')r=r.replace(/一共|一点|yi\s*gong|pian\s*yi|yi\s*dian/g,' ');
  if(q.t==='time')r=r.replace(/hang\s*ban/g,' ');
  return G.toks(r,q.t==='room').map(x=>x.c?({元:'块',圆:'块',角:'毛',俩:'两',〇:'零',钟:''}[x.c]??(/[零一二两三四五六七八九十百千幺块毛点半刻差分]/.test(x.c)?x.c:' ')):q.t==='room'&&x.s[0]==='shi'?' ':SYSO[x.s[0]]||' ').join('')}
function hanSo(s){ // 三百八 = 380, 三百零八 = 308
  if(!s||/[^零一二两三四五六七八九十百千]/.test(s))return NaN;const d=c=>c==='两'?2:CS.indexOf(c);
  if(!/[十百千]/.test(s))return +[...s].map(d).join('');
  let t=0,c=0,u=0,z=0;for(const x of s){const k={十:10,百:100,千:1000}[x];if(k){t+=(c||1)*k;c=0;u=k;z=0}else if(x==='零')z=1;else c=d(x)}
  return t+(c&&u>=100&&!z?c*u/10:c)}
function giaHan(s){const m=s.trim().match(/^([^块毛\s]+)(?:块(?:([^块毛\s]{1,2})毛?)?)?$/);if(!m)return NaN;const h=m[2]?m[2]==='半'?.5:m[2].length===1?hanSo(m[2])/10:NaN:0;return hanSo(m[1])+h}
function gioHan(s){s=s.replace(/\s/g,'');const g=h=>hanSo(h),p=x=>!x?0:x==='半'?30:/刻$/.test(x)?15*hanSo(x.slice(0,-1)):hanSo(x.replace(/分$/,'').replace(/^零(?=.)/,''));
  let m=s.match(/^差(.+?[分刻])(.+)点$/);if(m)return [g(m[2])-1,60-p(m[1])];m=s.match(/^(.+)点差(.+)$/);if(m)return [g(m[1])-1,60-p(m[2])];
  m=s.match(/^(.+)点(.*)$/);return m?[g(m[1]),p(m[2])]:null}
function giaTri(raw){ // số tiền người học gõ, để so và để chỉ đúng chỗ nhầm
  const r=raw.trim();if(/\d/.test(r)&&(/\d[.,]\d/.test(r)||!/[\u4e00-\u9fff]/.test(r))){const t=r.replace(/[^\d.,]/g,'').replace(/[.,]+$/,'');return /^\d{1,3}([.,]\d{3})+$/.test(t)?+t.replace(/[.,]/g,''):parseFloat(t.replace(',','.'))}
  return giaHan(docSo(r,{t:'price'}))}
function parseNum(r,q){r=r.trim().toLowerCase();const han=/[\u4e00-\u9fff]/.test(r);
  // 吧 gõ bằng pinyin là ba, trùng âm với 八
  const thu=f=>f(r)||/吧/.test(q.z||'')&&/\s*ba\W*$/.test(r)&&f(r.replace(/\s*ba\W*$/,''));
  if(q.t==='price')return !!thu(t=>Math.abs(giaTri(t)-q.v)<.001||Math.abs(giaHan(docSo(t,q))-q.v)<.001);
  if(q.t==='room')return !han&&r.replace(/\D/g,'')===q.v||docSo(r,q).replace(/\s/g,'').replace(/[幺一]/g,'1').replace(/[零二两三四五六七八九]/g,c=>c==='两'?2:CS.indexOf(c))===q.v;
  const dung=(h,m)=>h%12===q.h%12&&m===q.m,x=gioHan(docSo(r,q));if(x&&dung(x[0]+12,x[1]))return true;if(han)return false;
  const v=r.normalize('NFD').replace(/[\u0300-\u036f]/g,'');let m=v.match(/^(\d{1,2})\s*(?:gio|h)?\s*kem\s*(\d{1,2})/);if(m)return dung(+m[1]+11,60-m[2]);
  m=v.match(/^(\d{1,2})\s*(?:gio|h)?\s*ruoi/);if(m)return dung(+m[1],30);
  m=r.match(/^(\d{1,2})\s*[:h.,giờ\s-]+\s*(\d{1,2})?/)||r.match(/^(\d{1,2})(\d{2})$/)||r.match(/^(\d{1,2})()$/);return !!m&&dung(+m[1],+(m[2]||0))}
function grade(raw){const q=S.q;let r,x;
  if(q.t==='say'||q.t==='dict'||q.t==='noi'){x=q.t==='dict'?q.it:ITEM[q.id];r=G.sentence(raw,{z:x.z,a:q.t==='dict'?[]:[...(x.a||[]),...(q.x?.a||[]),...(st.x[q.id]||[])],n:x.n})}
  else if(q.t==='u'){x=ITEM[q.id];r=G.reply(raw,{z:x.z,a:[...x.a,...(st.x[q.id]||[])],k:x.ks})}
  else{const ok=parseNum(raw,q);x={z:q.z,p:q.p,v:q.vi};
    const n=q.t==='price'?giaTri(raw):0,c1220=q.v===12&&n===20||q.v===20&&n===12;const tg=c1220?'12-20':q.t==='room'?'num':q.t;r=ok?{s:1,tags:[],m:''}:{s:0,tags:[tg],m:tg==='price'&&!/[百千]/.test(q.z)?(q.v%1?'Số đứng sau 块 là hào: 五块三 = 5,3 tệ.':'Nghe lại con số đứng trước 块.'):TG[tg][1]}}
  finish(r,x,raw)}
function finish(r,x,raw){const q=S.q;S.res={r,x,raw};
  if(q.id&&ITEM[q.id]){const cu=st.s[q.id]?.[0]??-1;mark(q.id,r.s);if(r.s===1&&NHE.includes(q.t)){const o=st.s[q.id],b=Math.max(cu,Math.min(2,o[0]));o[0]=b;o[1]=NOW()+GAP[Math.min(2,b)]}if(r.s<1)(S.sai??={})[q.id]=1;else if(!q.vt&&S.sai)delete S.sai[q.id];const m=day(S.day).miss??={}; // câu sai trong ngày, chỉ gạch đi khi đúng ở ca tối
    if(r.s<1)m[q.id]=(m[q.id]||0)+1;else if(S.part===7)m[q.id]=0}
  if(r.s<1)note(r.tags,(raw?raw+' → ':'')+x.z);
  if(!S.exam&&!S.rl&&['say','dict','u','noi'].includes(q.t)&&!S.peek)level(r.s);S.peek=false;
  S.sum+=r.s;S.cnt++;S.log.push([q,r.s,r.tags,raw]);
  if(r.s<1&&!S.exam&&S.again&&!['pair','du'].includes(q.t))S.again(goc(q),r.s);
  save();showRes();veTien()}
function showRes(){const {r,x,raw}=S.res,q=S.q,c=r.s===1?'s1':r.s?'s5':'s0',h=r.s===1?pick(['Đúng','Chuẩn','Đúng, qua câu sau']):r.s?'Nửa điểm':'Sai';
  document.querySelectorAll('[data-a=check],[data-a=giveup],.lv button').forEach(b=>b.disabled=true);const a=$('#ans');if(a){a.readOnly=true;a.blur()}
  const n=r.s<1&&x.n&&!r.m.includes(x.n.slice(0,12))&&!['12-20','yi','duzi','bp-coc','chi'].includes(r.tags[0])?' '+x.n.split(/(?<=[.:]) /)[0].replace(/:$/,'.'):'';
  const el=document.createElement('div');el.className='res '+c;el.innerHTML=`<h3>${h}</h3>${r.m||n?`<p class="why">${esc(r.m)}${n}</p>`:''}${raw&&r.s<1?`<p class="you">Bạn: ${esc(raw)}</p>`:''}
  ${rb(x.z,x.p)}<p class="vi">${esc(x.v)}</p>${['pair','tone','mean','mc','dap'].includes(q.t)?(['mean','mc','dap'].includes(q.t)?ears(x.z):q.t==='pair'?`<div class="play">${q.o.map(o=>`<button data-a="say" data-z="${o[0]}">Nghe ${o[1]}</button>`).join('')}</div>`:''):LISTEN.includes(q.t)||q.t==='read'?ears(x.z):`<div class="nut">${ears(x.z)}${recBox(x.z)}</div>`}
  ${r.s<1&&q.id&&raw&&ITEM[q.id]&&q.t!=='dict'&&!q.vt&&!S.exam?`<button class="txt" data-a="mineok">Câu của tôi cũng đúng, tính điểm</button>`:''}<button class="go" data-a="next">Tiếp</button>`;
  document.querySelectorAll('#q>.tip,#q>.chips,#q>.row,#q>.lv,#q>.play').forEach(e=>e.hidden=true);
  const nghe=q.t==='u'?ITEM[q.id].said:['dap','noi'].includes(q.t)?q.x:null,o=nghe&&$('#q>.said:not(.past)');if(o)o.outerHTML=said(nghe,1); // trả lời xong thì mở câu người kia nói
  $('#q').append(el);el.scrollIntoView({block:'start',behavior:'smooth'})}
VIEWS={home,lesson:()=>{const p=S.slot||S.part;return `<div class="lesson"><div class="row"><span class="nav2"><button data-a="quit">Nghỉ</button>${S.exam?'':`<button data-a="back" aria-label="Quay lại câu trước" ${S.hist?.length?'':'disabled'}>‹ Trước</button>`}</span><b id="cnt">${tien()[0]}</b><span class="dim" id="clock">${S.exam?'':clock(secs(S.day,p))}</span></div><div class="bar tien"><i style="width:${tien()[1]}%"></i></div></div><div id="q"></div>`}};
/* chữ và % cho thanh tiến độ. xong: câu đang hiện đã trả lời */
function tien(xong){const d=xong?1:0,pc=(x,n)=>n?Math.max(0,Math.min(100,x/n*100)):0;if(S.exam)return [`Câu ${Math.min(S.i,S.n)}/${S.n}`,pc(S.i-1+d,S.n)];if(S.tien)return S.tien(d);
  const t=S.left?.();if(!t){const p=S.slot||S.part;return [S.cnt+' câu',pc(secs(S.day,p),goal(S.day,p)*60)]}const m=t.match(/(\d+)\/(\d+)$/),c=t.match(/^còn (\d+)$/);return [t,m?pc(m[1]-1+d,+m[2]):c?pc(S.cnt,S.cnt+ +c[1]-d):0]}
const veTien=()=>{const e=$('.tien i');if(e)e.style.width=tien(1)[1]+'%'};
var VIEWS;
/* xem lại câu trước: giữ nguyên trang đã qua, chỉ để đọc và nghe, không chấm lại. S.rv: vị trí đang xem, null là đang ở câu hiện tại */
const HOC=['bo','teach','pat','ct','voc','bt','info'],daHoc=L=>L.filter(q=>HOC.includes(q.t)).map(q=>({q}));
const lay=e=>{const d=document.createElement('div');d.append(...e.childNodes);return d};
function recFix(e){e.querySelectorAll('.rec').forEach(x=>{const co=clip?.z===x.dataset.z,b=x.querySelector('[data-a=rec]');b.textContent=co?'Ghi lại':'Ghi âm';b.className='';x.querySelectorAll('[data-a=mine],[data-a=ab]').forEach(y=>y.disabled=!co)})}
function back(){const H=S?.hist||[],i=(S?.rv??H.length)-1;if(i<0)return;
  if(S.rv==null){S.live={d:lay(S.fin?app:$('#q')),y:scrollY,at:performance.now(),v:view,c:app.className};if(S.fin){view={n:'lesson'};render()}}
  review(i)}
function review(i){hush();rec?.stop();const H=S.hist,h=H[i],k=H.length-i;S.rv=i;
  if(!h.d){h.d=document.createElement('div');h.d.innerHTML=ask(h.q)}
  h.d.querySelectorAll('[data-a=next],[data-a=check],[data-a=giveup],[data-a=mineok],[data-a=imeok],[data-a=imeno],.lv,.tick').forEach(e=>e.remove());
  hien(h.d);h.d.querySelectorAll('button').forEach(b=>{if(!['say','rec','mine','ab'].includes(b.dataset.a))b.disabled=true});h.d.querySelectorAll('input,textarea').forEach(e=>e.readOnly=true);recFix(h.d);
  const q=$('#q');q.replaceChildren(h.d);q.insertAdjacentHTML('afterbegin','<p class="note">Đang xem lại, không tính điểm.</p>');
  q.insertAdjacentHTML('beforeend',`<p class="row eq xl">${k>1?'<button data-a="fwd">Câu sau ›</button>':''}<button class="go" data-a="live">${S.fin?'Xong, về trang kết quả':'Về câu đang học'}</button></p>`);
  $('[data-a=back]').disabled=!i;$('#cnt').textContent=S.fin?`${i+1}/${H.length}`:`lùi ${k}`;scrollTo(0,0);autoplay(h.q)}
function live(){if(S?.rv==null)return;hush();rec?.stop();const l=S.live;S.rv=S.live=null;recFix(l.d);
  if(S.fin){view=l.v;app.className=l.c;$('#tabs').hidden=true;app.replaceChildren(...l.d.childNodes);return scrollTo(0,l.y)}
  if(S.wait){S.wait=0;return next()}
  if(S.q.t0)S.q.t0+=performance.now()-l.at;$('#q').replaceChildren(...l.d.childNodes);$('[data-a=back]').disabled=!S.hist.length;$('#cnt').textContent=tien()[0];scrollTo(0,l.y)}
function next(){if(S.rv!=null){S.wait=1;return}hush();S.hist??=[];if(S.q&&!S.exam&&!S.q.game&&$('#q'))S.hist.push({q:S.q,d:lay($('#q'))});S.q=lay1();S.res=null;
  if(!S.q){S.end();if(S.hist.length&&!S.exam){S.fin=1;const e=[...app.querySelectorAll('.row.eq')].pop();e?.insertAdjacentHTML('beforebegin','<p><button data-a="back">‹ Xem lại các câu vừa học</button></p>')}return}S.i++;render();draw();if(S.q.t==='cap'||S.q.t==='dua')$('[data-a=back]').disabled=true;scrollTo(0,0);{const m=$('#q .sim');if(m&&S.q.t==='tap'&&m.getBoundingClientRect().bottom>innerHeight)$('#q .kind').textContent+='. Kéo xuống để thấy hết màn hình.'}S.q.t0=performance.now();if(!TOUCH)$('#ime')?.focus();if(S.past?.length)$('.said:not(.past)')?.scrollIntoView({block:'start'});autoplay(S.q);
  // mở sẵn ô gõ; điện thoại thì chừa hội thoại và chép câu ra, bàn phím sẽ che mất đề
  const a=$('#ans');if(a&&(!TOUCH||S.q.t==='say'||S.q.t==='noi')){if(TOUCH)visualViewport?.addEventListener('resize',()=>[80,400].forEach(t=>setTimeout(keepQ,t)),{once:true});a.focus({preventScroll:!TOUCH})}}
// bàn phím iPhone hiện lên hay cuộn mất đề: kéo về đầu, chỉ cuộn vừa đủ để thấy ô gõ
function keepQ(){const a=$('#ans');if(!a||document.activeElement!==a)return;const b=a.getBoundingClientRect().bottom+scrollY;scrollTo(0,Math.max(0,b+12-visualViewport.height))}
const TOUCH=matchMedia('(pointer:coarse)').matches;
function draw(){const v=$('#ans')?.value;$('#q').innerHTML=ask(S.q);if(v&&$('#ans'))$('#ans').value=v}
function open(o){clip=null;S={i:0,sum:0,cnt:0,log:[],...o};run={day:S.day,part:S.slot||S.part};last=NOW();view={n:'lesson'};next()}

/* ---------- phần 1 ---------- */
function part1(n){const q=queue(n);if(!q.length)return finishPart(n,1,'Không có câu nào tới hạn. Qua phần sau luôn.');
  open({day:n,part:1,next:()=>q.shift(),left:()=>`còn ${q.length+1}`,again:(x,s)=>q.splice(Math.min(q.length,s?8:3),0,{t:x.t,...(x.id?{id:x.id}:gen(x.t,n))}),
    end(){finishPart(n,1,`Hết câu tới hạn: đúng ${S.sum}/${S.cnt} điểm.`)}})}
/* ---------- phần 2 ---------- */
// mỗi cụm: học từ → nhận mặt → học mẫu câu → nói thử một câu → gọi lại từ cụm này trộn với câu cụm trước
/* nhóm chữ cùng bộ: sau mỗi cụm từ mới, lấy một bộ mà từ vừa học góp thêm chữ và đã có từ 3 chữ trở lên. Chỉ dùng chữ trong từ đã dạy */
let BOC;function boCua(n,g){if(!BOC){BOC={};let ds=[],tr={};
  for(let m=0;m<=6;m++){if(m<2){ds=[];tr={}}const W=words(m),P=days[m].pats,N=NC(m);let pi=0;
    for(let h=0;h<N;h++){const moi=W.slice(h*4,h*4+4).map(x=>({z:x.z,p:x.p,v:x.v}));for(const e=patAt(h,N,P.length);pi<e;pi++)moi.push(...newW().p[m+'_'+pi]);
      const cu=ds;ds=[...moi,...ds.filter(x=>!moi.some(y=>y.z===x.z))];let best=null;
      for(const [b,t,c] of BO.l){const ra=[],ten=new Set();for(const x of ds){const k=[...x.z].find(k=>c.includes(k)&&!ten.has(k));if(k&&!ra.some(y=>y.x===x)){ten.add(k);ra.push({c:k,x,a:BO.a[k]})}}
        const them=ra.filter(y=>moi.includes(y.x)&&!(tr[b]||[]).includes(y.c)).length;if(ra.length<3||them<(tr[b]?2:1))continue; // bộ đã xem thì đợi thêm 2 chữ mới nhắc lại
        const d=(tr[b]?0:10)+them*2+Math.min(ra.length,5);if(!best||d>best.d)best={d,b,t,L:ra.slice(0,5)}}
      if(best){BOC[m+'_'+h]=best;(tr[best.b]??=[]).push(...best.L.map(y=>y.c))}}}}
  return BOC[n+'_'+g]}
const sKey=x=>x.t+':'+(x.t==='bo'?x.g:x.t==='voc'?x.L[0].z:x.t==='mc'?x.mid||'='+x.x.z:x.id||x.x?.id||x.p.t.z);
function steps(n){const W=words(n),P=days[n].pats,N=NC(n),r=[];let pi=0,back=[];
  const mc=(id,L,lab)=>{const v=ITEM[id].v,o=shuf([v,...shuf([...new Set(L.map(y=>y.v))].filter(y=>y!==v)).slice(0,2)]);return {t:'mc',mid:id,o,k:o.indexOf(v),lab}};
  const mw=(x,L,o0,g)=>{const o=shuf([x.v,...shuf([...new Set(L.map(y=>y.v))].filter(v=>v!==x.v)).concat(o0.filter(v=>v!==x.v&&!L.some(y=>y.v===v))).slice(0,2)]);return {t:'mc',x,o,k:o.indexOf(x.v),g}};
  const spare=W.map(x=>x.v);
  for(let g=0;g<N;g++){const c=W.slice(g*4,g*4+4),u=`Cụm ${g+1}/${N}. `,pool=c.length>2?c:W.slice(-4);
    c.forEach((x,i)=>r.push({t:'teach',x,lab:`${u}Học từ mới ${i+1}/${c.length}`}));
    for(const x of [...c].reverse())r.push(mc(x.id,pool,u+'Nhận mặt chữ: nghĩa là gì?'));
    const later=[];
    for(const e=patAt(g,N,P.length);pi<e;pi++){const p=P[pi],V=newW().p[n+'_'+pi],pz=p.t.z;
      for(let i=0;i<V.length;){const left=V.length-i,L=V.slice(i,i+(left>6&&left<9?Math.ceil(left/2):6));i+=L.length;r.push({t:'voc',L,g:pz,lab:u+'Từ dùng trong mẫu câu sắp học'},...shuf(L).map(x=>({...mw(x,L,spare,pz),lab:u+'Nhận mặt chữ: nghĩa là gì?'})))}
      r.push({t:'pat',p,lab:u+'Học mẫu câu mới'},mc((p.s[1]||p.s[0]).id,p.s,u+'Câu này nghĩa là gì?'));
      r.push({t:'say',id:p.s[1].id,lab:u+'Dùng mẫu vừa học, nói câu này'});later.push(...p.s.filter((_,i)=>i!==1).map(s=>({t:'say',id:s.id})))}
    {const b=boCua(n,g);if(b)r.push({t:'bo',b:b.b,ten:b.t,L:b.L,g:n+'_'+g,lab:u+'Nhóm chữ cùng bộ'})}
    // gọi lại sau khi đã học thứ khác: từ của cụm này, câu của cụm trước, trộn lẫn
    r.push(...shuf([...c.map(x=>({t:'say',id:x.id})),...back]).map(x=>({...x,lab:u+(ITEM[x.id].k==='w'?'Nhớ lại: từ này nói sao?':'Nhớ lại mẫu cụm trước')})));back=later}
  r.push(...shuf(back).map(x=>({...x,lab:'Cụm cuối. Nhớ lại, nói câu này'})));
  return r}
// tiến độ đếm theo từng bước (sn). Bản cũ đếm theo số thứ tự (p2, p2b): quy đổi một lần
function osteps(n,old){const d=days[n],r=[],W=old?d.items:words(n),P=d.pats;let pi=0;const pat=()=>{r.push({t:'pat',p:P[pi]});for(const s of P[pi].s.slice(1))r.push({t:'say',id:s.id});r.push({t:'say',id:P[pi].s[0].id})};
  for(let i=0;i<W.length;i+=4){const g=W.slice(i,i+4);for(const x of g)r.push({t:'teach',x});for(const x of g)r.push({t:'say',id:x.id});for(let k=0;k<3&&pi<P.length;k++,pi++)pat()}
  for(;pi<P.length;pi++)pat();return r.map(sKey)}
function done2(n){const d=day(n);if(d.sn)return d.sn;const K=[];
  if(n===2||n===4){const a=d.p2?osteps(n,1).slice(0,d.p2):[];K.push(...a,...osteps(n).filter(k=>!a.includes(k)).slice(0,d.p2b||0))}else K.push(...osteps(n).slice(0,d.p2||0));
  d.sn={};for(const k of K){d.sn[k]=1;if(k.startsWith('say:'))d.sn['mc:'+k.slice(4)]=1}return d.sn}
const cumCua=x=>x.lab?.match(/^Cụm (\d+)\//)?.[1]||'cuối';
function part2(n){const D=done2(n),full=steps(n),all=full.filter(x=>!D[sKey(x)]&&!(x.g&&D['pat:'+x.g])),N=full.length,re=[];let i=0,on=false;if(!all.length)return drill(n);
  open({day:n,part:2,hist:daHoc(full.filter(x=>D[sKey(x)])),left:()=>`${Math.min(N-all.length+i+1,N)}/${N}`,tien(d){const g=cumCua(all[Math.min(i,all.length-1)]),L=full.filter(x=>cumCua(x)===g),con=all.slice(i+(on?d:0)).filter(x=>cumCua(x)===g).length;return [g==='cuối'?'Ôn cuối':`Cụm ${g}/${NC(n)}`,(L.length-con)/L.length*100]},
    again:(x,s)=>{if(!x.re)re.push({q:{...x,chips:null,re:1},at:S.i+(s?6:3)})},
    next(){if(on){D[sKey(all[i])]=1;i++;on=false;save()}const k=re.findIndex(y=>y.at<=S.i||i>=all.length);if(k>=0)return re.splice(k,1)[0].q;const q=all[i];on=!!q;return q&&{...q}},
    end(){save();finishPart(n,2,`Xong ${N} bước: đúng ${S.sum}/${S.cnt} điểm.`)}})}
function drill(n){const q=shuf(idsOf(n)).sort((a,b)=>(st.s[a]?.[0]??0)-(st.s[b]?.[0]??0)).map(say);open({day:n,part:2,hist:daHoc(steps(n)),left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:(x,s)=>q.splice(3,0,{t:'say',id:x.id}),end(){finishPart(n,2,'Đã luyện lại hết câu của ngày này.')}})}
/* ---------- phần 7, 8: gọi lại trong ngày ---------- */
// câu đã gặp hôm nay, yếu hỏi trước, trộn từ với mẫu với chữ Baidu Maps
const met=n=>shuf(Object.keys(st.s).filter(i=>ITEM[i]&&ITEM[i].d===n&&ITEM[i].k!=='u')).sort((a,b)=>st.s[a][0]-st.s[b][0]||st.s[b][4]-st.s[a][4]);
function recall(n,p,ids,none,msg){const q=ids.map(say).filter(Boolean);if(!q.length)return finishPart(n,p,none);
  open({day:n,part:p,left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:(x,s)=>q.splice(Math.min(q.length,s?6:3),0,{t:x.t,id:x.id}),end(){finishPart(n,p,`${msg}: đúng ${S.sum}/${S.cnt} điểm.`)}})}
const part7=n=>{const w=todayWrong(n).slice(0,60);recall(n,7,[...w,...met(n).filter(i=>!w.includes(i))].slice(0,60),'Hôm nay chưa học câu nào để ôn.','Xong. Ngủ đi, sáng mai gọi lại lần nữa')};
const part8=n=>recall(n,8,met(n).slice(0,40),'Chưa có gì để gọi lại. Học từ và mẫu câu mới trước đã.','Gọi lại xong');
/* ---------- phần 3 ---------- */
function part3(n){const seq=['mean','price','dict','mean','time','dict','pair','mean','price','dict','room'],back=[];let i=0,wait=null;
  open({day:n,part:3,again:q=>{if(q.t!=='dict'||!q.re)back.push({...q,chips:null,re:1,at:S.i+4})},next(){if(back[0]&&back[0].at<=S.i)return back.shift();if(wait){const q=wait;wait=null;return q}const k=seq[i++%seq.length];const q=gen(k,n),h=q.t==='pair'?'pair:'+q.g:['price','time','room','tone'].includes(k)?k:'';
    if(h&&!Object.values(st.d).some(d=>d.hw?.[h])){(day(n).hw??={})[h]=1;wait=q;return {t:'how',h,q}}return q},end(){}})}
/* ---------- tối 31/12: nghe và đáp nhanh ---------- */
// [câu người ta nói (cách từ), pinyin (cách từ), nghĩa, câu đáp, hai câu đáp lạc đề, cách đáp khác cũng đúng]
const DAP=[
 ['你 累 不 累 ？','nǐ lèi bu lèi','Bạn có mệt không?','我有点累。',['我不吃猪肉。','祝你生日快乐！'],['累','我累了','我很累','有点累']],
 ['新年 快乐 ！','xīnnián kuàilè','Chúc mừng năm mới!','祝你新年快乐！',['别着急。','我不抽烟。'],['新年快乐','你也新年快乐']],
 ['谢谢 你 ！','xièxie nǐ','Cảm ơn bạn!','别客气。',['我有点困。','因为堵车，所以我迟到了。'],['不客气','没事']],
 ['你 抽烟 吗 ？','nǐ chōuyān ma','Bạn có hút thuốc không?','我不抽烟。',['祝你一路平安！','我先洗澡，再睡觉。'],['不抽','不抽烟','我不抽']],
 ['你 想 吃饭 吗 ？','nǐ xiǎng chīfàn ma','Bạn có muốn ăn cơm không?','我有点饿。',['别迟到。','祝你一路平安！'],['我饿了','有点饿','想','我想吃饭']],
 ['你 喝酒 吗 ？','nǐ hējiǔ ma','Bạn có uống rượu không?','我不喝酒。',['我先换钱，再坐地铁。','别迟到。'],['不喝','不喝酒','我不喝']],
 ['今天 是 我 生日 。','jīntiān shì wǒ shēngrì','Hôm nay là sinh nhật tôi.','祝你生日快乐！',['我不吃辣。','因为太贵了，所以我不买。'],['生日快乐']],
 ['你 为什么 迟到 了 ？','nǐ wèishénme chídào le','Sao bạn đến muộn?','因为堵车，所以我迟到了。',['我不喝酒。','祝你身体健康！'],['因为堵车','堵车了','堵车']],
 ['你 吃 辣 吗 ？','nǐ chī là ma','Bạn có ăn cay không?','我不吃辣。',['我先休息，再出门。','别担心。'],['不吃','不吃辣','我不吃']],
 ['快 走 吧 ！','kuài zǒu ba','Đi nhanh lên nào!','别着急。',['祝你生日快乐！','我不吃猪肉。'],['不着急']],
 ['你 为什么 打车 ？','nǐ wèishénme dǎchē','Sao bạn lại gọi xe?','因为下雨，所以我打车。',['别客气。','祝你新年快乐！'],['因为下雨','下雨了','因为下雨了']],
 ['我 有点 担心 。','wǒ yǒudiǎn dānxīn','Tôi hơi lo.','别担心。',['我不抽烟。','我先换钱，再坐地铁。'],['不担心','不用担心']],
 ['你 现在 去 酒店 吗 ？','nǐ xiànzài qù jiǔdiàn ma','Giờ bạn tới khách sạn à?','我先吃饭，再去酒店。',['祝你新年快乐！','我不抽烟。'],['先吃饭再去酒店','我先吃饭']],
 ['我 明天 走 。','wǒ míngtiān zǒu','Mai tôi đi rồi.','祝你一路平安！',['我有点饿。','我不吃辣。'],['一路平安']],
 ['你 为什么 不 买 ？','nǐ wèishénme bù mǎi','Sao bạn không mua?','因为太贵了，所以我不买。',['别客气。','我有点渴。'],['因为太贵了','太贵了']],
 ['你 现在 睡觉 吗 ？','nǐ xiànzài shuìjiào ma','Giờ bạn ngủ à?','我先洗澡，再睡觉。',['因为下雨，所以我打车。','祝你身体健康！'],['先洗澡再睡觉','我先洗澡']],
].map(([z,p,v,r,no,a],i)=>{const Z=z.split(' '),P=p.split(' '),w=Z.slice(0,-1).map((c,k)=>[c,P[k]]),rid=z=>Object.values(ITEM).find(x=>x.d===0&&x.k==='p'&&x.z===z).id;
  return {i,z:Z.join(''),p:p[0].toUpperCase()+p.slice(1)+({'？':'?','！':'!','。':'.'})[Z.at(-1)],v,w,r:rid(r),no:no.map(rid),a}});
// mỗi cụm 4 câu: từ chưa học, mẫu câu chưa học → nghe rồi chọn câu đáp → nghe rồi tự đáp; cuối cùng trộn cả 16 câu
function ndSteps(){const D=done2(0),K=new Set(),r=[],dp=new Set();for(const x of steps(0))if(D[sKey(x)])(x.t==='teach'?[x.x]:x.t==='voc'?x.L:x.t==='pat'?x.p.s.flatMap(s=>s.w.map(w=>({z:w[0]}))):[]).forEach(y=>K.add(y.z));
  const key=(k,q)=>({...q,nk:k}),noi=(x,k,lab)=>key(k+x.i,{t:'noi',id:x.r,z:x.z,x,lab});
  for(let g=0;g<4;g++){const c=DAP.slice(g*4,g*4+4),u=`Cụm ${g+1}/4. `;
    for(const p of days[0].pats)if(!dp.has(p)&&!D['pat:'+p.t.z]&&c.some(x=>p.s.some(s=>s.id===x.r))){dp.add(p);const L=wordsOf(p.s,K);L.forEach(x=>K.add(x.z));if(L.length)r.push(key('w'+p.t.z,{t:'voc',L,lab:u+'Từ dùng trong mẫu câu sắp học'}));r.push(key('p'+p.t.z,{t:'pat',p,lab:u+'Học mẫu câu mới'}))}
    const L=wordsOf(c,K);L.forEach(x=>K.add(x.z));if(L.length)r.push(key('v'+g,{t:'voc',L,nd:1,lab:u+'Từ sẽ nghe thấy'}));
    c.forEach(x=>r.push(key('c'+x.i,{t:'dap',z:x.z,x,r:x.r,lab:u+'Người ta nói vậy, bạn đáp câu nào?'})));
    [...c].reverse().forEach(x=>r.push(noi(x,'n',u+'Nghe rồi tự đáp')))}
  [5,12,1,8,15,3,10,6,0,13,7,2,11,4,14,9].forEach(i=>r.push(noi(DAP[i],'z','Lượt cuối, trộn cả 16 câu')));return r}
function partND(){const d=day(0);let D=d.nd??={},full=ndSteps(),all=full.filter(x=>!D[x.nk]);if(!all.length){D=d.nd={};all=full}
  const N=full.length,re=[];let i=0,on=false;
  open({day:0,part:'nd',hist:daHoc(full.filter(x=>D[x.nk])),left:()=>`${Math.min(N-all.length+i+1,N)}/${N}`,again:x=>{if(!x.re)re.push({q:{...x,o:null,re:1},at:S.i+4})},
    next(){if(on){D[all[i].nk]=1;i++;on=false;save()}const k=re.findIndex(y=>y.at<=S.i||i>=all.length);if(k>=0)return re.splice(k,1)[0].q;const q=all[i];on=!!q;return q&&{...q}},
    end(){save();finishPart(0,'nd',`Đáp được ${S.sum}/${S.cnt} điểm.`)}})}
/* ---------- phần 4 ---------- */
VIEWS.dlgs=()=>{const n=view.day;return `<div class="lesson"><div class="row"><button data-a="tab" data-k="home">Về</button><b>${secs(n,4)/60|0}/${goal(n,4)} phút</b><span></span></div></div><section><h2>Chọn tình huống</h2><p class="dim">Học từ mới và cấu trúc câu, nghe bài mẫu, rồi đáp 3 lượt: có gợi ý, chỉ chữ Hán, chỉ nghe. Có chỗ sẽ khác bài mẫu. Câu hỏi hai ý phải đáp đủ hai.</p><div class="legs">${days[n].dlgs.map((g,i)=>{const b=day(n).dl?.[i];return `<button data-a="dlg" data-i="${i}"><b>${g.t}</b><em>${b!=null?`${Math.round(b*100)}%, ${day(n).dr?.[i]||1}/3 lượt`:''}</em><span>${g.b}</span></button>${heard(n,i)?`<div class="xem"><button data-a="xem" data-i="${i}" aria-label="Xem lại cả đoạn: ${g.t}">Xem lại cả đoạn</button><button data-a="hoc" data-i="${i}" aria-label="Học từ, cấu trúc: ${g.t}">Học từ, cấu trúc</button></div>`:''}`}).join('')}</div>${days[n].dlgs.every((_,i)=>day(n).dl?.[i]!=null)?`<p><button class="go" data-a="done4">Xong phần này</button></p>`:''}</section>`};
/* học trước khi vào hội thoại: từ chưa gặp (từng nhóm 5, nhận mặt ngay), rồi 2-3 cấu trúc câu có trong đoạn, mỗi cấu trúc xếp lại một câu */
const ctDa=(n,i)=>{const r=new Set();for(const k in st.d)for(const x in st.d[k].hk||{}){const [j,t,id]=x.split(':');if(t==='c'&&!(+k===n&&+j===i))r.add(id)}return r};
function ctCua(n,i){const L=days[n].dlgs[i].x.flat().flatMap(a=>[ITEM[a.u.id],a]),da=ctDa(n,i),M=CT.map((c,k)=>({c,k,v:L.filter(x=>c[5].test(x.z))})).filter(m=>m.v.length).map(m=>({...m,cu:da.has(m.c[0]),me:m.v.some(x=>x.id)}));
  const s=(a,b)=>b.me-a.me||a.k-b.k,moi=M.filter(m=>!m.cu).sort(s).slice(0,3);return moi.length>1?moi:[...moi,...M.filter(m=>m.cu).sort(s).slice(0,2-moi.length)]}
function hocSteps(n,i){const g=days[n].dlgs[i],W=wordsOf(g.x.flat().flatMap(a=>[a,a.u]),daGap(n+'_'+i)),r=[],C=ctCua(n,i),spare=words(n).map(x=>x.v),key=(k,q)=>({...q,nk:i+':'+k}),dung=new Set();
  const o3=(v,L)=>{const o=shuf([v,...[...new Set(L)].filter(x=>x!==v).slice(0,2)]);return {o,k:o.indexOf(v)}};
  for(let k=0;k<W.length;){const con=W.length-k,L=W.slice(k,k+(con===6?3:5));k+=L.length;r.push(key('v'+L[0].z,{t:'voc',L,nd:1,lab:`Học từ mới ${k}/${W.length}`}),...shuf(L).map(x=>key('m'+x.z,{t:'mc',x,...o3(x.v,[...shuf(L.map(y=>y.v)),...shuf(spare)]),lab:'Nhận mặt chữ: nghĩa là gì?'})))}
  C.forEach(({c,v,cu},k)=>{const pre=[];for(let m=1;m<=n;m++){for(const p of days[m].pats)pre.push(...p.s);days[m].dlgs.forEach((g,j)=>{if((m<n||j<i)&&heard(m,j))pre.push(...g.x.flat().flatMap(a=>[ITEM[a.u.id],a]))})}
    const V=v.slice(0,2),them=shuf(pre.filter(x=>c[5].test(x.z)&&!V.some(y=>y.z===x.z)&&x.z.length<16)).slice(0,2),it=v.filter(x=>x.w.length>2&&x.w.length<10&&!dung.has(x.z)).sort((a,b)=>!!b.id-!!a.id||a.w.length-b.w.length)[0];
    r.push(key('c:'+c[0],{t:'ct',c,v:V,them,lab:`${cu?'Ôn cấu trúc câu':'Học cấu trúc câu'} ${k+1}/${C.length}`}));
    if(it){dung.add(it.z);r.push(key('x'+c[0],{t:'xep',vt:'dict',ct:1,it:{z:it.z,p:it.p,v:it.v,w:it.w},z:null,o:mix(it.w),du:0,sel:[],lab:'Dùng cấu trúc vừa học, xếp thành câu'}))}});
  return r}
function hocDlg(n,i,lai){const D=day(n).hk??={};if(lai)for(const k in D)if(k.startsWith(i+':')&&!k.startsWith(i+':c:'))delete D[k];
  const full=hocSteps(n,i),all=lai?full:full.filter(x=>!D[x.nk]),N=full.length,re=[],lan=new Set();let j=0,on=false;const xong=()=>{D[i+':xong']=1;save();ACT.dpre({dataset:{i}})};if(!all.length)return xong();
  open({day:n,part:4,hoc:1,hist:lai?[]:daHoc(full.filter(x=>D[x.nk])),left:()=>`${Math.min(N-all.length+j+1,N)}/${N}`,again:x=>{const kz=x.it?.z||x.x?.z;if(!x.re&&!lan.has(kz)){lan.add(kz);re.push({q:x.t==='dict'?{...all.find(y=>y.it?.z===x.it.z),o:mix(x.it.w),sel:[],re:1}:{...x,re:1},at:S.i+3})}},
    next(){if(on){D[all[j].nk]=1;j++;on=false;save()}const k=re.findIndex(y=>y.at<=S.i||j>=all.length);if(k>=0)return re.splice(k,1)[0].q;const q=all[j];on=!!q;return q&&{...q}},end:xong})}
// bài mẫu: nghe trọn đoạn, đọc theo, rồi mới tự đáp
VIEWS.pre=()=>{const n=view.day,i=view.i,g=days[n].dlgs[i],L=newW().d[n+'_'+i],C=ctCua(n,i);return `<div class="lesson"><div class="row"><button data-a="part" data-p="4">Về</button><b>Bài mẫu</b><span></span></div></div><section><h2>${g.t}</h2><p>${g.b}</p><p class="dim">Nghe cả đoạn, rồi đọc theo từng câu, chú ý câu của bạn.</p><button data-a="preall">Nghe cả đoạn</button>${g.x.map(v=>{const a=v[0];return `<div class="said">${line(a)}</div><div class="said mine">${line(a.u)}</div>`}).join('')}<p><button class="go" data-a="dgo" data-i="${i}">Giờ tới lượt mình</button></p>${L.length?`<h3 style="margin-top:24px">Từ trong đoạn này</h3>${wl(L)}`:''}<h3 style="margin-top:24px">Cấu trúc câu</h3><div class="list wl">${C.map(({c})=>`<button data-a="say" data-z="${esc(c[1].replace(/[＿\s]+/g,'，'))}">${rb(c[1],c[2])}<span>${c[3]}</span></button>`).join('')}</div></section>`};
// xem lại: đúng đoạn vừa đáp (kể cả chỗ bất ngờ) kèm câu mình đã gõ; chưa có thì hiện bài mẫu
VIEWS.xem=()=>{const n=view.day,i=view.i,g=days[n].dlgs[i],D=st.d[n]?.dt?.[i],L=D?.q.map(([id,raw,d])=>({a:ITEM[id]?.said,raw,d})).filter(x=>x.a),co=L?.length,sai=co?L.filter(x=>x.d<1).length:0;
  return `<div class="lesson"><div class="row"><button data-a="${view.rl?'tab':'part'}" ${view.rl?'data-k="home"':'data-p="4"'}>Về</button><b>Xem lại</b><span></span></div></div><section><h2>${g.t}</h2><p>${g.b}</p><p class="dim">${co?`Đoạn bạn đáp gần nhất${sai?`, ${sai} câu chưa trọn`:', đáp trọn cả đoạn'}. Chạm vào câu nào để nghe câu đó.`:'Đây là bài mẫu. Lần tới đáp xong, chỗ này có thêm câu bạn đã gõ.'}</p><button data-a="preall">Nghe cả đoạn</button>${(co?L:g.x.map(v=>({a:v[0]}))).map(({a,raw,d})=>`<div class="said">${line(a)}</div><div class="said mine">${line(a.u)}${raw?`<p class="ban${d<1?' sai':''}">${d<1?d?'Gần đúng, bạn đáp':'Chưa đúng, bạn đáp':'Đúng, bạn đáp'}: ${esc(raw)}</p>`:co&&d<1?'<p class="ban sai">Câu này bạn bỏ qua</p>':''}</div>`).join('')}<p>${view.kq&&redo?`<button class="go" data-a="redo">Lượt tiếp, bớt gợi ý</button>`:view.rl?'<button class="go" data-a="part" data-p="5">Đóng vai tiếp</button>':`<button class="go" data-a="dgo" data-i="${i}">Đáp lại đoạn này</button>`}</p>${co&&!view.rl?`<p class="row eq"><button data-a="dpre" data-i="${i}">Xem bài mẫu, từ và cấu trúc</button></p>`:''}</section>`};
async function preall(){const v=view;for(const b of document.querySelectorAll('.said button')){if(view!==v)return;document.querySelectorAll('.said.now').forEach(e=>e.classList.remove('now'));const p=b.closest('.said');p.classList.add('now');p.scrollIntoView({block:'center',behavior:'smooth'});await speak(b.dataset.z)}}
// đóng vai: ưu tiên tình huống điểm thấp, chưa đóng; chọn biến thể chưa gặp lần trước
function role(n){const d=day(n),r=d.rl??={},H=days[n].dlgs.map((_,i)=>i).filter(i=>heard(n,i));if(!H.length){go('dlgs',{day:n});return toast('Học ít nhất một tình huống trước, rồi mới đóng vai.')}const i=H.sort((a,b)=>(r[a]||0)-(r[b]||0)||(d.dl?.[a]??1)-(d.dl?.[b]??1)||Math.random()-.5)[0];r[i]=(r[i]||0)+1;dialog(n,i,1)}
const lastPick={};let redo=null;
const RD=['','Có gợi ý','Chỉ chữ Hán','Chỉ nghe'];
function dialog(n,i,rl,rd=1,old){const g=days[n].dlgs[i],t0=NOW(),path=old?.path||g.x.map((v,t)=>{const key=n+'_'+i+'_'+t,o=v.filter(a=>a!==lastPick[key]),a=pick(o.length?o:v);return lastPick[key]=a});let k=0;
  open({day:n,part:rl?5:4,rl,rd:rl?0:rd,g,past:[],left:()=>`${rl?'':`Lượt ${rd}, `}${Math.min(k,path.length)}/${path.length}`,next(){if(S.res)S.past.push([path[k-1],S.res.raw||S.res.x.z]);const a=path[k++];return a&&{t:'u',id:a.u.id,turn:a}},
    end(){const sec=Math.round((NOW()-t0)/1000);if(!rl){if(rd===1)(day(n).dl??={})[i]=S.sum/S.cnt;const D=day(n).dr??={};D[i]=Math.max(D[i]||0,rd);redo=rd<3?()=>dialog(n,i,0,rd+1,{path,sec}):null}(day(n).dt??={})[i]={q:path.map(a=>{const l=S.log.findLast(l=>l[0].turn===a);return [a.u.id,(l?.[3]||'').slice(0,120),l?l[1]:0]})};save();const bad=S.log.filter(l=>l[1]<1);
      app.innerHTML=`<section class="pad"><h1>${Math.round(S.sum/S.cnt*100)}%</h1><p class="q">${g.t}</p>${rl?'':`<p>Lượt ${rd}/3: ${sec} giây${old?`, lượt trước ${old.sec} giây`:''}.</p>`}${bad.length?`<h2>Nói lại mấy câu này</h2><div class="list">${bad.map(([q])=>line(ITEM[q.id])).join('')}</div>`:'<p>Đáp trọn cả đoạn.</p>'}${!rl&&rd<3?`<p style="margin-top:18px"><button class="go" data-a="redo">Lượt ${rd+1}: ${lc(RD[rd+1])}</button></p><p class="dim">Vẫn đoạn này, bớt gợi ý, cố nhanh hơn lượt trước.</p>`:''}<p style="margin-top:18px"><button data-a="xem" data-i="${i}" data-kq="1"${rl?' data-rl="1"':''}>Xem lại cả đoạn</button></p><p class="row eq">${rl?'<button data-a="part" data-p="5">Đóng vai tiếp</button><button data-a="done5">Xong phần này</button>':`<button data-a="dlg" data-i="${i}">Đổi chỗ bất ngờ</button><button data-a="dpre" data-i="${i}">Nghe lại bài mẫu</button><button data-a="part" data-p="4">Tình huống khác</button>`}</p></section>`;run=null}})}
const line=x=>`<button data-a="say" data-z="${esc(x.z)}">${rb(x.z,x.p)}<p class="vi">${esc(x.v)}</p></button>`;
const ask0=ask;ask=q=>{let h=ask0(q);if(q.turn){const p=S.past.slice(-2).map(([a,m])=>`<div class="said past">${st.h.lv===1&&!S.rl&&!S.exam&&S.rd===1?rb(a.z,a.p):`<p class="zh" lang="zh-CN">${esc(a.z)}</p>`}</div><div class="said past me"><p>${esc(m)}</p></div>`).join('');
  h=p+(q.turn.bang?'<span class="bang">Bất ngờ</span>':'')+(q.turn.two?'<span class="bang">Hỏi hai ý</span>':'')+h}return h};
/* ---------- hết phần ---------- */
function finishPart(n,p,msg){const d=day(n);d.done[p]=1;save();run=null;view={n:'end'};const s=secs(n,p),g=goal(n,p)*60,nx=nextPart(n),ca=x=>plan(n).findIndex(c=>c[2].some(y=>y[0]===x)),hetCa=nx&&ca(nx)!==ca(p);
  app.className='full';$('#tabs').hidden=true;app.innerHTML=`<section class="pad"><h1>Xong: ${lc(NAME(p))}</h1><p class="q">${msg}</p><p>Bạn học ${Math.round(s/60)} phút${s<g?`, còn ${Math.ceil((g-s)/60)} phút so với mục tiêu. Mệt thì nghỉ, còn sức thì luyện thêm.`:'. Đứng dậy nghỉ 5 phút, uống nước.'}</p>${hetCa?`<p class="note">Hết ${plan(n)[ca(p)][0].toLowerCase()}. Tiếp theo là ${plan(n)[ca(nx)][0].toLowerCase()}, ${plan(n)[ca(nx)][1]} phút.</p>`:''}
  <p>${nx?`<button class="go" data-a="part" data-p="${nx}">Tiếp: ${lc(NAME(nx))}</button>`:'<b>Xong hết phần của ngày này.</b>'}</p><p class="row eq">${s<g&&p<3&&n<7?`<button data-a="more" data-p="${p}">Luyện thêm</button>`:''}<button data-a="tab" data-k="home">Về trang chính</button></p></section>`;scrollTo(0,0)}
/* ---------- thi ---------- */
function test(n){const ns=n===6?[1,2,3,4,5,6]:[n],all=ns.flatMap(idsOf),us=ns.flatMap(k=>days[k].dlgs.flatMap((g,i)=>g.x.flat().map(a=>({...a,hd:!!heard(k,i)})))),hoc1=(a,b)=>b.hd-a.hd; // ưu tiên tình huống đã học
  const W=shuf(all.filter(i=>ITEM[i].k==='w')).slice(0,2),P=shuf(all.filter(i=>ITEM[i].k==='p')).slice(0,5),two=shuf(us.filter(a=>a.two)).sort(hoc1).slice(0,3),one=shuf(us.filter(a=>a.bang&&!a.two)).sort(hoc1).slice(0,1);
  const dn=pick(ns);const q=[...W.map(say),...P.map(say),gen('pair'),gen('price'),gen('time'),{...dict(dn)},...[...one,...two].map(a=>say(a.u.id))];const N=q.length;
  open({day:n,part:'thi',exam:1,n:N,next:()=>q.shift(),end(){const sc=S.sum/S.cnt,d=day(n),seen=new Set();d.test={sc,at:NOW()};
    d.weak=S.log.filter(l=>l[1]<1).map(([q])=>q.id&&ITEM[q.id]?{id:q.id}:{l:q.t}).filter(w=>{const k=w.id||w.l;return !seen.has(k)&&seen.add(k)});save();run=null;const bad=S.log.filter(l=>l[1]<1&&l[0].id&&ITEM[l[0].id]);
    app.innerHTML=`<header class="top"><h1>${Math.round(sc*100)}%</h1><p>${S.sum} trên ${N} điểm. ${sc>=.8?'Qua. Câu sai vẫn quay lại trong phần ôn.':n<6?`Chưa đủ 80%. Phần ôn ngày ${n+1} sẽ hỏi lại chỗ sai trước.`:'Chưa đủ 80%. Ngày 7 chỉ ôn mấy câu này là vừa.'}</p></header>${bad.length?`<section><h2>Câu chưa ăn điểm</h2><div class="list">${bad.map(([q])=>line(ITEM[q.id])).join('')}</div></section>`:''}<section><p style="margin-top:20px">${nextPart(n)?`<button class="go" data-a="part" data-p="${nextPart(n)}">Tiếp: ${lc(NAME(nextPart(n)))}</button>`:''}</p><p class="row eq"><button data-a="tab" data-k="home">Về trang chính</button></p></section>`;scrollTo(0,0)}})}

/* ---------- sổ tay ---------- */
const mineC=()=>st.c||cards;let topic=0,find='';
VIEWS.book=()=>`<header class="top"><h1>Sổ tay</h1><p>Bấm một câu để hiện chữ thật to, đưa cho người ta xem.</p></header><section style="padding-top:16px"><input id="find" type="search" aria-label="Tìm" placeholder="Tìm tiếng Việt, pinyin, chữ Hán" value="${esc(find)}"></section><div class="scroll">${['Của tôi','Baidu Maps',...book.map(b=>b.t)].map((t,i)=>`<button data-a="topic" data-i="${i}" class="${i===topic&&!find?'on':''}">${t}</button>`).join('')}</div><section class="list" id="blist">${blist()}</section>`;
const bl=x=>`<button data-a="big" data-id="${x.id}"><p class="vi">${esc(x.t?x.t+'':x.v)}</p>${rb(x.z,x.p)}${x.t&&x.n?`<p class="dim">${esc(x.n)}</p>`:''}</button>`;
const allB=()=>[...mineC().map((c,i)=>({...c,id:'c'+i})),...Object.values(BZ).map(i=>ITEM[i]),...book.flatMap((b,i)=>b.x.map((x,j)=>({...x,id:i+'_'+j})))];
const deac=s=>G.plain(String(s)).replace(/đ/g,'d').replace(/[\s,.?!']/g,'');
function blist(){if(find){const k=deac(find),r=allB().filter(x=>[x.v,x.p,x.z,x.t].some(s=>s&&deac(s).includes(k)));return r.length?r.map(x=>x.k==='b'?bbl(x.id):bl(x)).join(''):'<p class="pad">Không có câu nào khớp. Thử từ ngắn hơn.</p>'}
  if(!topic)return mineC().map((c,i)=>bl({...c,id:'c'+i})+`<button data-a="edit" data-i="${i}" style="color:var(--link);font-weight:600;padding:12px 0">Sửa thẻ này</button>`).join('')+`<p><button class="go" data-a="edit" data-i="-1">Thêm thẻ</button></p>`;
  if(topic===1)return '<p><button class="go" data-a="bm">Luyện với màn hình mô phỏng</button></p>'+bbook();return book[topic-2].x.map((x,j)=>bl({...x,id:topic-2+'_'+j})).join('')}
let flip=false,bigX=null;
function big(){const x=bigX,l=[...x.z].length,b=$('#big');b.hidden=false;b.style.setProperty('--fs',l<8?'min(22vw,120px)':l<14?'min(16vw,90px)':l<24?'min(12.5vw,72px)':'min(10.5vw,60px)');
  b.innerHTML=`<div class="t"><div class="${flip?'flip':''}">${rb(x.z,x.p,'hz')}</div><p class="k">${esc(x.v)}</p></div><div class="row eq"><button data-a="say" data-z="${esc(x.z)}">Đọc to</button><button data-a="flip">Xoay chữ</button><button data-a="shut">Đóng</button></div>`;
  let f=parseFloat(getComputedStyle(b.querySelector('.hz')).fontSize);while(b.scrollHeight>b.clientHeight&&f>30)b.style.setProperty('--fs',(f-=3)+'px')} // co chữ cho vừa màn hình
VIEWS.edit=()=>{const c=mineC()[view.i]||{t:'',z:'',p:'',v:'',n:''},f=(k,l,h='')=>`<label for="f${k}">${l}</label><textarea id="f${k}" rows="${k==='z'?3:2}" ${k==='z'?'lang="zh-CN"':''}>${esc(c[k])}</textarea>${h}`;
  return `<section class="pad"><h1>${view.i<0?'Thêm thẻ':'Sửa thẻ'}</h1>${f('t','Tên thẻ')}${f('z','Chữ Hán')}${f('p','Pinyin')}${f('v','Nghĩa tiếng Việt')}${f('n','Ghi chú cho mình')}<p id="fe" class="why"></p><p><button class="go" data-a="savecard">Lưu thẻ</button></p><p class="row eq"><button data-a="tab" data-k="book">Thôi</button>${view.i>=0?`<button data-a="delcard">${view.del?'Bấm lần nữa để xoá':'Xoá thẻ'}</button>`:''}</p></section>`};

/* ---------- Baidu Maps ---------- */
TG.bm=['Đọc nhầm chữ trên bản đồ','Nhìn cả cụm rồi hẵng bấm: 上/下, 进/出, 步行/换乘 chỉ khác một hai chữ.'];
const BM=DATA.bm,BL=k=>BM.l.find(l=>l.k===k),BID=k=>BL(k).x.map(x=>x.id),BZ={};for(const l of BM.l)for(const x of l.x)BZ[x.z]=x.id;
const BR=BM.r,bst=()=>st.bm??={l:{}},bL=k=>bst().l[k]??={i:0,done:0},bDone=k=>!!st.bm?.l?.[k]?.done;
const DANGER=BZ['同意授权并立即呼叫'],rot=(a,s=7)=>a.map((_,i)=>a[(i*s+3)%a.length]);
let auto=750;
// nhãn bấm được trên màn hình mô phỏng; mức 1 đủ pinyin và nghĩa, mức 2-3 chỉ chữ Hán
function lab(z,o={}){const x=ITEM[BZ[z]],lv=o.lv??S.q.lv;
  return `<button data-a="sim" data-w="${x.id}" class="${o.c||''}">${lv===1?`<span class="mix">${o.pre?`<b class="n">${o.pre}</b>`:''}${rb(x.z,x.p,'sz')}${o.post?`<b class="n">${o.post}</b>`:''}</span><small>${esc(x.v)}</small>`:`<span lang="zh-CN">${o.pre||''}${esc(x.z)}${o.post||''}</span>`}</button>`}
const labs=(a,o)=>a.map(z=>lab(z,o)).join('');
const MAP='<svg class="map" viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="w" d="M0 118c70-26 120 22 200 0s110-30 160-14v46H0z"/><path class="r" d="M-5 40h370M-5 88l370-26M70-5v160M170-5l24 160M290-5v160"/><path class="m" d="M20 130 70 88 178 78 290 40 350 20"/><circle cx="178" cy="78" r="8"/></svg>';
const SIM={
 chinh:{t:'Trang chính',w:['搜地点、查公交、找路线','路线','上拉发现','周边','问想想','打车','我的'],h:()=>`<div class="bar1">${lab('搜地点、查公交、找路线',{c:'sbox'})}${lab('路线')}</div>${MAP}<div class="bot">${labs(['上拉发现','周边','问想想','打车','我的'])}</div>`},
 tim:{t:'Trang tìm kiếm',g:1,w:['搜索','地点','美食','厕所','距离','营业中','即将休息'],h:()=>`<div class="bar1"><span class="sbox fake"></span>${lab('搜索',{c:'pri'})}</div><div class="fil">${labs(['地点','美食','厕所'])}</div><div class="shop"><strong lang="zh-CN">小林面馆</strong>${lab('营业中')}${lab('距离',{post:' 500米'})}</div><div class="shop"><strong lang="zh-CN">老街火锅</strong>${lab('即将休息')}</div>`},
 quan:{t:'Trang quán ăn',w:['电话','周边','分享','导航','到这去'],h:q=>`<div class="shop"><strong lang="zh-CN">${q.air?'深圳宝安国际机场':'小林面馆'}</strong>${q.air?'':'<b lang="zh-CN">¥63/人</b>'}${lab('电话')}</div>${MAP}<div class="bot">${labs(['周边','分享','导航'])}${lab('到这去',{c:'pri'})}</div>`},
 duong:{t:'Trang chọn đường',w:['我的位置','打车','驾车','公共交通','步行','骑行','现在出发','推荐路线','地铁优先','少步行','时间短','少换乘'],h:q=>`<div class="ft">${lab('我的位置')}<p lang="zh-CN">${q.air?'深圳宝安国际机场':'深圳北站'}</p></div><div class="fil mode">${labs(['打车','驾车','公共交通','步行','骑行'])}</div><div class="fil">${labs(['现在出发','推荐路线','地铁优先','少步行','时间短','少换乘'])}</div>`},
 gio:{t:'Bảng chọn giờ',g:1,w:['取消','完成'],h:()=>`${MAP}<div class="sheet"><div class="bar1 sp">${lab('取消')}${lab('完成',{c:'pri'})}</div><p class="wheel">15 : 57</p><p class="wheel on">15 : 58</p><p class="wheel">15 : 59</p></div>`},
 tau:{t:'Trang chi tiết tuyến',w:['全程','号线','方向','上车','站','下车','换乘','进站口','出站口','末班车','下车提醒','收藏','截图','分享','关注路线','开始导航'],h:q=>`<div class="fil">${lab('全程',{post:q.air?'':'57分钟'})}${lab('进站口')}</div><div class="leg"><div class="fil">${lab('号线',{pre:'11',c:'ln'})}${lab('方向',{pre:q.air?'':'红岭南'})}${lab('末班车')}</div><div class="fil">${lab('上车')}${lab('站',{pre:q.air?'':'3'})}${lab('下车')}${lab('下车提醒')}</div></div><div class="fil">${lab('换乘')}${lab('出站口')}</div><div class="bot">${labs(['收藏','截图','分享','关注路线'])}${lab('开始导航',{c:'pri'})}</div>`},
 xe:{t:'Trang gọi xe',g:1,w:['上车点','网约车','拼车','预估','高速费','打车','同意授权并立即呼叫'],h:()=>`${MAP}<div class="fil">${lab('打车')}${lab('上车点')}</div><div class="shop">${lab('网约车')}${lab('拼车')}${lab('预估',{post:' ¥45'})}${lab('高速费')}</div><div class="bot">${lab('同意授权并立即呼叫',{c:'pri wide'})}</div>`},
 dan:{t:'Lúc đang dẫn đường',g:1,w:['左转','右转','直行','掉头','下一步'],h:()=>`<div class="turn">${labs(['左转','直行','右转','掉头'])}</div>${MAP}<div class="bot">${lab('下一步',{c:'pri'})}</div>`}};
const WS={};for(const k in SIM)for(const z of SIM[k].w)(WS[BZ[z]]??=[]).push(k);
// mỗi từ dạy ở màn hình chính của nó, luyện nhanh thì đổi chỗ cho khỏi nhớ vị trí
const HOME={打车:'chinh',周边:'quan',分享:'tau'},HB=Object.fromEntries(Object.entries(HOME).map(([z,k])=>[BZ[z],k])),tap=(id,lv,o={})=>({t:'tap',id,lv,sc:HB[id]&&lv<3?HB[id]:pick(WS[id]),cmd:ITEM[id].c||'Chạm vào: '+ITEM[id].v,...o});
const simNote=s=>`<p class="dim cap">${SIM[s].t}, mô phỏng để luyện. Không phải app Baidu.${SIM[s].g?' Vị trí nút do tôi tự dựng, app thật có thể khác.':''}</p>`;
const UN='<span class="bang">Chưa kiểm tra</span>',unv=x=>x.un&&!x.okd;

/* thẻ lộ trình mẫu */
function route(lv){const T=(z,c='')=>{const p=BR[z]||ITEM[BZ[z]]?.p;return `<span data-z="${z}">${lv===1?rb(z,p,'sz '+c):`<p class="${c}" lang="zh-CN">${z}</p>`}</span>`},R=(...a)=>`<div class="fl">${a.join('')}</div>`;
  return `<div class="sim card3">${R(T('机场站'),'<b>→</b>',T('深圳北站'))}${R(T('全程57分钟'),T('共16站'),T('步行323米'),T('8元'))}
  <div class="leg">${R(T('11号线','ln'),T('红岭南方向'))}${R(T('机场站'),T('上车'))}${R(T('3站'))}${R(T('前海湾站'),T('下车'))}</div>${R(T('换乘'),T('步行270米'))}<div class="leg g">${R(T('5号线','ln'),T('大剧院方向'))}${R(T('前海湾站'),T('上车'))}${R(T('13站'))}${R(T('深圳北站'),T('下车'))}</div></div><p class="dim cap">Ví dụ chụp lúc 15:58 ngày 31/12/2026, giờ Melbourne. Giờ tàu và số phút của bạn sẽ khác.</p>`}
// [hỏi, đáp án, đáp án sai, chữ cần nhớ (không có thì thôi), dòng trên thẻ chứa đáp án]
const RQ=[['Lên tuyến số mấy trước?','Tuyến 11',['Tuyến 5','Tuyến 1','Tuyến 16'],'号线',['11号线']],['Tuyến đầu đi hướng nào?','红岭南',['大剧院','机场北站','深圳北站'],'方向',['红岭南方向']],['Đổi tuyến ở ga nào?','前海湾站',['深圳北站','机场站','深圳站'],'换乘',['前海湾站','换乘']],['Hết bao nhiêu tiền?','8 tệ',['16 tệ','57 tệ','11 tệ'],'',['8元']],['Cả chặng mất bao lâu?','57 phút',['16 phút','32 phút','1 tiếng 57 phút'],'全程',['全程57分钟']],['Tuyến thứ hai là tuyến mấy, hướng nào?','Tuyến 5, 大剧院',['Tuyến 5, 红岭南','Tuyến 11, 大剧院','Tuyến 13, 前海湾'],'方向',['5号线','大剧院方向']],['Trên tuyến 11 đi mấy ga thì xuống?','3 ga',['5 ga','13 ga','16 ga'],'站',['3站']],['Đi bộ bao xa để đổi tuyến?','270 mét',['323 mét','57 mét','130 mét'],'步行',['步行270米']],['Đổi tuyến mấy lần?','1 lần',['0 lần','2 lần','3 lần'],'换乘',['换乘']],['Xuống tàu lần cuối ở đâu?','深圳北站',['深圳站','前海湾站','机场北站'],'下车',['深圳北站','下车']]];
const rq=(i,lv,o={})=>({t:'card',cmd:RQ[i][0],o:shuf([RQ[i][1],...RQ[i][2]]),r:RQ[i][1],id:BZ[RQ[i][3]],ev:RQ[i][4],card:1,lv,...o});
const CMP=[['机场站','机场北站'],['深圳站','深圳北站'],['上车','下车'],['进站口','出站口'],['少步行','少换乘']];
const cmp=(i,lv,o={})=>{const j=rnd(0,1);return {t:'cmp',id:BZ[CMP[i][j]],o:shuf(CMP[i]),r:CMP[i][j],lv,...o}};
const BJ=lv=>({t:'card',lv,cmd:'Ở Quảng Châu, app ghi "北京路". Đó là đâu?',o:shuf(['Đường Bắc Kinh, một con phố ở Quảng Châu','Thành phố Bắc Kinh','Ga tàu đi Bắc Kinh']),r:'Đường Bắc Kinh, một con phố ở Quảng Châu',id:BZ['北京路']});
const yuan=lv=>{const v=pick([63,48,88,35,120]);return {t:'card',lv,cmd:`Quán ghi "¥${v}/人". Nghĩa là gì?`,o:shuf([`Khoảng ${v} tệ một người`,`Giảm ${v} tệ`,`${v} người đang chờ`]),r:`Khoảng ${v} tệ một người`}};
// gõ pinyin không dấu rồi chọn chữ như bàn phím thật
// [cần tìm, pinyin, đáp án {z,p,v}, chữ cùng âm [chữ, nghĩa], cách nói khác cũng nhận]
const NOPE='ghép cho giống âm, không phải từ thật',IME=[['tìm nhà vệ sinh','cesuo',{z:'厕所',p:'cèsuǒ',v:'nhà vệ sinh'},[['测所',NOPE],['侧索',NOPE]],['洗手间','卫生间','公厕','公共厕所']],['tìm đồ ăn ngon','meishi',{z:'美食',p:'měishí',v:'đồ ăn ngon'},[['没事','không sao, không có gì'],['美式','kiểu Mỹ, cà phê Americano']],['好吃的','餐厅','饭店','饭馆']],['tìm sân bay','jichang',{z:'机场',p:'jīchǎng',v:'sân bay'},[['鸡场','trại gà'],['极长','cực dài']],['飞机场','深圳机场','机场站','深圳宝安国际机场']],['tìm khách sạn','jiudian',{z:'酒店',p:'jiǔdiàn',v:'khách sạn'},[['九点','9 giờ'],['久点','lâu hơn chút']],['宾馆','旅馆','饭店']],['tìm hiệu thuốc','yaodian',{z:'药店',p:'yàodiàn',v:'hiệu thuốc'},[['要点','điểm chính'],['耀点',NOPE]],['药房']],['tìm ga metro','ditie',{z:'地铁',p:'dìtiě',v:'metro, tàu điện ngầm'},[['低贴',NOPE],['地贴',NOPE]],['地铁站','地铁口']]];
const ime=(i,o={})=>{const [cmd,py,sol,w,alt]=IME[i];return {t:'ime',cmd,py,sol,w,alt,r:sol.z,o:shuf([sol.z,...w.map(x=>x[0])]),id:BZ[sol.z],...o}};
const info=(h,z)=>({t:'info',h,z});

/* các bước của một bài: dạy → chạm có gợi ý → chỉ chữ Hán → chữ Hán có tính giờ */
function bsteps(k){const W=BID(k),r=[],x={1:[],2:[],3:[],4:[]};
  for(let i=0;i<W.length;i+=4){const g=W.slice(i,i+4);r.push(...g.map(id=>({t:'bt',id})),...g.map(id=>tap(id,1)),...rot(g,1).map(id=>({t:'read',id,lab:'Chữ này nghĩa là gì?'})))}
  if(k===1)r.push(info('<h2>Giá một người</h2><p class="q">¥63/人</p><p>Là khoảng 63 tệ một người. 人 rén là người, giá này chỉ để ước chừng.</p>'),yuan(2),yuan(2),info('<h2>Gõ để tìm</h2><p class="q">cesuo → 厕所</p><p>Bật bàn phím tiếng Trung giản thể, gõ pinyin không dấu, dính liền. Bàn phím đưa ra nhiều chữ cùng âm, nhìn mặt chữ rồi mới chọn.</p><h3 style="margin-top:18px">Sáu chỗ hay tìm, nhớ mặt chữ trước</h3><div class="list ex">'+IME.map(x=>line({...x[2],v:x[2].v+'. Gõ '+x[1]})).join('')+'</div>'),...IME.map((_,i)=>ime(i)));
  if(k===2)r.push(cmp(4,1),cmp(4,2),cmp(4,2));
  if(k===3)r.push(info(`<h2>Đọc thẻ lộ trình</h2><p>Đọc theo thứ tự: tuyến mấy, hướng nào, mấy ga, xuống đâu, rồi đổi tuyến.</p>${'{R}'}`),...[0,1,2,3,4].map(i=>rq(i,1)),...rot(RQ.map((_,i)=>i),3).map(i=>rq(i,2)),...[0,1,2,3].map(i=>cmp(i,1)),info('<h2>北京路 không phải Bắc Kinh</h2>'+'{B}'),BJ(2));
  if(k===4)r.push(info('<h2>Nút phải cẩn thận</h2>{D}<p>Bấm vào là đồng ý cấp quyền VÀ GỌI XE NGAY, không hỏi lại. Dấu hiệu nhận ra: 立即 (ngay), 呼叫 (gọi).</p><p>Chỉ muốn xem giá thì nhìn chỗ 预估, đừng bấm nút này.</p>'),tap(DANGER,2),tap(BZ['预估'],2),tap(BZ['上车点'],2,{cmd:'Kiểm tra điểm đón trước, chưa gọi xe'}),tap(DANGER,2,{cmd:'Nút nào bấm vào là gọi xe thật?'}),tap(BZ['拼车'],2,{cmd:'Đổi sang đi ghép, chưa gọi xe'}));
  r.push(...rot(W).map(id=>tap(id,2)));
  if(k===2)r.push(cmp(4,3));if(k===3)r.push(...[0,1,2,3].map(i=>cmp(i,3)));
  r.push(...rot(W).reverse().map(id=>tap(id,3)));if(k===4)r.push(tap(DANGER,3,{cmd:'Nút nào bấm vào là gọi xe thật?'}));
  return r}
function bopen(day,slot,o){open({day,part:'bd',tm:[],slot,...o})}
// cuối mỗi bài: nói ra miệng mấy câu đi cùng việc đó, chỉ lấy câu đã học
const SAYB={1:['请问，地铁站在哪儿？','请问，换钱的地方在哪儿？','餐厅几点开门？','商店几点开门？'],2:['去机场坐几号线？','到机场要多长时间？','离这儿远吗？'],3:['在前海湾换乘五号线。','从五号出口出。','你好像坐过站了。','我在地铁站五号出口等你。'],4:['师傅，去这个地址。','请在路口停一下。','能不能打开后备箱？','我在酒店门口等你。']};
const talk=k=>{const L=SAYB[k].map(z=>Object.values(ITEM).find(x=>x.k==='p'&&x.z===z)).filter(x=>x&&st.s[x.id]);return L.length?[info('<h2>Giờ nói ra miệng</h2><p>Bản đồ chỉ tới nơi, còn hỏi người thì phải nói. Mấy câu này bạn đã học.</p>'),...L.map(x=>({t:'say',id:x.id,lab:'Đang đi đường, nói câu này'}))]:[]};
function lesson(k){const all=[...bsteps(k),...talk(k)],re=[];if(bL(k).i>=all.length)bL(k).i=0;let on=false;
  bopen(BDAY[k],'b'+k,{bk:k,hist:daHoc(all.slice(0,bL(k).i)),left:()=>`${Math.min(bL(k).i+1,all.length)}/${all.length}`,again:q=>{if(!q.re)re.push({q:{...q,re:1,dn:0,o:q.o&&shuf(q.o)},at:S.i+4})},
    next(){if(on){bL(k).i++;on=false;save()}const j=re.findIndex(y=>y.at<=S.i||bL(k).i>=all.length);if(j>=0)return re.splice(j,1)[0].q;const q=all[bL(k).i];on=!!q;return q},
    end(){bL(k).done=1;bL(k).i=0;save();bend(`Xong bài ${k}: ${BL(k).t.toLowerCase()}`,k<4?`<button class="go" data-a="bl" data-i="${k+1}">Bài ${k+1}: ${BL(k+1).t.toLowerCase()}</button>`:'<button class="go" data-a="bthi">Thi cuối phần</button>')}})}
function fast(){const W=[1,2,3,4].filter(k=>bDone(k)||st.bm?.l?.[k]?.i>20).flatMap(BID),q=shuf(W.length?W:BID(1)).slice(0,20).map(id=>tap(id,3)),n=q.length;
  bopen(cur,'br',{left:()=>`${Math.min(S.i,n)}/${n}`,next:()=>q.shift(),end(){const t=S.tm;bst().f={at:NOW(),avg:t.length?t.reduce((a,b)=>a+b,0)/t.length:0,ok:S.sum,n};save();bend('Chạm nhanh','<button class="go" data-a="bfast">Lượt nữa</button>')}})}
function readRoute(){const q=[...[0,1,2,3,4].map(i=>rq(i,2)),...shuf([5,6,7,8,9]).map(i=>rq(i,2))],n=q.length;bopen(cur,'br',{left:()=>`${Math.min(S.i,n)}/${n}`,next:()=>q.shift(),again:x=>{if(!x.re)q.push({...x,re:1,dn:0,o:shuf(x.o)})},end(){bend('Đọc thẻ lộ trình','<button class="go" data-a="broute">Đọc lại</button>')}})}
function routeDay(){const W=[1,2,3,4].flatMap(BID),q=[...[0,1,2,3,4].map(i=>rq(i,2)),...shuf([5,6,7,8,9]).map(i=>rq(i,2)),...shuf(W).slice(0,20).map(id=>tap(id,3))],n=q.length;
  bopen(cur,'br',{left:()=>`${Math.min(S.i,n)}/${n}`,next:()=>q.shift(),end(){day(S.day).done.br=1;save();bend('Đọc lộ trình và chạm nhanh','<button class="go" data-a="part" data-p="br">Làm lại</button>')}})}
function look(){const q=[...shuf([0,1,2,3,4]).map(i=>cmp(i,2)),BJ(2),...shuf([0,1,2,3,4,0,1,2,3,4]).map(i=>cmp(i,3))],n=q.length;bopen(cur,'br',{left:()=>`${Math.min(S.i,n)}/${n}`,next:()=>q.shift(),end(){bend('Chữ dễ nhầm','<button class="go" data-a="blook">Lượt nữa</button>')}})}
function bthi(){const E={lv:2},P=(cmd,o,r,id)=>({t:'pick',cmd,o:shuf(o),r,id,lv:2}),T=(z,sc,cmd,o={})=>({...tap(BZ[z],2,{cmd,sc}),...o});
  const N=['Tìm đường ra sân bay Thâm Quyến','Đi 深圳北站, chọn tuyến ít đổi tàu','Tìm quán đang mở cửa'];
  const q=[...[T('搜地点、查公交、找路线','chinh','Mở ô tìm kiếm'),ime(2,{cmd:'tìm sân bay'}),P('Chọn đúng sân bay Thâm Quyến',[['深圳宝安国际机场','距离 28公里'],['深圳北站','地铁站'],['机场北站','地铁站']],'深圳宝安国际机场',BZ['深圳宝安国际机场']),T('到这去','quan','Bấm nút "đi tới đây"',{air:1}),T('公共交通','duong','Đi bằng metro hoặc xe buýt',{air:1}),T('开始导航','tau','Bắt đầu dẫn đường',{air:1})].map(x=>({...x,job:0})),
   ...[T('少换乘','duong','Lọc tuyến ít đổi tàu'),P('Chọn tuyến ít đổi tàu nhất',[['全程57分钟','换乘1次'],['全程52分钟','换乘2次'],['全程49分钟','换乘3次']],'全程57分钟',BZ['换乘']),rq(1,2),rq(2,2),T('下车提醒','tau','Nhờ app nhắc lúc xuống tàu')].map(x=>({...x,job:1})),
   ...[T('周边','chinh','Xem quanh đây có gì'),T('美食','tim','Lọc chỗ ăn ngon'),P('Chọn quán còn mở cửa lâu',[['小林面馆','营业中 ¥63/人'],['老街火锅','即将休息 ¥88/人'],['湖南菜馆','即将休息 ¥48/人']],'小林面馆',BZ['营业中']),{...yuan(2),cmd:'Quán ghi "¥63/人". Ba người ăn hết khoảng bao nhiêu?',o:shuf(['Khoảng 189 tệ','Khoảng 63 tệ','Khoảng 21 tệ']),r:'Khoảng 189 tệ'},T('到这去','quan','Bấm nút "đi tới đây"')].map(x=>({...x,job:2}))].map(x=>({...x,ex:1,jn:N[x.job]})),n=q.length;
  bopen(Math.max(cur,4),'bt',{exam:1,bx:1,n,next:()=>q.shift(),end(){const sc=S.sum/n,B=bst(),weak=[...new Set(S.log.filter(l=>!l[1]).map(l=>l[0].id).filter(Boolean))];
    B.test={sc,at:NOW(),day:S.day,weak};save();bend(sc>=.8?'Đạt':'Chưa đạt',`<button class="${sc>=.8?'':'go'}" data-a="bthi">Thi lại</button>`,`${S.sum} trên ${n} bước. ${sc>=.8?'Qua mức 80%. Ra ngoài mở app thật thử một lần cho quen.':'Cần 80%. Chữ sai đã vào phần ôn của ngày mai, hỏi trước tiên.'}`)}})}
function bend(h,btn,msg){const nx=S.day===cur&&nextPart(cur);if(nx)btn=`<button class="go" data-a="part" data-p="${nx}">Tiếp: ${lc(NAME(nx))}</button>`;const t=S.tm,avg=t.length?t.reduce((a,b)=>a+b,0)/t.length:0,bad=[...new Set(S.log.filter(l=>!l[1]).map(l=>l[0].id).filter(Boolean))],pc=S.cnt?Math.round(S.sum/S.cnt*100):0;run=null;synth?.cancel();
  app.innerHTML=`<header class="top"><h1>${h}</h1><div class="kpi"><div><b>${pc}%</b><span>${S.sum}/${S.cnt} câu đúng</span></div>${avg?`<div><b>${avg.toFixed(1)}</b><span>giây mỗi nút, ${t.filter(x=>x<3).length}/${t.length} dưới 3 giây</span></div>`:''}</div>${msg?`<p>${msg}</p>`:''}</header>${bad.length?`<section><h2>Chữ cần xem lại</h2><p class="dim">Mấy chữ này đã vào phần ôn.</p><div class="list">${bad.map(i=>line(ITEM[i])).join('')}</div></section>`:''}<section><p style="margin-top:20px">${btn}</p><p class="row eq"><button data-a="bm">Luyện thêm bản đồ</button><button data-a="tab" data-k="home">Trang chính</button></p></section>`;scrollTo(0,0)}

/* vẽ câu hỏi */
const lvName=l=>['','Có pinyin và nghĩa','Chỉ chữ Hán','Chỉ chữ Hán, dưới 3 giây'][l]||'';
const bopts=(q,f)=>`<div class="two one">${q.o.map((o,i)=>`<button data-a="bo" data-i="${i}">${f(o)}</button>`).join('')}</div>`;
const hanOr=o=>HAN.test(o)?`<span class="ho" lang="zh-CN">${o}</span>`:o;
const ask1=ask;ask=q=>{const x=ITEM[q.id],job=q.jn?`<p class="note">Nhiệm vụ ${q.job+1}/3: ${q.jn}</p>`:'',k=t=>`${job}<p class="kind">${t}</p>`,tm=q.lv===3?'<div class="tick"><i></i></div>':'';
  switch(q.t){
  case 'bt':return `<p class="kind">Chữ mới ${unv(x)?UN:''}</p>${x.dg?'<p class="note">Nút phải cẩn thận</p>':''}${hero(x.z,x.p,esc(x.v))}${x.n?`<p class="why">${esc(x.n)}</p>`:''}${unv(x)?'<p class="dim">Chữ này chưa đối chiếu với app thật.</p>':''}${ears(x.z)}<button class="go" data-a="next">Tiếp</button>`;
  case 'info':return q.h.replace('{R}',route(1)).replace('{B}',()=>{const b=ITEM[BZ['北京路']];return rb(b.z,b.p)+`<p>${esc(b.v)}. ${esc(b.n)}</p>`}).replace('{D}',()=>{const b=ITEM[DANGER];return rb(b.z,b.p)})+'<p style="margin-top:20px"><button class="go" data-a="next">Tiếp</button></p>';
  case 'tap':return `${k(q.ex?'Chạm đúng nút':lvName(q.lv))}<p class="q">${q.cmd}</p>${tm}<div class="sim l${q.lv}">${SIM[q.sc].h(q)}</div>${simNote(q.sc)}`;
  case 'cmp':return `${k('Chọn đúng chữ. '+lvName(q.lv))}<p class="q">${esc(x.v)}</p>${tm}<div class="two">${q.o.map((z,i)=>`<button data-a="bo" data-i="${i}">${q.lv===1?rb(z,ITEM[BZ[z]].p,'cz'):`<span class="ho" lang="zh-CN">${z}</span>`}</button>`).join('')}</div>`;
  case 'card':return `${k(q.card?'Đọc thẻ lộ trình':'Hiểu chữ trên màn hình')}<p class="q">${q.cmd}</p>${q.card?route(q.lv):''}${bopts(q,hanOr).replace(' one',q.card?'':' one')}`;
  case 'pick':return `${k('Chọn một dòng')}<p class="q">${q.cmd}</p><div class="sim">${q.o.map(([a,b],i)=>`<button class="rowb" data-a="bo" data-i="${i}" lang="zh-CN"><b>${a}</b><span>${b}</span></button>`).join('')}</div><p class="dim cap">Mô phỏng để luyện, tên quán và số liệu là ví dụ.</p>`;
  case 'ime':return `${k('Gõ pinyin không dấu, rồi chọn đúng chữ Hán')}<p class="q">Bạn muốn ${q.cmd}</p><input id="ime" type="text" name="tim-cho" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Gõ pinyin" placeholder="${TOUCH?'Chạm vào đây để gõ':'Gõ ở đây'}"><div id="cand" class="cand" aria-live="polite"></div><div class="row"><button class="go" data-a="imeok">Chấm</button><button class="txt" data-a="imeno">Không nhớ, xem đáp án</button></div><p class="dim">Dùng bàn phím 拼音 thì chọn chữ ngay trên bàn phím. Dùng bàn phím chữ cái thì chọn chữ hiện ra dưới ô.</p>`;
  case 'read':{q.o??=shuf([x.v,...shuf([...new Set(Object.values(BZ).map(i=>ITEM[i].v))].filter(v=>v!==x.v)).slice(0,3)]);q.k=q.o.indexOf(x.v);return `<p class="kind">${q.lab||'Baidu Maps: chữ này nghĩa là gì?'}</p><p class="zh" lang="zh-CN">${esc(x.z)}</p><div class="two one">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
  }return ask1(q)};
/* chấm: đúng thì tự qua câu, sai thì chỉ chỗ đúng rồi chờ. you: mã chữ đã chạm, msg: giải thích riêng */
function bans(ok,you,msg){const q=S.q,x=ITEM[q.id],ms=(performance.now()-q.t0)/1000;if(q.dn)return;q.dn=1;S.sum+=ok?1:0;S.cnt++;S.log.push([q,ok?1:0,['bm']]);
  if(!ok)note(['bm'],(ITEM[you]?ITEM[you].z+' → ':'')+(x?.z||q.r));
  if(x){if(!ok){mark(q.id,0);const m=day(S.day).miss??={};m[q.id]=(m[q.id]||0)+1}else if((st.s[q.id]||q.lv>1||q.t==='read')&&!q.re)mark(q.id,1)}
  $('.tick')?.classList.add('stop');if(ok&&q.lv===3)S.tm.push(ms);save();veTien();{const e=$('#ime');if(e){e.setAttribute('readonly','');e.blur();$('#cand').innerHTML=''}}
  document.querySelectorAll('#q button').forEach(b=>{b.disabled=true;if(b.dataset.w&&b.dataset.w===q.id||b.dataset.a==='opt'&&+b.dataset.i===q.k||q.o&&b.dataset.a==='bo'&&[].concat(q.o[+b.dataset.i])[0]===q.r)b.classList.add('y')});
  if(ok){const p=document.createElement('p');p.className='flash '+(q.lv===3&&ms>=3?'slow':'');p.setAttribute('role','status');p.textContent=q.lv===3?(ms<3?`Đúng, ${ms.toFixed(1)} giây`:`Đúng nhưng chậm: ${ms.toFixed(1)} giây`):q.t==='ime'?`Đúng: ${q.r}, ${q.sol.p}`:'Đúng';(q.t==='ime'?$('#cand'):$('#q')).append(p);
    if(q.lv===3&&ms>=3&&S.again&&!q.re)S.again(q);
    const w=n=>new Promise(r=>setTimeout(r,n)),z=auto&&!q.ex&&(q.t==='ime'?q.r:['tap','cmp'].includes(q.t)&&q.lv===2?x?.z:''); // đọc hết chữ rồi mới qua câu
    Promise.all([w(auto),z&&Promise.race([speak(z),w(2200)])]).then(()=>{if(S.q===q&&view.n==='lesson')next()});return}
  if(S.again)S.again(q);if(q.ev)document.querySelectorAll('#q [data-z]').forEach(e=>{if(q.ev.includes(e.dataset.z))e.classList.add('hl')});
  const y=ITEM[you],X=q.sol||x,el=document.createElement('div');el.className='res s0';
  el.innerHTML=`<h3>${you===DANGER&&q.id!==DANGER?'Dừng: nút này gọi xe ngay':'Sai'}</h3>${msg?`<p class="why">${esc(msg)}</p>`:y&&you!==q.id?`<p class="why">Bạn chạm <span lang="zh-CN">${esc(y.z)}</span>: ${esc(y.v)}.</p>`:''}${q.r&&X?.z!==q.r?`<p class="why">Đáp án: <b>${esc(q.r)}</b>${q.ev?'. Xem dòng viền xanh trên thẻ.':''}</p>`:''}${X?rb(X.z,X.p)+`<p class="vi">${esc(X.v)}</p>${X.n?`<p class="why">${esc(X.n)}</p>`:''}`+ears(X.z):''}<button class="go" data-a="next">Tiếp</button>`;
  $('#q').append(el);S.res={r:{s:0,tags:[]},x:X||{},raw:''};el.scrollIntoView({block:q.ev?'nearest':'end',behavior:'smooth'})}
/* ô gõ chữ: nhận cả bàn phím 拼音 (ra thẳng chữ Hán) lẫn bàn phím chữ cái */
const hz1=v=>v.replace(/[\s，。,.？?！!]/g,'');
function pyOK(v,q){const k=G.plain(v).replace(/[^a-z]/g,''),t=s=>s.replace(/[sfrxj]/g,'');if(k===q.py)return true;
  return /[^\x00-\x7f]/.test(v)&&t(k)===t(q.py)} // Telex biến s f r x j thành dấu: meishi -> meíhi
function imeIn(e){const q=S.q,v=hz1(e.value),c=$('#cand');if(q?.t!=='ime'||q.dn)return;
  if(v===q.r||q.alt.includes(v))return bans(true);
  if(HAN.test(v)){const w=q.w.find(x=>x[0]===v);c.innerHTML=`<p class="tip">${w?`${v}: ${w[1]}. Cùng âm nhưng sai chữ, xoá đi chọn chữ khác.`:'Chưa phải chữ cần tìm.'}</p>`;return}
  c.innerHTML=pyOK(e.value,q)?q.o.map((z,i)=>`<button data-a="bo" data-i="${i}" lang="zh-CN">${z}</button>`).join(''):''}
function imeOK(){const q=S.q,e=$('#ime'),v=hz1(e.value);if(q.dn)return;if(!v)return toast('Gõ vào ô đã.');
  if(v===q.r||q.alt.includes(v))return bans(true);
  if(HAN.test(v)){const w=q.w.find(x=>x[0]===v);return bans(false,'',w?`${v} là "${w[1]}". Cùng âm ${q.py} nhưng khác chữ.`:`Bạn gõ ${v}.`)}
  if(pyOK(e.value,q)){imeIn(e);return toast('Pinyin đúng rồi. Giờ chọn một chữ Hán ở dưới ô.')}
  bans(false,'',`Bạn gõ ${e.value.trim()}. Cần gõ ${q.py}.`)}

/* trang chính của phần */
VIEWS.bmap=()=>{const t=st.bm?.test,f=st.bm?.f;return `<div class="lesson"><div class="row"><button data-a="tab" data-k="home">Về</button><b>${[1,2,3,4].filter(bDone).length}/4 bài</b><span></span></div></div><section><h1 style="margin-top:20px">Dùng Baidu Maps</h1><p>Nhìn chữ Hán là biết bấm đâu. Màn hình trong bài là mô phỏng, không phải app Baidu.</p>
  <div class="legs">${[1,2,3,4].map(k=>{const L=st.bm?.l?.[k],n=bN[k]??=bsteps(k).length;return `<button data-a="bl" data-i="${k}"><b>Bài ${k}: ${BL(k).t.toLowerCase()}</b><em>${L?.done?'Xong':'10–15 phút'}</em><span>${BL(k).x.length} chữ, học ngày ${BDAY[k]}${L?.i?`. Đang dở, học tiếp từ bước ${L.i+1}`:''}</span><div class="bar"><i class="${L?.done?'f':''}" style="width:${L?.done?100:(L?.i||0)/n*100}%"></i></div></button>`}).join('')}
  <button data-a="bthi"><b>Thi cuối phần</b><em>${t?Math.round(t.sc*100)+'%':'Chưa thi'}</em><span>3 nhiệm vụ, không gợi ý. Đạt từ 80%</span></button></div>
  <h2>Luyện thêm</h2><div class="legs"><button data-a="bfast"><b>Chạm nhanh</b><em>${f?f.avg.toFixed(1)+' giây':''}</em><span>20 nút, mục tiêu dưới 3 giây mỗi nút</span></button><button data-a="broute"><b>Đọc thẻ lộ trình</b><em></em><span>机场站 → 深圳北站, 10 câu hỏi</span></button><button data-a="blook"><b>Chữ dễ nhầm</b><em></em><span>上车/下车, 进站口/出站口, 少步行/少换乘</span></button><button data-a="bbook"><b>Sổ tay Baidu Maps</b><em></em><span>Tra lại và sửa từng mục</span></button></div></section>`};const bN={};
/* sổ tay */
const bbl=i=>bl({...ITEM[i],id:i})+`<div class="ed">${unv(ITEM[i])?UN:''}<button data-a="edbd" data-i="${i}">Sửa</button></div>`;
const bbook=()=>`<p class="note">Thấy ${esc(ITEM[DANGER].z)} thì dừng tay: bấm là gọi xe ngay.</p>`+BM.l.map(l=>`<h2>${l.t}</h2>`+l.x.map(x=>bbl(x.id)).join('')).join('')+`<h2>Thẻ lộ trình mẫu</h2>${route(1)}<h2>Ghi nhớ</h2><p>¥63/人 là khoảng 63 tệ một người.</p><p>Gõ tìm kiếm: pinyin không dấu, viết liền, rồi chọn đúng chữ Hán.</p>`;
VIEWS.edbd=()=>{const c=ITEM[view.i],f=(k,l)=>`<label for="f${k}">${l}</label><textarea id="f${k}" rows="2" ${k==='z'?'lang="zh-CN"':''}>${esc(c[k])}</textarea>`;
  return `<section class="pad"><h1>Sửa mục Baidu Maps</h1>${f('z','Chữ Hán')}${f('p','Pinyin')}${f('v','Nghĩa tiếng Việt')}${f('n','Ghi chú')}${c.un?`<label class="ck"><input type="checkbox" id="fok" ${c.okd?'checked':''}> Tôi đã thấy đúng chữ này trong app</label>`:''}<p id="fe" class="why" role="alert"></p><p><button class="go" data-a="savebd">Lưu</button></p><p class="row eq"><button data-a="bbook">Thôi</button>${st.be?.[view.i]?.z?'<button data-a="undobd">Về bản gốc</button>':''}</p></section>`};

/* ---------- tiến độ ---------- */
VIEWS.stat=()=>{const TOTAL=dayList().reduce((a,n)=>a+dayGoal(n),0),tot=dayList().reduce((a,n)=>a+mins(n),0),e=Object.entries(st.e).filter(([k,x])=>TG[k]&&x.n>0&&k!=='word'&&k!=='miss').sort((a,b)=>b[1].n-a[1].n).slice(0,5),seen=Object.keys(st.s).length;
  return `<header class="top"><h1>Tiến độ</h1><div class="kpi"><div><b>${Math.round(tot)}</b><span>phút đã học, trên ${TOTAL}</span></div><div><b>${mastered()}</b><span>câu đã thuộc, trên ${seen} câu đã gặp</span></div></div><p>Thuộc = trả lời đúng ở ít nhất hai lần, cách nhau từ 8 tiếng.</p></header>
  <section><h2>5 lỗi hay mắc nhất</h2>${e.length?e.map(([k,x])=>`<div class="err"><b><span>${TG[k][0]}</span><span>${x.n} lần</span></b>${TG[k][1]?`<p>${TG[k][1]}</p>`:''}<p class="dim">Gần nhất: ${esc(x.ex)}</p></div>`).join(''):'<p>Chưa có lỗi nào được ghi. Câu quên hẳn không tính ở đây, chỉ tính lỗi lặp lại.</p>'}
  <h2>Từng ngày</h2><div class="legs">${dayList().map(n=>{const m=mins(n),g=dayGoal(n),t=st.d[n]?.test;return `<button data-a="day" data-n="${n}"><b>${n?'Ngày '+n:'Tối 31/12'}</b><em>${Math.round(m)}/${g} phút</em><span>${n&&n<7?(t?`Thi ${Math.round(t.sc*100)}%`:'Chưa thi'):'Không thi'}</span><div class="bar"><i style="width:${Math.min(100,m/g*100)}%"></i></div></button>`}).join('')}</div></section>`};

/* ---------- cài đặt ---------- */
const acc=()=>cloud()?`<h2>Tài khoản</h2><p>Đang đăng nhập: <b>${esc(cloud().mail)}</b></p><p class="dim" id="sync">${sync}</p><div class="row eq"><button data-a="syncnow">Đồng bộ ngay</button><button data-a="logout">Đăng xuất</button></div>`
:`<h2>Đăng nhập</h2><p>Đăng nhập cùng một tài khoản trên máy tính và điện thoại để học tiếp ở máy nào cũng được.</p>${CLOUD.expired?'<p class="note">Phiên đăng nhập đã hết, đăng nhập lại nhé.</p>':''}<form id="lf"><label for="lm">Email</label><input id="lm" type="email" autocomplete="username" autocapitalize="none" required><label for="lp">Mật khẩu</label><input id="lp" type="password" autocomplete="current-password" required><p id="le" class="why" role="alert"></p><p><button class="go" type="submit">Đăng nhập</button></p></form>`;
document.addEventListener('submit',async e=>{if(e.target.id!=='lf')return;e.preventDefault();const b=e.target.querySelector('button'),er=$('#le');b.disabled=true;er.textContent='';
  try{await CLOUD.login($('#lm').value.trim(),$('#lp').value);sent='';await push();theme();render();toast('Đã đăng nhập. Tiến độ hai máy đã gộp.')}
  catch(x){er.textContent=x.status===400?'Sai email hoặc mật khẩu.':x.status===429?'Thử quá nhiều lần. Đợi vài phút rồi thử lại.':x.status?'Máy chủ báo lỗi '+x.status+'. Thử lại sau.':'Không nối được máy chủ. Kiểm tra mạng rồi thử lại.';b.disabled=false}});
VIEWS.set=()=>`<header class="top"><h1>Cài đặt</h1></header><section>
${window.CLOUD?.on?acc():''}<h2>Giao diện</h2><div class="lv">${[['','Theo máy'],['light','Sáng'],['dark','Tối']].map(([k,t])=>`<button data-a="theme" data-k="${k}" class="${st.set.theme===k?'on':''}">${t}</button>`).join('')}</div>
<h2>Mức gợi ý</h2><div class="lv">${[1,2,3].map(i=>`<button data-a="lv" data-n="${i}" class="${st.h.lv===i?'on':''}">${LV[i]}</button>`).join('')}</div><p class="dim">Tự lên mức khi 10 đến 15 câu gần nhất đạt trên 80%. Muốn hạ thì bấm ở đây.</p>
<h2>Giọng đọc</h2>${window.GIONG?.n?`<label for="ai">Giọng đọc bài học</label><select id="ai"><option value="1" ${st.set.ai!==0?'selected':''}>Vivian và Uncle Fu (giọng AI)</option><option value="0" ${st.set.ai===0?'selected':''}>Giọng của máy</option></select><p class="dim" id="giong">${GIONG.state}</p><p class="dim">Bài phân biệt thanh điệu luôn dùng giọng của máy, vì giọng AI đôi khi sai thanh. Từ lẻ nghe khác dấu pinyin thì tin pinyin.</p>`:''}${voices.length?`<label for="vo">Giọng zh-CN trên máy này</label><select id="vo"><option value="">Tự chọn giọng tốt nhất</option>${voices.map(v=>`<option value="${esc(v.voiceURI)}" ${v.voiceURI===st.set.voice?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`:'<p class="note">Chưa thấy giọng zh-CN trên máy này.</p>'}
<label for="ra">Tốc độ thường</label><select id="ra">${[[.85,'Hơi chậm'],[1,'Như người thật'],[1.15,'Nhanh, kiểu tài xế vội']].map(([v,t])=>`<option value="${v}" ${+st.set.rate===v?'selected':''}>${t}</option>`).join('')}</select>
<div class="play"><button data-a="say" data-z="你好，请问地铁站怎么走？">Thử thường</button><button data-a="say" data-slow="1" data-z="你好，请问地铁站怎么走？">Thử chậm</button></div>
<p class="dim">Không nghe gì: gạt công tắc im lặng, tăng âm lượng. Đừng tải thêm giọng Nâng cao trong iPhone: Safari thường không cho app này dùng giọng tải thêm.</p>
<h2>Vì sao học kiểu này</h2><div class="why2"><p><b>Tự nhớ ra rồi nói, không đọc lại.</b> Tự kiểm tra và học rải ra là hai cách được chấm cao nhất trong 10 cách học (Dunlosky, 2013).</p><p><b>Gọi lại nhiều buổi.</b> Nhớ đúng một lần ở mỗi buổi trong 3 buổi được 68%, nhớ đúng 3 lần trong một buổi chỉ được 26% (Rawson, 2018).</p><p><b>Ôn trước khi ngủ, gọi lại sáng hôm sau.</b> Nhóm ngủ giữa hai buổi học lại nhanh hơn và gần như không quên sau một tuần (Mazza, 2016).</p><p><b>Mỗi hội thoại đáp 3 lượt liền.</b> Lặp liền một bài giúp nói trôi hơn đổi bài liên tục (Suzuki, 2021).</p><p><b>Đổi kiểu bài liên tục.</b> Bài lặp đi lặp lại là một nguyên nhân gây chán hay gặp nhất khi học ngoại ngữ (Kruk và Pawlak). Nhưng câu sai thì lần sau vẫn phải tự gõ.</p><p><b>Nhận chữ không có pinyin, gom chữ cùng bộ.</b> Người mới học các chữ chung bộ gần nhau thì nhớ tốt hơn học rải rác (Xu, 2014). Nhớ ra rồi mới xem đáp án giúp nhớ mặt chữ hơn xem lại (Kang, 2010).</p><p><b>Đoán trước khi học.</b> Đoán nghĩa rồi mới xem đáp án giúp nhớ hơn, kể cả khi đoán sai.</p><p><b>Đua với chính mình.</b> Kỷ lục cá nhân giúp cố gắng hơn mà không phải so với ai. App không đếm chuỗi ngày: đứt chuỗi hay làm người ta bỏ luôn (Silverman, 2023).</p></div>
<h2>Trả lời bằng miệng</h2><p>Thêm bàn phím Tiếng Trung giản thể, bấm micro trên bàn phím rồi nói. iPhone nghe ra chữ nào thì app chấm chữ đó. Máy nghe ra đúng câu là dấu hiệu tốt, nhưng không phải điểm phát âm.</p>
<h2>Dữ liệu dự phòng</h2><p class="dim">${sync}</p><div class="row eq"><button data-a="export">Xuất file</button><button data-a="copy">Chép dữ liệu</button></div>
<label for="imf">Nhập từ file</label><input id="imf" type="file" accept=".json,application/json"><label for="imt">Hoặc dán dữ liệu đã chép</label><textarea id="imt" rows="3"></textarea><p><button data-a="import">Nhập, gộp với tiến độ hiện có</button></p>
${window.OFFLINE?`<h2>Dùng khi không có mạng</h2><p id="off">${OFFLINE.msg}</p><p class="dim">${cloud()?'Học không mạng vẫn lưu trên máy, có mạng thì tự đồng bộ.':'Tiến độ chỉ nằm trên máy này. Xuất file dự phòng trước khi xoá app.'}</p>`:`<h2>Sổ tay khi không có mạng</h2><p>claude.ai thường không mở được ở Trung Quốc đại lục bằng mạng nội địa. Tải sổ tay thành một file, lưu vào app Tệp, mở lúc nào cũng được.</p><p><button data-a="offline">Tải sổ tay ngoại tuyến</button></p>`}
<h2>Làm lại từ đầu</h2><p><button data-a="reset">${view.sure?'Bấm lần nữa: xoá hết tiến độ':'Xoá tiến độ'}</button></p></section>`;
async function saveFile(name,data){const d=window.claude?.use?await claude.use('downloads').catch(()=>null):null;
  if(d){try{await d.save({filename:name,data});toast('Đã đưa file sang máy.')}catch(e){toast(e.code==='declined'?'Bạn chưa đồng ý lưu file.':'Không lưu được file ở đây. Dùng nút "Chép dữ liệu" thay thế.')}return}
  if(window.claude?.use){toast('Chỗ này không cho tải file. Mở bằng Safari, hoặc dùng "Chép dữ liệu".');return}
  const f=window.OFFLINE&&new File([data],name,{type:name.endsWith('json')?'application/json':'text/html'});
  if(f&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')toast('Không chia sẻ được file. Dùng nút "Chép dữ liệu".')}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();toast('Đã tải '+name)}
function doImport(t){try{const j=JSON.parse(t);if(!j||j.v!==1||typeof j.s!=='object'||typeof j.d!=='object'||!j.h)throw 0;const r=st.r;st={...fresh(),...merge(st,{...j,r})};save();theme();render();toast(`Đã nhập: ${Object.keys(st.s).length} câu.`)}catch{toast('Dữ liệu này không đúng định dạng, tiến độ cũ vẫn giữ nguyên.')}}
const offline=()=>`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sổ tay tiếng Trung</title><style>body{font:18px/1.4 -apple-system,sans-serif;margin:16px;color:#000;background:#fff}h1{font-size:30px}h2{font-size:24px;background:#2a5db8;color:#fff;margin:32px -16px 0;padding:12px 16px}div{padding:16px 0;border-bottom:1px solid #ccc}.zh{font-size:40px;font-weight:600;margin:8px 0}.rb{display:flex;flex-wrap:wrap;gap:6px .14em}.rb .g,.rb .c{display:inline-flex}.rb .c{flex-direction:column;align-items:center}.rb i,.rb b,.rb u{font-style:normal;text-decoration:none;white-space:nowrap;line-height:1.2}.rb b{font-weight:inherit}.rb i,.rb u{padding:0 2px}.rb i{font:500 max(15px,.5em)/1.25 -apple-system,system-ui,sans-serif;color:#2a5db8}.rb u{font:500 max(14px,.42em)/1.25 -apple-system,system-ui,sans-serif;color:#555}</style><h1>Sổ tay tiếng Trung</h1>${[{t:'Của tôi',x:mineC()},...BM.l.map(l=>({t:'Baidu Maps: '+lc(l.t),x:l.x.map(x=>ITEM[x.id])})),...book].map(b=>`<h2>${b.t}</h2>${b.x.map(x=>`<div>${esc(x.t?x.t+': ':'')}${esc(x.v)}${rb(x.z,x.p)}${x.n&&x.t?`<br><small>${esc(x.n)}</small>`:''}</div>`).join('')}`).join('')}</html>`;

/* ---------- bấm ---------- */
const dump=()=>JSON.stringify({...st,c:mineC()}); // kèm cả thẻ địa chỉ, để bản ngoại tuyến nhận được
const ACT={
 tab:b=>go(b.dataset.k),day:b=>{cur=+b.dataset.n;go('home')},
 part:b=>{const p=b.dataset.p;if(p==='4')go('dlgs',{day:cur});else ({b1:()=>lesson(1),b2:()=>lesson(2),b3:()=>lesson(3),b4:()=>lesson(4),bt:bthi,br:routeDay,1:part1,2:part2,3:part3,5:role,thi:test,7:part7,8:part8,nd:partND,tr:truyen})[p](cur)},
 more:b=>+b.dataset.p===2?drill(cur):extra(cur),
 redo:()=>redo?.(),dlg:b=>{const i=+b.dataset.i;if(heard(cur,i))return dialog(cur,i);if(day(cur).hk?.[i+':xong'])return ACT.dpre(b);hocDlg(cur,i)},hoc:b=>hocDlg(cur,+b.dataset.i,1),xem:b=>{const d=b.dataset,rl=!!d.rl;go('xem',{day:cur,i:+d.i,kq:!!d.kq,rl});run={day:cur,part:rl?5:4};last=NOW()},dpre:b=>{go('pre',{day:cur,i:+b.dataset.i});run={day:cur,part:4};last=NOW()},dgo:b=>{(day(cur).pre??={})[b.dataset.i]=1;save();dialog(cur,+b.dataset.i)},preall,done4:()=>finishPart(cur,4,'Đã qua hết tình huống của ngày.'),done5:()=>finishPart(cur,5,'Đóng vai xong.'),test:()=>test(cur),
 quit:()=>{if(S.fin)return live();const s=S;save();if(s.part==='bd'){go('home');return toast(s.bx?'Bài thi dở không tính, lần sau thi lại từ đầu.':'Đã lưu chỗ đang học.')}if(s.part===2&&(s.res||s.q?.game&&!s.pend)&&s.next)s.next();if(s.part==='ch')return go('home');const p=s.slot||s.part;if(!s.exam&&p!==2&&secs(s.day,p)>=goal(s.day,p)*60)return finishPart(s.day,p,`Trả lời ${s.cnt} câu, được ${s.sum} điểm.`);go(s.part===4?'dlgs':'home',{day:s.day});toast(s.exam?'Bài thi dở không tính, lần sau thi lại từ đầu.':s.g?'Đã lưu các câu vừa đáp. Tình huống này chơi lại từ đầu.':'Đã lưu chỗ đang học.')},
 next:()=>next(),back,live,fwd:()=>S.rv+1<S.hist.length?review(S.rv+1):live(),check:()=>{const v=$('#ans').value;if(!v.trim())return toast('Gõ câu trả lời đã.');grade(v)},
 giveup:()=>{const q=S.q,x=q.t==='dict'||q.vt==='dict'?q.it:ITEM[q.id];if(x)finish({s:0,tags:['word'],m:'Chưa nhớ thì xem, nói theo hai lần. Câu này sẽ quay lại.'},x,'');else grade('')},
 opt:b=>{if(S.part==='bd'){const i=+b.dataset.i;if(i!==S.q.k)b.classList.add('n');return bans(i===S.q.k,'',i===S.q.k?'':'Bạn chọn: '+S.q.o[i]+'.')}const q=S.q,i=+b.dataset.i,k=q.t==='pair'?q.i:q.k,ok=i===k;document.querySelectorAll('.two button').forEach((e,j)=>{e.disabled=true;if(j===k)e.className='y';else if(j===i)e.className='n'});
   if(q.t==='mc'){if(!ok)return finish({s:0,tags:['word'],m:'Bạn chọn: '+q.o[i]+'. Nghe lại, đọc theo hai lần.'},mcX(q),'');S.sum++;S.cnt++;S.log.push([q,1,[]]);veTien();const w=n=>new Promise(r=>setTimeout(r,n)),doc=laTu(q)&&auto;if(laTu(q))hien();Promise.all([w(auto),doc&&Promise.race([speak(mcX(q).z),w(2200)])]).then(()=>{if(S.q===q&&view.n==='lesson')next()});return}
   if(q.t==='dap'){const x={...ITEM[q.r],n:''};if(!ok)return finish({s:0,tags:['ear'],m:`Họ nói: ${q.x.v} Bạn đáp: ${ITEM[q.o[i]].v} Câu hợp là câu dưới đây.`},x,'');S.sum++;S.cnt++;S.log.push([q,1,[]]);const w=n=>new Promise(r=>setTimeout(r,n));Promise.all([w(auto),auto&&Promise.race([speak(x.z),w(4000)])]).then(()=>{if(S.q===q&&view.n==='lesson')next()});return}
   if(['tai','trong','loi','du','mat'].includes(q.t)){const o=q.o[i],x=q.t==='du'?{z:q.z,p:q.p,v:q.vi}:q.t==='trong'?{z:q.sz,p:q.sp,v:q.v}:{...ITEM[q.id],n:''};return finish({s:ok?1:0,tags:ok?[]:[q.t==='du'?'price':q.t==='tai'?'ear':'word'],m:q.t==='du'?`Giá ${te(q.v)}, ví có ${q.co.toLocaleString('vi')} tệ.`:ok?'':q.t==='loi'?`Từ sai là ${q.o[q.k][0]}.`:`Bạn chọn ${o[0]}${o[2]?': '+o[2]:''}.`},x,'')}
   const t=q.t==='read'?'bm':q.t==='mean'?'ear':q.t==='tone'?'tone':pairTag(q),x=q.t==='read'?ITEM[q.id]:q.t==='tone'||q.t==='mean'?{z:q.z,p:q.p,v:q.v||''}:{z:q.o[k][0],p:q.o[k][1],v:q.o[k][2]};finish({s:ok?1:0,tags:ok?[]:[t],m:ok?'':TG[t][1]},x,'')},
 hien:()=>{const z=$('.tron')?.dataset.z;hien();if(z)speak(z)},
 say:b=>speak(b.dataset.z,b.dataset.slow),rec:record,mine,ab:b=>ab(b.closest('.rec').dataset.z),
 lv:b=>{st.h.lv=+b.dataset.n;st.h.w=[];save();if(view.n==='lesson'){S.q.chips=null;draw()}else render()},
 mineok:b=>{const {raw,r}=S.res,id=S.q.id;(st.x[id]??=[]).push(raw);S.sum+=1-r.s;S.log.at(-1)[1]=1;const ms=day(S.day).miss;if(ms?.[id])ms[id]--;for(const t of r.tags)if(st.e[t])st.e[t].n=Math.max(0,st.e[t].n-1);const o=st.s[id];st.s[id]=[2,NOW()+GAP[2],NOW(),o[3]+1,Math.max(0,o[4]-1)];save();b.remove();toast('Đã ghi nhận, lần sau câu này tính đúng.')},
 topic:b=>{topic=+b.dataset.i;find='';const x=$('.scroll').scrollLeft;render();$('.scroll').scrollLeft=x},
 big:b=>{bigX=allB().find(x=>x.id===b.dataset.id);flip=false;big()},flip:()=>{flip=!flip;big()},shut:()=>{$('#big').hidden=true;hush()},
 edit:b=>go('edit',{i:+b.dataset.i}),
 savecard:()=>{const c={};for(const k of 'tzpvn')c[k]=$('#f'+k).value.trim();if(!c.z||!c.t){$('#fe').textContent='Cần ít nhất tên thẻ và chữ Hán.';return}st.c=structuredClone(mineC());if(view.i<0)st.c.push(c);else st.c[view.i]=c;save();topic=0;find='';go('book');toast('Đã lưu thẻ.')},
 delcard:()=>{if(!view.del){view.del=1;$('[data-a=delcard]').textContent='Bấm lần nữa để xoá';return}st.c=mineC().filter((_,i)=>i!==view.i);save();go('book')},
 bm:()=>go('bmap'),bl:b=>lesson(+b.dataset.i),bfast:fast,broute:readRoute,blook:look,bthi,bbook:()=>{topic=1;find='';go('book')},
 sim:b=>bans(b.dataset.w===S.q.id,b.dataset.w),
 bo:b=>{const q=S.q,o=q.o[+b.dataset.i],v=Array.isArray(o)?o[0]:o;b.classList.add(v===q.r?'y':'n');const w=q.t==='ime'&&q.w.find(x=>x[0]===v);bans(v===q.r,BZ[v],w?`${v} là "${w[1]}". Cùng âm ${q.py} nhưng khác chữ.`:v===q.r||BZ[v]?'':'Bạn chọn: '+v+'.')},
 imeno:()=>bans(false,'','Chưa nhớ thì xem lại, câu này sẽ quay lại.'),imeok:()=>imeOK(),
 edbd:b=>go('edbd',{i:b.dataset.i}),
 savebd:()=>{const c={at:NOW()};for(const k of 'zpvn')c[k]=$('#f'+k).value.trim();if($('#fok')?.checked)c.okd=1;if(!c.z||!c.v){$('#fe').textContent='Cần có chữ Hán và nghĩa.';return}
  if(!split3(c.z,c.p).ok&&!view.sure){view.sure=1;$('#fe').textContent='Pinyin chưa khớp với chữ Hán. Xem lại, hoặc bấm Lưu lần nữa để giữ nguyên.';return}
  (st.be??={})[view.i]=c;save();ACT.bbook();toast('Đã lưu.')},
 undobd:()=>{st.be[view.i]={at:NOW()};save();ACT.bbook();toast('Đã về bản gốc.')},
 theme:b=>{st.set.theme=b.dataset.k;save();theme();render()},
 export:()=>saveFile('tieng-trung-du-phong.json',dump()),
 copy:async()=>{const t=dump();try{await navigator.clipboard.writeText(t);toast('Đã chép. Dán vào Ghi chú để giữ.')}catch{const a=$('#imt');a.value=t;a.select();toast('Không tự chép được. Dữ liệu ở ô bên dưới, chọn hết rồi chép.')}},
 import:()=>{const t=$('#imt').value;t.trim()?doImport(t):toast('Dán dữ liệu vào ô trước.')},
 offline:()=>saveFile('so-tay-tieng-trung.html',offline()),
 syncnow:()=>{sent='';push().then(()=>toast(sync))},
 logout:async()=>{await push();await CLOUD.logout();sync='Đang lưu trên máy này.';render();toast('Đã đăng xuất. Tiến độ vẫn còn trên máy này.')},
 reset:()=>{if(!view.sure){view.sure=1;$('[data-a=reset]').textContent='Bấm lần nữa: xoá hết tiến độ';return}const {c,set,be}=st;st={...fresh(),r:NOW(),c,set,...(be&&{be})};save();go('home');toast('Đã xoá tiến độ. Thẻ của bạn vẫn còn.')}
};
/* ---------- đổi kiểu bài ----------
   Cùng một câu cần nhớ nhưng hỏi bằng nhiều cách. Tự gõ vẫn là kiểu chính; câu nào sai thì lần sau luôn phải tự gõ.
   Kiểu chọn đáp án dễ hơn tự nhớ, nên đúng thì chỉ giữ tới ô 2 của lịch ôn, không tính là đã thuộc. */
const NHE=['tai','trong','loi','xep','mat'],VARY=[1,2,7,8],PATOF={};for(const d of days)for(const p of d.pats)for(const x of p.s)PATOF[x.id]=p;
const J=w=>w.map(a=>a[0]).join('');
const knownW=()=>Object.keys(st.s).map(i=>ITEM[i]).filter(x=>x?.k==='w');
// từ đã học cùng ngày, dùng làm đáp án nhiễu: không lôi từ chưa dạy ra
const learnedW=x=>{const D=done2(x.d);return words(x.d).filter(y=>y.z!==x.z&&y.v!==x.v&&!y.z.includes(x.z)&&!x.z.includes(y.z)&&(st.s[y.id]||D['teach:'+y.id]))};
// chỗ trống của mẫu câu và các từ thay vào được, lấy từ mấy câu cùng mẫu
function slot(x){const P=PATOF[x.id];if(!P)return null;const O=P.s.filter(y=>y.id!==x.id),all=y=>y.w.map(a=>a[0]);const i=x.w.findIndex(a=>HAN.test(a[0])&&!O.every(y=>all(y).includes(a[0])));if(i<0)return null;
  const alt=[];for(const y of O)for(const a of y.w)if(HAN.test(a[0])&&!all(x).includes(a[0])&&!alt.some(b=>b[0]===a[0]))alt.push(a);return alt.length>1?{i,alt}:null}
const near=(L,x)=>shuf(L).sort((a,b)=>Math.abs(a.z.length-x.z.length)-Math.abs(b.z.length-x.z.length));
function make(f,x){const base={id:x.id,x:null,z:null};
  if(f==='tai'){const L=near(learnedW(x),x).slice(0,2);if(L.length<2)return null;const o=shuf([x,...L]);return {...base,z:x.z,o:o.map(y=>[y.z,y.p,y.v]),k:o.indexOf(x)}}
  if(f==='mat'){const L=near(learnedW(x),x).slice(0,2);if(L.length<2)return null;const o=shuf([x,...L]);return {...base,o:o.map(y=>[y.v]),k:o.indexOf(x)}}
  if(f==='trong'){let w,i,alt,v,p,z;if(x.k==='w'){const e=exOf(x);if(!e)return null;i=e.w.findIndex(a=>a[0]===x.z);if(i<0)return null;({w,v,p,z}=e);alt=near(learnedW(x),x).filter(y=>!w.some(a=>a[0]===y.z)).slice(0,2).map(y=>[y.z,y.p])}
    else{const s=slot(x);if(!s)return null;({w,v,p,z}=x);i=s.i;alt=shuf(s.alt).slice(0,2)}
    if(alt.length<2)return null;const o=shuf([w[i],...alt]);return {...base,w,i,v,sz:z,sp:p,o,k:o.indexOf(w[i])}}
  if(f==='loi'){const s=x.w.length>2&&slot(x);if(!s)return null;const a=pick(s.alt);return {...base,o:x.w.map((b,j)=>j===s.i?a:b),k:s.i,v:x.v}}
  if(f==='xep'){if(x.w.length<3)return null;const s=x.id&&slot(x),o=mix(x.w);if(s)o.splice(rnd(0,o.length),0,pick(s.alt));return {...base,z:x.z,o,du:s?1:0,sel:[]}}}
function vary(q){if(!q||S.exam||q.re||q.turn)return q;
  if(q.t==='dict'&&S.part===3&&q.it.w&&Math.random()<.45){const m=make('xep',{...q.it,id:null});return m?{...q,...m,id:q.id,t:'xep',vt:'dict'}:q}
  if(q.t==='price'&&S.part===3&&q.v&&Math.random()<.4){const N=[5,10,20,50,100,150,200,300,500,1000,2000,5000,10000],lo=N.filter(n=>n<q.v).pop(),hi=N.find(n=>n>q.v),co=Math.random()<.5&&lo?lo:hi;return {t:'du',z:q.z,p:q.p,vi:q.vi,v:q.v,co,o:['Đủ','Không đủ'],k:co>=q.v?0:1}}
  if(q.t!=='say'||!VARY.includes(S.part)||S.sai?.[q.id]||S.part===7&&day(S.day).miss?.[q.id])return q; // câu đã sai thì phải tự gõ
  const x=ITEM[q.id],F=S.kieu??=[],nhe=x.k==='w'?['tai','trong','mat']:x.k==='p'?['xep','trong','loi']:[],last=F.slice(-2);
  let f='say';if(nhe.length&&(Math.random()<.45||last.length>1&&last.every(y=>y==='say')))f=pick(nhe.filter(y=>y!==last.at(-1)));
  const m=f!=='say'&&make(f,x);F.push(m?f:'say');if(!m)return q;
  return {...q,...m,t:f,vt:'say',lab0:q.lab,lab:(q.lab||'').match(/^Cụm [^.]*\. /)?.[0]||''}}
// trả câu về dạng gốc để hỏi lại
const goc=q=>q.vt==='dict'?{t:'dict',it:q.it,id:q.id}:q.vt?{t:q.vt,id:q.id,lab:q.lab0&&q.lab0.replace('Dùng mẫu vừa học, nói','Nói lại')}:q;
/* đoán trước khi học: đoán sai vẫn giúp nhớ từ vừa đoán. Không tính điểm */
function doan(q){if(q?.t!=='teach'||S.part!==2||q.x.k!=='w'||newW().cu[q.x.id]||S.pend||(S.nd_=(S.nd_||0)+1)%2)return null;const x=q.x,L=words(S.day).filter(y=>y.v!==x.v);if(L.length<3)return null;
  const o=shuf([x.v,...shuf([...new Set(L.map(y=>y.v))]).slice(0,2)]);return {t:'doan',x,z:x.z,o,k:o.indexOf(x.v),game:1,lab:(q.lab||'').match(/^Cụm [^.]*\. /)?.[0]||''}}
/* hai trò ngắn xen giữa bài, đua với chính mình */
const pb=()=>st.pb??={};
const giay=s=>s.toFixed(1).replace('.',',');
function cap(){const L=[],W=shuf(knownW());for(const x of W)if(L.length<5&&!L.some(y=>y.z===x.z||y.v===x.v))L.push(x);return L.length<5?null:{t:'cap',L,R:shuf(L),game:1,ok:{},sel:null,sai:0}}
const dua=()=>{const W=[...new Map(knownW().map(x=>[x.v,x])).values()];return W.length<6?null:{t:'dua',W,game:1,n:0,sai:0,run:0}};
function giaiLao(){if(!VARY.includes(S.part)||S.exam||S.pend)return null;S.gl??=S.i;if(S.i-S.gl<12)return null;S.gl=S.i;S.gk=(S.gk||0)+1;return (S.gk%2?cap:dua)()}
function lay1(){if(S.pend){const q=S.pend;S.pend=null;return q}const g=giaiLao();if(g)return g;const q=S.next(),d=doan(q);if(d){S.pend=q;return d}return vary(q)}
const bo='<button class="txt" data-a="next">Bỏ qua</button>';
const ask2=ask;ask=q=>{const lv=st.h.lv,kd=t=>`<p class="kind">${q.lab||''}${t}</p>`,tile=(a,d)=>`<button ${d} class="tk">${lv===1?rb(a[0],a[1],'zc'):`<span class="zc1" lang="zh-CN">${esc(a[0])}</span>`}</button>`;let h;
  switch(q.t){
  case 'mat':{const x=ITEM[q.id];h=`${kd('Nhận mặt chữ: nghĩa là gì?')}${tron(x.z,x.p)}<div class="two one">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>`;break}
  case 'bo':h=`${kd('')}<div class="hero bo"><p class="zh" lang="zh-CN">${q.b}</p><p class="vi">Bộ này gợi nghĩa: ${q.ten}</p></div><div class="list bol">${q.L.map(({c,x,a})=>`<button data-a="say" data-z="${esc(x.z)}"><b lang="zh-CN">${c}</b><span>${rb(x.z,x.p,'zc')}</span><span>${esc(x.v)}${a?`<small>Gợi âm: ${a[0]} ${a[1]}</small>`:''}</span></button>`).join('')}</div><button class="go" data-a="next">Tiếp</button>`;break;
  case 'tai':h=`${kd('Nghe, rồi chọn đúng chữ')}${loa(q.z)}<div class="two one">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}" class="tc"><span class="zc1" lang="zh-CN">${esc(o[0])}</span></button>`).join('')}</div>`;break;
  case 'trong':h=`${kd('Điền chỗ trống')}<p class="q">${esc(q.v)}</p><div class="cau">${q.w.map((a,j)=>j===q.i?'<span class="lo">？</span>':rb(a[0],a[1],'zc')).join('')}</div><div class="two one">${q.o.map((a,i)=>`<button data-a="opt" data-i="${i}" class="tc">${rb(a[0],a[1],'zc')}</button>`).join('')}</div>`;break;
  case 'loi':h=`${kd('Bắt lỗi: một từ trong câu bị tráo. Chạm vào từ sai.')}<p class="q">Ý muốn nói: ${esc(q.v)}</p><div class="two tks">${q.o.map((a,i)=>`<button data-a="opt" data-i="${i}" class="tk">${rb(a[0],a[1],'zc')}</button>`).join('')}</div>`;break;
  case 'xep':{const x=q.vt==='dict'?q.it:ITEM[q.id];h=`${kd((q.ct?'':q.vt==='dict'?'Nghe, rồi xếp lại câu vừa nghe':'Xếp thành câu')+(q.du?'. Thừa một từ.':''))}${q.vt==='dict'&&!q.ct?'':`<p class="q">${esc(x.v)}</p>`}${q.ct?'':ears(x.z)}<div class="xl1" aria-label="Câu của bạn">${q.sel.map(i=>tile(q.o[i],`data-a="xb" data-i="${i}"`)).join('')||'<span class="dim">Chạm các từ bên dưới theo thứ tự</span>'}</div><div class="tks">${q.o.map((a,i)=>q.sel.includes(i)?'':tile(a,`data-a="xt" data-i="${i}"`)).join('')}</div><div class="row" style="margin-top:12px"><button class="go" data-a="xc" ${q.sel.length?'':'disabled'}>Chấm</button><button class="txt" data-a="giveup">Không biết, xem đáp án</button></div>`;break}
  case 'du':h=`${kd('Nghe giá rồi quyết nhanh')}<p class="q">Trong ví có ${q.co.toLocaleString('vi')} tệ. Đủ trả không?</p>${loa(q.z)}<div class="two">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}" style="min-height:84px">${o}</button>`).join('')}</div>`;break;
  case 'doan':h=`${kd('Chưa học từ này. Đoán thử xem, sai không mất điểm.')}${hero(q.x.z,q.x.p)}${ears(q.x.z)}<p class="dim">Gợi ý: dòng nhỏ dưới chữ Hán là âm Hán Việt.</p><div class="two one">${q.o.map((o,i)=>`<button data-a="dd" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;break;
  case 'cap':h=`${kd('Giải lao: nối 5 cặp thật nhanh')}<p class="dim">${pb().cap?`Kỷ lục của bạn: ${giay(pb().cap)} giây.`:'Lần đầu, đặt kỷ lục đi.'} Nối sai cộng 3 giây.</p><div class="cap2"><div>${q.L.map((x,i)=>`<button data-a="gc" data-s="L" data-i="${i}"><span class="zc1" lang="zh-CN">${esc(x.z)}</span></button>`).join('')}</div><div>${q.R.map((x,i)=>`<button data-a="gc" data-s="R" data-i="${i}">${esc(x.v)}</button>`).join('')}</div></div><div id="gk">${bo}</div>`;break;
  case 'dua':h=`${kd('Giải lao: đua 45 giây')}<div id="gk"><p class="q">Chữ và nghĩa khớp nhau không?</p><p>${pb().dua?`Kỷ lục của bạn: ${pb().dua} câu đúng.`:'Lần đầu, đặt kỷ lục đi.'} Sai một câu trừ một.</p><button class="go" data-a="dgo2">Chạy</button><p>${bo}</p></div>`;break;
  case 'tdoan':h=`<p class="kind">Hết tập ${q.n}</p><p class="ke">${esc(q.h)}</p><p class="q">${esc(q.q)}</p><div class="two one">${q.o.map((o,i)=>`<button data-a="tg" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;break;
  default:h=ask2(q)}
  h=h.replace(/(<p class="kind">)Cụm [^.]*\. /,'$1');return (q.ke?`<p class="ke">${esc(q.ke)}</p>`:'')+h};
const ket=(h,p)=>{const e=$('#gk');if(e)e.innerHTML=`<div class="res s1"><h3>${h}</h3><p>${p}</p><button class="go" data-a="next">${S.part==='ch'?'Tiếp':'Học tiếp'}</button></div>`;e?.scrollIntoView({block:'nearest',behavior:'smooth'})};
const gs=id=>{const m=day(S.day).miss??={};m[id]=(m[id]||0)+1};
function duaNext(){const q=S.q,x=q.cur=pick(q.W.filter(y=>y!==q.cur)),dung=Math.random()<.5,y=dung?x:pick(q.W.filter(y=>y!==x));q.dung=dung;
  $('#gk').innerHTML=`<div class="tick t45"><i style="transform:scaleX(${Math.max(0,1-(performance.now()-q.at)/45000)})"></i></div><p class="row" style="justify-content:space-between"><b>${q.n} đúng</b><span class="dim">${q.run>2?q.run+' câu liền':''}</span></p>${st.h.lv===1?rb(x.z,x.p):`<p class="zh" lang="zh-CN">${esc(x.z)}</p>`}<p class="q">${esc(y.v)}</p><div class="two"><button data-a="ds" data-v="1" style="min-height:84px">Khớp</button><button data-a="ds" data-v="0" style="min-height:84px">Không khớp</button></div>`}
function duaHet(){const q=S.q,d=Math.max(0,q.n-q.sai),cu=pb().dua||0;q.het=1;if(d>cu)pb().dua=d;save();ket(d>cu?(cu?'Kỷ lục mới':'Kỷ lục đầu tiên'):`${d} điểm`,`${q.n} đúng, ${q.sai} sai, còn ${d} điểm.${d>cu?(cu?` Lần trước ${cu}.`:''):` Kỷ lục vẫn là ${cu}.`}${q.sai?' Từ sai đã vào phần ôn tối.':''}`)}
Object.assign(ACT,{
 xt:b=>{S.q.sel.push(+b.dataset.i);draw()},xb:b=>{S.q.sel=S.q.sel.filter(i=>i!==+b.dataset.i);draw()},
 xc:()=>{const q=S.q,x=q.vt==='dict'?{...q.it,n:''}:ITEM[q.id],raw=q.sel.map(i=>q.o[i][0]).join('');document.querySelectorAll('#q .tk,[data-a=xc]').forEach(b=>b.disabled=true);
   const r=raw===J(x.w)?{s:1,tags:[],m:''}:G.sentence(raw,{z:x.z,a:x.a||[],n:x.n});finish(r,x,raw)},
 dd:b=>{const q=S.q,i=+b.dataset.i;if(q.dn)return;q.dn=1;document.querySelectorAll('.two button').forEach((e,j)=>{e.disabled=true;if(j===q.k)e.className='y';else if(j===i)e.className='n'});$('#q .kind').textContent=i===q.k?'Đoán trúng. Giờ học kỹ.':'Chưa trúng, nhưng đoán rồi sẽ dễ nhớ hơn.';setTimeout(()=>{if(S.q===q&&view.n==='lesson')next()},auto&&1500)},
 gc:b=>{const q=S.q;q.at??=performance.now();const s=b.dataset.s,i=+b.dataset.i;if(!q.sel||q.sel.s===s){document.querySelectorAll('.cap2 .on').forEach(e=>e.classList.remove('on'));b.classList.add('on');q.sel={s,i,b};if(s==='L')speak(q.L[i].z);return}
   const a=q.sel,l=q.L[s==='L'?i:a.i],r=q.R[s==='R'?i:a.i];q.sel=null;a.b.classList.remove('on');if(l!==r){q.sai++;gs(l.id);for(const e of [a.b,b]){e.classList.add('n');setTimeout(()=>e.classList.remove('n'),500)}return}
   for(const e of [a.b,b]){e.disabled=true;e.classList.add('y')}q.ok[l.id]=1;if(Object.keys(q.ok).length<5)return;
   const t=(performance.now()-q.at)/1000+q.sai*3,cu=pb().cap;q.het=1;if(!cu||t<cu)pb().cap=t;save();ket(!cu?'Kỷ lục đầu tiên':t<cu?'Kỷ lục mới':'Nối xong',`${giay(t)} giây${q.sai?`, tính cả ${q.sai*3} giây phạt`:''}.${cu?` ${t<cu?'Lần trước':'Kỷ lục'} ${giay(cu)} giây.`:''}`)},
 dgo2:()=>{const q=S.q;q.at=performance.now();duaNext();const iv=setInterval(()=>{if(S?.q!==q||view.n!=='lesson'||q.het)return clearInterval(iv);const l=1-(performance.now()-q.at)/45000,e=$('.t45 i');if(e)e.style.transform=`scaleX(${Math.max(0,l)})`;if(l<=0){clearInterval(iv);duaHet()}},250)},
 ds:b=>{const q=S.q;if(q.het)return;if((b.dataset.v==='1')===q.dung){q.n++;q.run++}else{q.sai++;q.run=0;gs(q.cur.id);toast(`${q.cur.z}: ${q.cur.v}`)}duaNext()},
 tg:b=>{const q=S.q;(st.tr??={})[q.n]=+b.dataset.i;save();next()},
 choi:b=>choi(b.dataset.k)});
/* chơi thêm, tự chọn */
const CHOI={cap:['Nối cặp','5 cặp chữ và nghĩa, đua với kỷ lục của bạn'],dua:['Đua 45 giây','Khớp hay không khớp, càng nhanh càng tốt'],xep:['Xếp câu','10 câu đã học, xáo từ, thừa một từ'],loi:['Bắt lỗi','10 câu đã học, mỗi câu bị tráo một từ']};
function choi(k){const P=shuf(Object.keys(st.s).map(i=>ITEM[i]).filter(x=>x?.k==='p')),q=k==='cap'?[0,0,0].map(cap):k==='dua'?[dua()]:P.map(x=>{const m=make(k,x);return m&&{...m,t:k,vt:'say',lab:''}}).filter(Boolean).slice(0,10);
  if(!q[0])return toast('Học thêm vài từ nữa rồi chơi.');const N=q.length;let i=0;
  open({day:cur,part:'ch',left:()=>`${Math.min(i,N)}/${N}`,next:()=>{i++;return q.shift()},end(){save();run=null;app.innerHTML=`<section class="pad"><h1>${CHOI[k][0]}: xong</h1>${S.cnt?`<p class="q">Đúng ${S.sum}/${S.cnt} điểm.</p>`:''}<p><button class="go" data-a="choi" data-k="${k}">Chơi lượt nữa</button></p><p class="row eq"><button data-a="tab" data-k="home">Về trang chính</button></p></section>`;scrollTo(0,0)}})}
const choiHome=()=>knownW().length<6?'':`<h2 class="ca"><span>Chơi thêm</span><span>Tự chọn</span></h2><div class="legs">${Object.entries(CHOI).map(([k,[t,s]])=>`<button data-a="choi" data-k="${k}"><b>${t}</b><em>${k==='cap'&&pb().cap?giay(pb().cap)+' giây':k==='dua'&&pb().dua?pb().dua+' điểm':''}</em><span>${s}</span></button>`).join('')}</div>`;
/* ---------- truyện ---------- */
const CAU={};for(const d of days){for(const p of d.pats)for(const x of p.s)CAU[x.z]??=x;for(const g of d.dlgs)for(const t of g.x)for(const a of t){CAU[a.z]??=a;CAU[a.u.z]??=ITEM[a.u.id]}}
// từ nào người học chưa gặp thì dạy trước cảnh dùng nó
function daGap(tru){const K=new Set();for(let n=0;n<=6;n++){if(!st.d[n])continue;const D=done2(n);for(const x of steps(n))if(D[sKey(x)])(x.t==='teach'?[x.x]:x.t==='voc'?x.L:x.t==='pat'?x.p.s.flatMap(s=>s.w.map(w=>({z:w[0]}))):[]).forEach(y=>K.add(y.z));days[n].dlgs.forEach((g,i)=>{if(heard(n,i)&&n+'_'+i!==tru)g.x.flat().forEach(a=>[...a.w,...a.u.w].forEach(w=>K.add(w[0])))})}return K}
function trSteps(n){const T=TRUYEN[n],K=daGap(),r=[],id=z=>CAU[z].id,truoc=TRUYEN[n-1],g=st.tr?.[n-1];
  r.push({t:'info',h:`<p class="kind">Tập ${n}/6</p><h2 style="margin-top:8px">${T.t}</h2>${truoc?`<p class="ke">Tập trước: ${esc(truoc.h)}</p>${g!=null?`<p><b>Bạn đoán:</b> ${esc(truoc.o[g])}. Xem có trúng không.</p>`:''}`:'<p>Truyện 6 tập, mỗi tối một tập. Bạn là nhân vật chính: nghe người ta nói, rồi tự đáp.</p>'}`});
  const H=T.b.map(b=>CAU[b.n]).filter(Boolean);
  for(const b of T.b){const N=CAU[b.n],R=CAU[b.r],L=wordsOf([N,R,...(b.x||[]).map(z=>CAU[z])].filter(Boolean),K);L.forEach(y=>K.add(y.z));
    for(let i=0;i<L.length;i+=6)r.push({t:'voc',L:L.slice(i,i+6),nd:1,lab:'Từ dùng trong cảnh sắp tới'});
    const ke=b.k,x=N&&{z:N.z,p:N.p,v:N.v,w:N.w,a:[],no:(b.x||[]).map(id)};
    if(b.m==='c')r.push({t:'dap',ke,z:N.z,x,r:R.id,lab:'Bạn đáp câu nào?'});
    else if(b.m==='g')r.push({t:'noi',ke,id:R.id,z:N.z,x,lab:'Nghe rồi tự đáp'});
    else if(b.m==='s')r.push({t:'say',ke,id:R.id,lab:'Tới lượt bạn nói'});
    else if(b.m==='so')r.push({t:'room',ke,z:b.n,p:b.p,vi:b.vi,v:b.v});
    else{const o=shuf([N.v,...shuf([...new Set(H.map(y=>y.v))].filter(v=>v!==N.v)).slice(0,2)]);r.push({t:'mean',ke,z:N.z,p:N.p,v:N.v,o,k:o.indexOf(N.v),chu:b.chu,lab:b.chu?'Mẩu giấy viết gì?':'Người ta vừa nói gì?'})}}
  r.push(T.q?{t:'tdoan',n,h:T.h,q:T.q,o:T.o}:{t:'info',h:`<h2>Hết</h2><p class="ke">${esc(T.h)}</p>`});return r}
function truyen(n){const all=trSteps(n),d=day(n);let i=0;
  open({day:n,part:'tr',left:()=>`${Math.min(i,all.length)}/${all.length}`,next:()=>all[i++],end(){const T=TRUYEN[n+1];finishPart(n,'tr',T?`Tập sau: ${T.t}.`:'Bạn đã đi hết truyện.')}})}
function extra(n){const q=shuf(known(7)).sort((a,b)=>st.s[a][0]-st.s[b][0]).slice(0,40).map(say);if(!q.length)return toast('Chưa có câu nào để ôn.');open({day:n,part:1,left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:x=>q.splice(3,0,{t:x.t,id:x.id}),end(){finishPart(n,1,'Hết lượt luyện thêm.')}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b);else if(!b&&e.target.closest('.sim')&&S?.q?.t==='tap'&&!S.q.dn&&view.n==='lesson')toast('Chỗ này chỉ để xem. Chạm vào ô có nền màu.')});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&(e.target.id==='ans'||e.target.id==='ime'||view.n==='lesson'&&S?.res&&e.target===document.body)){e.preventDefault();if(S.rv!=null)return;if(S.res)next();else if(S.q.t==='ime')imeOK();else ACT.check()}else if(e.key==='Escape'&&!$('#big').hidden)ACT.shut()});
// bàn phím 拼音: chữ chọn xong chỉ báo bằng compositionend
document.addEventListener('compositionend',e=>{if(e.target.id==='ime')setTimeout(()=>{if(e.target.isConnected)imeIn(e.target)},0)});
document.addEventListener('input',e=>{if(e.target.id==='ime'&&!e.isComposing)imeIn(e.target);if(e.target.id==='find'){find=e.target.value.trim();$('#blist').innerHTML=blist()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='vo'){st.set.voice=t.value;save()}if(t.id==='ai'){st.set.ai=+t.value;save()}if(t.id==='ra'){st.set.rate=+t.value;save()}if(t.id==='imf'&&t.files[0])t.files[0].text().then(doImport)});
render();
window.APP={make,vary,goc,cap,dua,trSteps,CAU,TRUYEN,ndSteps,mix,newW,wordsOf,nx:()=>next(),exOf,taught,done2,sKey,osteps,set auto(v){auto=v},bsteps,SIM,WS,BZ,RQ,words,idsOf,lesson,get st(){return st},set st(v){st=v},ITEM,gen,split3,rb,get S(){return S},queue,mark,steps,merge,parseNum,GAP,go,test,speak,get voices(){return voices},offline};
}
