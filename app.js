{
const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {days,book,cards,pairs}=DATA,TG=G.TAG;
const DAYS=['','Nhập cảnh, số, giá, giờ','Taxi, tàu điện, hỏi đường','Gọi món, dặn món, trả tiền','Mua sắm, mặc cả, đổi trả','Khách sạn, thuốc, sự cố','Làm quen, thi tổng hợp','Ôn câu sai rồi bay'];
const NAME=(p,n)=>p==1&&n===1?'Khởi động':PARTS[p][0];
const PARTS={1:['Ôn câu cũ'],2:['Từ và mẫu câu mới'],3:['Nghe và thanh điệu'],4:['Hội thoại có bất ngờ'],5:['Đóng vai, chỉ nghe'],thi:['Thi 15 câu'],7:['Ôn câu sai trong ngày']};
// lịch: [ca, phút, [[phần, phút]]]
const FULL=[['Ca sáng',90,[[1,25],[2,65]]],['Ca trưa',60,[[3,60]]],['Ca chiều',90,[[4,90]]],['Ca tối',60,[[5,30],['thi',15],[7,15]]]];
const DAY1=[['Ca sáng',90,[[1,10],[2,80]]],...FULL.slice(1)];
const plan=n=>n===1?DAY1:n===7?[['Ôn nhẹ',20,[[1,20]]]]:n===6?[['Ca sáng',90,[[1,10],[2,35],[4,30],['thi',15]]]]:FULL;
const parts=n=>plan(n).flatMap(c=>c[2]),dayGoal=n=>plan(n).reduce((a,c)=>a+c[1],0),TOTAL=[1,2,3,4,5,6,7].reduce((a,n)=>a+dayGoal(n),0);
const isDone=(n,p)=>p==='thi'?!!st.d[n]?.test:!!st.d[n]?.done?.[p],nextPart=n=>parts(n).map(x=>x[0]).find(p=>!isDone(n,p));
const hm=m=>m<60?m+' phút':(m/60|0)+' tiếng'+(m%60?' '+m%60:'');
const NOW=()=>Date.now(),MIN=6e4,HR=36e5;
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a},pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+(Math.random()*(b-a+1)|0);

/* ---------- mục lục câu ---------- */
const ITEM={};
for(const d of days){for(const x of d.items)ITEM[x.id]={...x,d:d.n};
  for(const p of d.pats)for(const x of p.s)ITEM[x.id]={...x,d:d.n};
  for(const g of d.dlgs)for(const t of g.x)for(const a of t)ITEM[a.u.id]={...a.u,k:'u',ks:a.u.k,d:d.n,said:a,v:a.u.v,b:g.b}}
const idsOf=n=>Object.values(ITEM).filter(x=>x.d===n&&x.k!=='u').map(x=>x.id);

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
    for(const t in p.t)q.t[t]=Math.max(q.t[t]||0,p.t[t]);q.p2=Math.max(q.p2||0,p.p2||0);q.done={...p.done,...q.done};for(const k of ['miss','dl','rl'])if(p[k]||q[k])q[k]={...p[k],...q[k]};
    if(p.test&&(!q.test||p.test.at>q.test.at)){q.test=p.test;q.weak=p.weak}}
  for(const k in o.e)if(!n.e[k]||o.e[k].n>n.e[k].n)n.e[k]=o.e[k];
  for(const k in o.x)n.x[k]=[...new Set([...(n.x[k]||[]),...o.x[k]])];
  if(!n.c)n.c=o.c;return n}
let saveT=0,busy=false,again=false,sync='Đang lưu trên máy này.',tryAt=0;
function save(){st.u=NOW();local();clearTimeout(saveT);saveT=setTimeout(push,2500)}
function local(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch{memOnly=true}}
// gộp bản trên tài khoản vào st tại chỗ, để bài đang học không bị đứt
function absorb(r){const m={...fresh(),...merge(st,r)};
  if(m.r!==st.r){st=m}else{for(const k in m)if(k==='d')for(const n in m.d)Object.assign(st.d[n]??={},m.d[n]);else if(k!=='h'||r.u>st.u)st[k]=m[k]}local()}
async function push(){if(busy){again=true;return}busy=true;
  try{if(!dbdoc)await connect();
    if(dbdoc){const s=await dbdoc.get();if(s.exists)absorb(JSON.parse(s.data().json)); // máy khác có thể vừa lưu
      if(st.u)await dbdoc.set({u:st.u,json:JSON.stringify(st)});sync='Đã lưu lên tài khoản Claude của bạn.'}
  }catch{sync='Chưa lưu được lên tài khoản, mới lưu trên máy này.'}
  busy=false;if(again){again=false;push()}}
async function connect(){if(!window.claude?.use||NOW()-tryAt<15000)return;tryAt=NOW();
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=db&&await user?.id();if(id)dbdoc=db.doc('data/users/'+id+'/progress')}
push().then(()=>{theme();if(view.n==='home'||view.n==='stat')render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(saveT);if(st.u)push()}});
function theme(){const r=document.documentElement;if(st.set.theme){r.dataset.theme=st.set.theme}else if(theme.own){delete r.dataset.theme}theme.own=!!st.set.theme}
theme();
const toast=m=>{const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2600)};

/* ---------- lặp lại ngắt quãng ---------- */
const GAP=[MIN,10*MIN,12*HR,36*HR,3*24*HR,5*24*HR]; // ô 0..5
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
function speak(t,slow){return new Promise(ok=>{if(!synth){toast('Trình duyệt này không có giọng đọc.');return ok()}
  loadV();synth.cancel();utt=new SpeechSynthesisUtterance(t.replace(/＿/g,''));utt.lang='zh-CN';const v=voice();if(v)utt.voice=v;utt.rate=slow?.55:st.set.rate;
  let done=0;const f=()=>{if(!done++)ok()};utt.onend=f;utt.onerror=f;setTimeout(f,1500+t.length*900);
  if(!v&&!speak.w){speak.w=1;toast('Máy chưa có giọng zh-CN. Xem cách tải trong Cài đặt.')}
  synth.speak(utt)})}

/* ---------- ghi âm ---------- */
let rec=null,clip=null,player=new Audio();
const recBox=z=>`<div class="rec" data-z="${esc(z)}"><div class="row eq"><button data-a="rec">Ghi âm</button><button data-a="mine" ${clip?.z===z?'':'disabled'}>Nghe tôi</button><button data-a="ab" ${clip?.z===z?'':'disabled'}>Mẫu → tôi</button></div><p>Tự so tai với giọng mẫu. App không đo được phát âm nên không chấm.</p></div>`;
async function record(b){const box=b.closest('.rec'),z=box.dataset.z,msg=box.querySelector('p');
  if(rec){rec.stop();return}
  synth?.cancel();
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){msg.textContent='Trình duyệt này không cho ghi âm.';return}
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){msg.textContent=e.name==='NotFoundError'?'Không thấy micro.':'Micro chưa được phép. Trong app Claude thì không ghi âm được: mở trang này bằng Safari, đăng nhập claude.ai rồi bấm Cho phép. Trang sẽ tải lại một lần.';return}
  const ch=[];rec=new MediaRecorder(s);rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
  const stop=setTimeout(()=>rec?.stop(),20000);
  rec.onstop=()=>{clearTimeout(stop);s.getTracks().forEach(t=>t.stop());const type=rec.mimeType;rec=null;if(clip)URL.revokeObjectURL(clip.url);
    clip={z,url:URL.createObjectURL(new Blob(ch,{type}))};if(!box.isConnected)return;b.textContent='Ghi lại';b.className='';box.querySelectorAll('button').forEach(x=>x.disabled=false);msg.textContent='Bấm "Mẫu → tôi" để nghe liền hai bản.'};
  rec.start();b.textContent='Dừng';b.className='live';msg.textContent='Đang ghi, tối đa 20 giây.'}
const mine=()=>{player.src=clip.url;return player.play().catch(()=>toast('Bấm "Nghe tôi" thêm lần nữa.'))};
async function ab(z){player.src=clip.url;player.muted=true;player.play().then(()=>{player.pause();player.muted=false;player.currentTime=0}).catch(()=>{player.muted=false});await speak(z);player.muted=false;mine()}

/* ---------- giờ học ---------- */
let last=NOW(),run=null; // run: {day,part}
for(const e of ['pointerdown','keydown'])addEventListener(e,()=>last=NOW(),true);
setInterval(()=>{if(!run||document.hidden||NOW()-last>90000)return;const d=day(run.day);d.t[run.part]=(d.t[run.part]||0)+1;const s=d.t[run.part];
  const c=$('#clock');if(c)c.textContent=clock(s,run.part,run.day);if(s%20===0)save();
  const g=goal(run.day,run.part)*60;
  if(run.part!=='thi'&&s===g){d.done[run.part]=1;save();toast(`Đủ ${g/60} phút. Làm nốt câu này rồi nghỉ.`)}
  else if(g>=3600&&s%1800===0&&s<g)toast('Được 30 phút rồi. Đứng dậy, uống nước 5 phút rồi học tiếp.')},1000);
const goal=(n,p)=>parts(n).find(x=>x[0]===p)?.[1]||0;
const clock=(s,p,n)=>{const m=x=>`${x/60|0}:${String(x%60).padStart(2,'0')}`,g=goal(n,p);return g?`${m(s)} / ${g}:00`:m(s)};

/* ---------- ngày ---------- */
const today=()=>{const d=new Date(),a=new Date(2027,0,1);return Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-a)/864e5)+1};
let view={n:'home'},cur=Math.min(7,Math.max(1,today()));
function go(n,o={}){synth?.cancel();if(rec)rec.stop();run=null;view={n,...o};render();scrollTo(0,0)}
const TABS=[['home','Học'],['book','Sổ tay'],['stat','Tiến độ'],['set','Cài đặt']];
function render(){const f=VIEWS[view.n];const inLesson=!TABS.some(t=>t[0]===view.n);app.className=inLesson?'full':'';app.innerHTML=f();
  $('#tabs').hidden=inLesson;$('#tabs').innerHTML=TABS.map(([k,t])=>`<button data-a="tab" data-k="${k}" class="${view.n===k?'on':''}" ${view.n===k?'aria-current="page"':''}>${t}</button>`).join('')}

const secs=(n,p)=>st.d[n]?.t?.[p]||0,mins=n=>Object.values(st.d[n]?.t||{}).reduce((a,b)=>a+b,0)/60;
const full=n=>!nextPart(n);
function home(){const n=cur,t=today(),d=st.d[n]||{t:{},done:{}},prev=st.d[n-1],weak=n>1&&prev?.test&&prev.test.sc<.8&&!d.done?.[1];
  const nx=nextPart(n),ca=nx&&plan(n).find(c=>c[2].some(x=>x[0]===nx))[0].split(',')[0],left=t<1?`Còn ${1-t} ngày nữa bắt đầu. Học trước cũng được.`:t>7?'Lộ trình đã xong. Vào ngày nào cũng luyện lại được.':n===t?'Hôm nay':`Ngày ${n}/1`;
  return `<header class="top"><h1>${n===7?'Ngày 7: ôn nhẹ rồi bay':`Ngày ${n}: ${DAYS[n]}`}</h1><p>${left}</p>
  <div class="metro">${DAYS.slice(1).map((x,i)=>`<button data-a="day" data-n="${i+1}" class="${i+1===n?'on':full(i+1)?'dn':''}" aria-label="Ngày ${i+1}: ${x}" ${i+1===n?'aria-current="true"':''}><i>${i+1}</i><span>${i+1}/1</span></button>`).join('')}</div>
  <button class="go" data-a="part" data-p="${nx||(n===7?1:4)}">${nx?`${ca}: ${NAME(nx,n).toLowerCase()}`:'Luyện thêm'}</button></header>
  ${weak?`<div style="padding-top:0"><p class="note">Bài thi ngày ${n-1} được ${Math.round(prev.test.sc*100)}%, dưới 80%. Phần ôn hôm nay hỏi lại ${prev.weak.length} chỗ yếu trước.</p></div>`:''}
  <section>${plan(n).map(([ten,ph,ls])=>`<h2 class="ca"><span>${ten}</span><span>${hm(ph)}</span></h2><div class="legs">${ls.map(([p,g])=>{const s=secs(n,p),ok=isDone(n,p),D=days[n];
    const sub={1:n===7?'Chỉ câu từng sai, câu sai nhiều hỏi trước':n===1?"20 câu sửa mấy lỗi bạn hay mắc: 12/20, 一百五, thứ tự từ":`${dueN(n)} câu đang chờ`,2:n<7?`${D.items.length} từ, ${D.pats.length} mẫu câu, ${D.pats.length*4} câu tự đặt`:'',3:'Cặp dễ nhầm, chép câu, nghe ý, giá, giờ',4:n<7?`${D.dlgs.length} tình huống`:'',5:'App bốc tình huống, không hiện chữ, không gợi ý',thi:(n===6?'Gộp cả 6 ngày. ':'')+'Dưới 80% thì mai ôn chỗ yếu trước',7:`${todayWrong(n).length} câu sai trong ngày`}[p];
    return `<button data-a="part" data-p="${p}"><b>${p==='thi'&&n===6?'Thi tổng hợp':NAME(p,n)}</b><em>${p==='thi'&&ok?Math.round(d.test.sc*100)+'%':(ok?'Xong, ':'')+(s/60|0)+'/'+g+' phút'}</em><span>${sub}</span><div class="bar"><i class="${ok?'f':''}" style="width:${ok&&p==='thi'?100:Math.min(100,s/g/.6)}%"></i></div></button>`}).join('')}</div>`).join('')}
  <p class="dim">Dừng lúc nào cũng được, từng câu đã lưu.${memOnly?' <b>Trình duyệt đang chặn lưu trên máy: hãy xuất dữ liệu trước khi đóng.</b>':''}</p></section>`}

/* ---------- hàng đợi ôn ---------- */
const known=n=>Object.keys(st.s).filter(i=>ITEM[i]&&ITEM[i].d<=Math.max(n,0)||ITEM[i]&&n>=7);
const due=n=>known(7).filter(i=>st.s[i][1]<=NOW()).sort((a,b)=>st.s[a][0]-st.s[b][0]||st.s[a][1]-st.s[b][1]);
const wrongs=()=>known(7).filter(i=>st.s[i][4]>0&&st.s[i][0]<4).sort((a,b)=>st.s[b][4]-st.s[a][4]);
const newWarm=()=>idsOf(0).filter(i=>!st.s[i]);
function queue(n){if(n===7){const w=wrongs();return (w.length?w:known(7).sort((a,b)=>st.s[a][0]-st.s[b][0])).slice(0,goal(7,1)*4).map(say)}
  const pw=(st.d[n-1]?.test?.sc<.8&&!st.d[n]?.done?.[1]?st.d[n-1].weak:[])||[];
  const q=[...pw.map(w=>w.id?say(w.id):gen(w.l,Math.max(1,n-1))),...due(n).filter(i=>!pw.some(w=>w.id===i)).map(say),...newWarm().map(say)];return q.filter(Boolean).slice(0,goal(n,1)*4)} // khoảng 4 câu mỗi phút, phần dư để hôm sau
const todayWrong=(n=cur)=>Object.entries(st.d[n]?.miss||{}).filter(([i,v])=>v&&ITEM[i]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
const dueN=n=>queue(n).length;
const say=id=>ITEM[id]&&{t:ITEM[id].k==='u'?'u':'say',id};

/* ---------- bài nghe tự sinh ---------- */
function price(){const k=rnd(1,8);let v,z;
  if(k===1){v=pick([12,20]);z=G.num(v)+'块'}
  else if(k===2){const h=rnd(1,9),t=rnd(2,9);v=h*100+t*10;z=G.num(h*100)+(Math.random()<.7?G.num(t):G.num(t*10)+'块')}
  else if(k===3){const h=rnd(1,9),u=rnd(1,9);v=h*100+u;z=G.num(v)+'块'}
  else if(k===4){const a=rnd(3,99),j=rnd(1,9);v=a+j/10;z=G.num(a)+'块'+(j===2?'二':G.num(j))}
  else if(k===5){const t=rnd(1,9),h=rnd(2,9);v=t*1000+h*100;z=G.num(t*1000)+G.num(h)}
  else if(k===6){v=pick([13,30,14,40,15,50,16,60,18,80]);z=G.num(v)+'块'}
  else {v=rnd(21,999);z=(v===2?'两':G.num(v))+'块'}
  return {t:'price',v,z:pick(['一共X。','X，扫这里。','这个X。','收您X。','便宜一点，X吧。']).replace('X',z),c:z}}
function time(){const h=rnd(1,12),H=h===2?'两':G.num(h),k=rnd(1,6);let m,z;
  if(k===1){m=30;z=H+'点半'}else if(k===2){m=15;z=H+'点一刻'}else if(k===3){m=pick([5,10]);const nx=h;z='差'+G.num(m)+'分'+H+'点';m=60-m;return {t:'time',h:nx===1?12:nx-1,m,z:wrapT(z),c:z}}
  else if(k===4){m=0;z=H+'点'}else if(k===5){m=pick([10,20,40,50,12]);z=H+'点'+G.num(m)}else{m=45;z=H+'点三刻'}
  return {t:'time',h,m,z:wrapT(z),c:z}}
const wrapT=z=>pick(['我们X见。','X开门。','现在X。','X出发，别晚了。','航班改到X。']).replace('X',z);
function room(){const f=rnd(2,28),r=rnd(1,28),v=''+f+String(r).padStart(2,'0');const z=[...v].map(c=>c==='1'?'幺':G.num(+c)).join('');return {t:'room',v,z:pick(['您的房间是X。','X号房。','尾号X，对吗？']).replace('X',z),c:z}}
function pair(){const [g,o]=pick(pairs),i=rnd(0,1);return {t:'pair',g,o,i,z:o[i][0]}}
const TONES='āēīōūǖ|áéíóúǘ|ǎěǐǒǔǚ|àèìòùǜ'.split('|');
function tone(){const o=pick(pick(pairs.filter(p=>p[1][0][0].length===1))[1]);const k=TONES.findIndex(s=>[...o[1]].some(c=>s.includes(c)));return {t:'tone',z:o[0],p:o[1],k,v:o[2]}}
function dict(n){const pool=[...Object.values(ITEM).filter(x=>x.d===n&&x.k==='p'),...days[n].dlgs.flatMap(g=>g.x.flat()).filter(a=>a.z.length<18).map(a=>({...a,n:'',a:[]}))];const x=pick(pool);return {t:'dict',it:x,id:x.id}}
function mean(n){const L=days[n].dlgs.flatMap(g=>g.x.flat()),a=pick(L),o=shuf([a.v,...shuf(L.filter(x=>x.v!==a.v)).slice(0,2).map(x=>x.v)]);return {t:'mean',z:a.z,p:a.p,v:a.v,o,k:o.indexOf(a.v)}}
const gen=(k,n)=>k==='mean'?mean(n):({price,time,room,pair,tone}[k]||(()=>dict(n)))();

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
function strip(x,lv,id){ // gợi ý theo mức
  if(lv===3)return `<div class="play"><button data-a="say" data-z="${esc(x.z)}">Nghe gợi ý</button><button data-a="say" data-slow="1" data-z="${esc(x.z)}">Chậm</button></div>`;
  const k=lv===1?1:0;let w=x.w.map(a=>[a[k],a[0],a[1]]);
  if(x.k==='w'){const o=shuf(idsOf(x.d).filter(i=>ITEM[i].k==='w'&&i!==x.id)).slice(0,2).map(i=>ITEM[i].w),J=(w,k)=>w.map(a=>a[k]).join(k?' ':'');w=[x.w,...o].map(w=>[J(w,k),J(w,0),J(w,1)])}
  return `<div class="chips">${(S.q.chips??=shuf(w)).map(([c,z,p])=>`<span ${lv===2?'lang="zh-CN"':''}>${lv===1?rb(z,p,'zc'):esc(c)}</span>`).join('')}</div>`}
const lvBar=()=>S.exam?'':`<div class="lv" role="group" aria-label="Mức gợi ý">${[1,2,3].map(i=>`<button data-a="lv" data-n="${i}" class="${st.h.lv===i?'on':''}" aria-pressed="${st.h.lv===i}">${LV[i]}</button>`).join('')}</div>`;
const ears=z=>`<div class="play"><button data-a="say" data-z="${esc(z)}">Nghe thường</button><button data-a="say" data-slow="1" data-z="${esc(z)}">Nghe chậm</button></div>`;
const box=(ph,num)=>num?`<input id="ans" type="text" inputmode="${num}" autocomplete="off" aria-label="Câu trả lời" placeholder="${ph}">`:`<textarea id="ans" rows="2" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời" placeholder="${ph}"></textarea>`;
const check=`<div class="row" style="margin-top:12px"><button class="go" data-a="check">Chấm</button><button class="txt" data-a="giveup">Không biết, xem đáp án</button></div>`;
const PH='Gõ chữ Hán hoặc pinyin';
function said(a,lv){return `<div class="said">${lv===3?'<p class="dim">Chỉ nghe. Mức này không hiện chữ.</p>':lv===1?rb(a.z,a.p):`<p class="zh" lang="zh-CN">${esc(a.z)}</p>`}${lv===1?`<p class="vi">${esc(a.v)}</p>`:''}${ears(a.z)}</div>`}
function ask(q){const lv=S.exam?0:st.h.lv;
  switch(q.t){
  case 'teach':{const x=q.x;return `<p class="kind">Từ mới</p>${rb(x.z,x.p)}<p class="vi">${x.v}</p>${x.n?`<p class="why">${x.n}</p>`:''}${ears(x.z)}${recBox(x.z)}<button class="go" data-a="next">Tiếp</button>`}
  case 'pat':{const p=q.p,x=p.s[0];return `<p class="kind">Mẫu câu mới</p>${rb(p.t.z,p.t.p)}<p class="vi">${p.t.v}</p><p class="why">${p.n}</p><h3 style="margin-top:20px">Ví dụ</h3>${rb(x.z,x.p)}<p class="vi">${x.v}</p>${ears(x.z)}${recBox(x.z)}<button class="go" data-a="next">Giờ tự đặt 3 câu</button>`}
  case 'say':{const x=ITEM[q.id];return `<p class="kind">${q.lab||(x.k==='w'?'Từ này nói sao?':'Nói câu này bằng tiếng Trung')}</p><p class="q">${x.v}</p>${lv?strip(x,lv)+(lv<3?ears(x.z):''):''}${box(PH)}${check}${lv?lvBar():''}`}
  case 'u':{const x=ITEM[q.id];return `${S.past?.length?'':`<p class="kind">${x.b}</p>`}${S.exam||S.rl?said(x.said,3):lvBar()+said(x.said,lv)}<p class="q">${x.q}</p>${box(PH)}${check}`}
  case 'dict':return `<p class="kind">Nghe rồi chép lại nguyên câu</p>${lvBar()}${ears(q.it.z)}${lv===1?`<p class="vi">${q.it.v}</p>`:''}${lv&&lv<3?strip(q.it,lv):''}${box(PH)}${check}`;
  case 'price':return `<p class="kind">Nghe giá, gõ số tiền</p>${ears(q.z)}${box('Ví dụ 28.5','decimal')}${check}`;
  case 'time':return `<p class="kind">Nghe giờ, gõ giờ và phút</p>${ears(q.z)}${box('Ví dụ 8:30 hoặc 830','text')}${check}`;
  case 'room':return `<p class="kind">Nghe số phòng hoặc số đuôi. Số 1 đọc là yāo.</p>${ears(q.z)}${box('Ví dụ 1208','numeric')}${check}`;
  case 'pair':return `<p class="kind">${q.g}: bạn nghe thấy cái nào?</p>${ears(q.z)}<div class="two">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${rb(o[0],o[1])}${o[2]||''}</button>`).join('')}</div>`;
  case 'mean':return `<p class="kind">Nghe một lần, người ta vừa nói gì?</p>${ears(q.z)}<div class="two one">${q.o.map((o,i)=>`<button data-a="opt" data-i="${i}">${o}</button>`).join('')}</div>`;
  case 'tone':return `<p class="kind">Thanh mấy?</p><p class="q">${G.plain(q.p)}</p>${ears(q.z)}<div class="two">${['1 ngang cao','2 đi lên','3 xuống thấp','4 giáng mạnh'].map((o,i)=>`<button data-a="opt" data-i="${i}" style="min-height:72px">${o}</button>`).join('')}</div>`;
  }}
const autoplay=q=>{const z=q.t==='u'?ITEM[q.id].said.z:q.t==='dict'?q.it.z:q.t==='say'?(S.exam?null:ITEM[q.id].z):q.t==='teach'?q.x.z:q.t==='pat'?q.p.s[0].z:q.z;if(z)speak(z)};
function parseNum(r,q){r=r.trim().toLowerCase();if(q.t==='price')return Math.abs(parseFloat(r.replace(',','.').replace(/[^\d.]/g,''))-q.v)<.001;
  if(q.t==='room')return r.replace(/\D/g,'')===q.v;
  let m=r.match(/^(\d{1,2})\s*[:h.,giờ\s-]+\s*(\d{1,2})?/)||r.match(/^(\d{1,2})(\d{2})$/)||r.match(/^(\d{1,2})()$/);if(!m)return false;return (+m[1])%12===q.h%12&&(+(m[2]||0))===q.m}
function grade(raw){const q=S.q;let r,x;
  if(q.t==='say'||q.t==='dict'){x=q.t==='say'?ITEM[q.id]:q.it;r=G.sentence(raw,{z:x.z,a:q.t==='dict'?[]:[...(x.a||[]),...(st.x[q.id]||[])],n:x.n})}
  else if(q.t==='u'){x=ITEM[q.id];r=G.reply(raw,{z:x.z,a:[...x.a,...(st.x[q.id]||[])],k:x.ks})}
  else{const ok=parseNum(raw,q);x={z:q.z,p:'',v:q.t==='price'?q.v+' tệ':q.t==='time'?q.h+':'+String(q.m).padStart(2,'0'):q.v};
    const n=raw.replace(/\D/g,''),c1220=q.v===12&&n==='20'||q.v===20&&n==='12';const tg=c1220?'12-20':q.t==='room'?'num':q.t;r=ok?{s:1,tags:[],m:''}:{s:0,tags:[tg],m:TG[tg][1]}}
  finish(r,x,raw)}
function finish(r,x,raw){const q=S.q;S.res={r,x,raw};
  if(q.id&&ITEM[q.id]){mark(q.id,r.s);const m=day(S.day).miss??={}; // câu sai trong ngày, chỉ gạch đi khi đúng ở ca tối
    if(r.s<1)m[q.id]=(m[q.id]||0)+1;else if(S.part===7)m[q.id]=0}
  if(r.s<1)note(r.tags,(raw?raw+' → ':'')+x.z);
  if(!S.exam&&!S.rl&&['say','dict','u'].includes(q.t)&&!S.peek)level(r.s);S.peek=false;
  S.sum+=r.s;S.cnt++;S.log.push([q,r.s,r.tags]);
  if(r.s<1&&!S.exam&&S.again&&q.t!=='pair')S.again(q,r.s);
  save();showRes()}
function showRes(){const {r,x,raw}=S.res,q=S.q,c=r.s===1?'s1':r.s?'s5':'s0',h=r.s===1?pick(['Đúng','Chuẩn','Đúng, qua câu sau']):r.s?'Nửa điểm':'Sai';
  document.querySelectorAll('[data-a=check],[data-a=giveup],.lv button').forEach(b=>b.disabled=true);const a=$('#ans');if(a){a.readOnly=true;a.blur()}
  const n=r.s<1&&x.n&&!r.m.includes(x.n.slice(0,12))&&!['12-20','yi','duzi','bp-coc','chi'].includes(r.tags[0])?' '+x.n.split(/(?<=[.:]) /)[0]:'';
  const el=document.createElement('div');el.className='res '+c;el.innerHTML=`<h3>${h}</h3>${r.m||n?`<p class="why">${esc(r.m)}${n}</p>`:''}${raw&&r.s<1?`<p class="you">Bạn: ${esc(raw)}</p>`:''}
  ${rb(x.z,x.p)}<p class="vi">${esc(x.v)}</p>${['pair','tone','mean'].includes(q.t)?(q.t==='mean'?ears(x.z):q.t==='pair'?`<div class="play">${q.o.map(o=>`<button data-a="say" data-z="${o[0]}">Nghe ${o[1]}</button>`).join('')}</div>`:''):ears(x.z)+(LISTEN.includes(q.t)?'':recBox(x.z))}
  ${r.s<1&&q.id&&raw&&ITEM[q.id]&&q.t!=='dict'&&!S.exam?`<button class="txt" data-a="mineok">Câu của tôi cũng đúng, tính điểm</button>`:''}<button class="go" data-a="next">Tiếp</button>`;
  document.querySelectorAll('#q>.chips,#q>.row,#q>.lv,#q>.play').forEach(e=>e.hidden=true);$('#q').append(el);el.scrollIntoView({block:'start',behavior:'smooth'})}
VIEWS={home,lesson:()=>{const p=S.part;return `<div class="lesson"><div class="row"><button data-a="quit">Nghỉ</button><b id="clock">${S.exam?`Câu ${Math.min(S.i,S.n)}/${S.n}`:clock(secs(S.day,p),p,S.day)}</b><span class="dim" id="cnt">${S.exam?'':S.left?S.left():S.cnt+' câu'}</span></div></div><div id="q"></div>`}};
var VIEWS;
function next(){synth?.cancel();S.q=S.next();S.res=null;if(!S.q)return S.end();S.i++;render();draw();scrollTo(0,0);if(S.past?.length)$('.said:not(.past)')?.scrollIntoView({block:'start'});autoplay(S.q);
  // mở sẵn ô gõ; điện thoại thì chừa hội thoại và chép câu ra, bàn phím sẽ che mất đề
  const a=$('#ans');if(a&&(!TOUCH||S.q.t==='say')){if(TOUCH)visualViewport?.addEventListener('resize',()=>[80,400].forEach(t=>setTimeout(keepQ,t)),{once:true});a.focus({preventScroll:!TOUCH})}}
// bàn phím iPhone hiện lên hay cuộn mất đề: kéo về đầu, chỉ cuộn vừa đủ để thấy ô gõ
function keepQ(){const a=$('#ans');if(!a||document.activeElement!==a)return;const b=a.getBoundingClientRect().bottom+scrollY;scrollTo(0,Math.max(0,b+12-visualViewport.height))}
const TOUCH=matchMedia('(pointer:coarse)').matches;
function draw(){const v=$('#ans')?.value;$('#q').innerHTML=ask(S.q);if(v&&$('#ans'))$('#ans').value=v}
function open(o){clip=null;S={i:0,sum:0,cnt:0,log:[],...o};run={day:S.day,part:S.part};last=NOW();view={n:'lesson'};next()}

/* ---------- phần 1 ---------- */
function part1(n){const q=queue(n);if(!q.length)return finishPart(n,1,n===1?'Khởi động xong. Qua phần học mới luôn.':'Không có câu nào tới hạn. Qua phần sau luôn.');
  open({day:n,part:1,next:()=>q.shift(),left:()=>`còn ${q.length+1}`,again:(x,s)=>q.splice(Math.min(q.length,s?8:3),0,{t:x.t,...(x.id?{id:x.id}:gen(x.t,n))}),
    end(){finishPart(n,1,`Hết câu tới hạn: đúng ${S.sum}/${S.cnt} điểm.`)}})}
/* ---------- phần 2 ---------- */
function steps(n){const d=days[n],r=[],W=d.items,P=d.pats;let pi=0;
  for(let i=0;i<W.length;i+=4){const g=W.slice(i,i+4);for(const x of g)r.push({t:'teach',x});for(const x of g)r.push({t:'say',id:x.id});
    for(let k=0;k<3&&pi<P.length;k++,pi++){r.push({t:'pat',p:P[pi]});for(const s of P[pi].s.slice(1))r.push({t:'say',id:s.id,lab:'Thay từ, tự đặt câu'});r.push({t:'say',id:P[pi].s[0].id,lab:'Quay lại câu ví dụ, không nhìn'})}}
  return r}
function part2(n){const all=steps(n),d=day(n),re=[];let on=false;if(d.p2>=all.length)return drill(n);
  open({day:n,part:2,left:()=>`${Math.min(d.p2,all.length)}/${all.length}`,again:(x,s)=>{if(!x.re)re.push({q:{...x,chips:null,re:1},at:S.i+(s?6:3)})},
    next(){if(on){d.p2++;on=false;save()}const k=re.findIndex(y=>y.at<=S.i||d.p2>=all.length);if(k>=0)return re.splice(k,1)[0].q;const q=all[d.p2];on=!!q;return q&&{...q}},
    end(){save();finishPart(n,2,`Xong ${all.length} bước: đúng ${S.sum}/${S.cnt} điểm.`)}})}
function drill(n){const q=shuf(idsOf(n)).sort((a,b)=>(st.s[a]?.[0]??0)-(st.s[b]?.[0]??0)).map(say);open({day:n,part:2,left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:(x,s)=>q.splice(3,0,{t:'say',id:x.id}),end(){finishPart(n,2,'Đã luyện lại hết câu của ngày này.')}})}
/* ---------- phần 7: câu sai trong ngày ---------- */
function part7(n){const q=todayWrong(n).slice(0,60).map(say);if(!q.length)return finishPart(n,7,'Hôm nay không còn câu sai nào.');
  open({day:n,part:7,left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:(x,s)=>q.splice(Math.min(q.length,s?6:3),0,{t:x.t,id:x.id}),end(){finishPart(n,7,`Hết câu sai hôm nay: đúng ${S.sum}/${S.cnt} điểm.`)}})}
/* ---------- phần 3 ---------- */
function part3(n){const seq=['pair','price','mean','dict','time','pair','mean','dict','tone','price','mean','dict','room'],back=[];let i=0;
  open({day:n,part:3,again:q=>{if(q.t!=='dict'||!q.re)back.push({...q,chips:null,re:1,at:S.i+4})},next(){if(back[0]&&back[0].at<=S.i)return back.shift();return gen(seq[i++%seq.length],n)},end(){}})}
/* ---------- phần 4 ---------- */
VIEWS.dlgs=()=>{const n=view.day;return `<div class="lesson"><div class="row"><button data-a="tab" data-k="home">Về</button><b>${secs(n,4)/60|0}/${goal(n,4)} phút</b><span></span></div></div><section><h2>Chọn tình huống</h2><p class="dim">Mỗi lần chơi, chỗ bất ngờ có thể khác. Câu hỏi hai ý phải đáp đủ hai.</p><div class="legs">${days[n].dlgs.map((g,i)=>{const b=day(n).dl?.[i];return `<button data-a="dlg" data-i="${i}"><b>${g.t}</b><em>${b!=null?Math.round(b*100)+'%':''}</em><span>${g.b}</span></button>`}).join('')}</div>${days[n].dlgs.every((_,i)=>day(n).dl?.[i]!=null)?`<p><button class="go" data-a="done4">Xong phần này</button></p>`:''}</section>`};
// đóng vai: ưu tiên tình huống điểm thấp, chưa đóng; chọn biến thể chưa gặp lần trước
function role(n){const d=day(n),r=d.rl??={},i=days[n].dlgs.map((_,i)=>i).sort((a,b)=>(r[a]||0)-(r[b]||0)||(d.dl?.[a]??1)-(d.dl?.[b]??1)||Math.random()-.5)[0];r[i]=(r[i]||0)+1;dialog(n,i,1)}
const lastPick={};
function dialog(n,i,rl){const g=days[n].dlgs[i],path=g.x.map((v,t)=>{const key=n+'_'+i+'_'+t,o=v.filter(a=>a!==lastPick[key]),a=pick(o.length?o:v);return lastPick[key]=a});let k=0;
  open({day:n,part:rl?5:4,rl,g,past:[],left:()=>`${Math.min(k,path.length)}/${path.length}`,next(){if(S.res)S.past.push([path[k-1],S.res.raw||S.res.x.z]);const a=path[k++];return a&&{t:'u',id:a.u.id,turn:a}},
    end(){if(!rl)(day(n).dl??={})[i]=S.sum/S.cnt;save();const bad=S.log.filter(l=>l[1]<1);
      app.innerHTML=`<section class="pad"><h1>${Math.round(S.sum/S.cnt*100)}%</h1><p class="q">${g.t}</p>${bad.length?`<h2>Nói lại mấy câu này</h2><div class="list">${bad.map(([q])=>line(ITEM[q.id])).join('')}</div>`:'<p>Đáp trọn cả đoạn. Chơi lại lần nữa với chỗ bất ngờ khác, hoặc qua tình huống sau.</p>'}<p class="row eq" style="margin-top:18px">${rl?'<button data-a="part" data-p="5">Đóng vai tiếp</button><button data-a="done5">Xong phần này</button>':`<button data-a="dlg" data-i="${i}">Chơi lại</button><button data-a="part" data-p="4">Tình huống khác</button>`}</p></section>`;run=null}})}
const line=x=>`<button data-a="say" data-z="${esc(x.z)}">${rb(x.z,x.p)}<p class="vi">${esc(x.v)}</p></button>`;
const ask0=ask;ask=q=>{let h=ask0(q);if(q.turn){const p=S.past.slice(-2).map(([a,m])=>`<div class="said past">${st.h.lv===1&&!S.rl&&!S.exam?rb(a.z,a.p):`<p class="zh" lang="zh-CN">${esc(a.z)}</p>`}</div><div class="said past me"><p>${esc(m)}</p></div>`).join('');
  h=p+(q.turn.bang?'<span class="bang">Bất ngờ</span>':'')+(q.turn.two?'<span class="bang">Hỏi hai ý</span>':'')+h}return h};
/* ---------- hết phần ---------- */
function finishPart(n,p,msg){const d=day(n);d.done[p]=1;save();run=null;view={n:'end'};const s=secs(n,p),g=goal(n,p)*60,nx=nextPart(n),ca=x=>plan(n).findIndex(c=>c[2].some(y=>y[0]===x)),hetCa=nx&&ca(nx)!==ca(p);
  app.className='full';$('#tabs').hidden=true;app.innerHTML=`<section class="pad"><h1>Xong: ${NAME(p,n).toLowerCase()}</h1><p class="q">${msg}</p><p>Bạn học ${Math.round(s/60)} phút${s<g?`, còn ${Math.ceil((g-s)/60)} phút so với mục tiêu. Mệt thì nghỉ, còn sức thì luyện thêm.`:'. Đứng dậy nghỉ 5 phút, uống nước.'}</p>${hetCa?`<p class="note">Hết ${plan(n)[ca(p)][0].toLowerCase()}. Tiếp theo là ${plan(n)[ca(nx)][0].toLowerCase()}, ${plan(n)[ca(nx)][1]} phút.</p>`:''}
  <p>${nx?`<button class="go" data-a="part" data-p="${nx}">Tiếp: ${NAME(nx,n).toLowerCase()}</button>`:'<b>Xong hết phần của ngày này.</b>'}</p><p class="row eq">${s<g&&p<3&&n<7?`<button data-a="more" data-p="${p}">Luyện thêm</button>`:''}<button data-a="tab" data-k="home">Về trang chính</button></p></section>`;scrollTo(0,0)}
/* ---------- thi ---------- */
function test(n){const ns=n===6?[1,2,3,4,5,6]:[n],all=ns.flatMap(idsOf),us=ns.flatMap(k=>days[k].dlgs.flatMap(g=>g.x.flat())).filter(a=>a.u);
  const W=shuf(all.filter(i=>ITEM[i].k==='w')).slice(0,2),P=shuf(all.filter(i=>ITEM[i].k==='p')).slice(0,5),two=shuf(us.filter(a=>a.two)).slice(0,3),one=shuf(us.filter(a=>a.bang&&!a.two)).slice(0,1);
  const dn=pick(ns);const q=[...W.map(say),...P.map(say),gen('pair'),gen('price'),gen('time'),{...dict(dn)},...[...one,...two].map(a=>say(a.u.id))];const N=q.length;
  open({day:n,part:'thi',exam:1,n:N,next:()=>q.shift(),end(){const sc=S.sum/S.cnt,d=day(n),seen=new Set();d.test={sc,at:NOW()};
    d.weak=S.log.filter(l=>l[1]<1).map(([q])=>q.id&&ITEM[q.id]?{id:q.id}:{l:q.t}).filter(w=>{const k=w.id||w.l;return !seen.has(k)&&seen.add(k)});save();run=null;const bad=S.log.filter(l=>l[1]<1&&l[0].id&&ITEM[l[0].id]);
    app.innerHTML=`<header class="top"><h1>${Math.round(sc*100)}%</h1><p>${S.sum} trên ${N} điểm. ${sc>=.8?'Qua. Câu sai vẫn quay lại trong phần ôn.':n<6?`Chưa đủ 80%. Phần ôn ngày ${n+1} sẽ hỏi lại chỗ sai trước.`:'Chưa đủ 80%. Ngày 7 chỉ ôn mấy câu này là vừa.'}</p></header>${bad.length?`<section><h2>Câu chưa ăn điểm</h2><div class="list">${bad.map(([q])=>line(ITEM[q.id])).join('')}</div></section>`:''}<section><p style="margin-top:20px">${nextPart(n)?`<button class="go" data-a="part" data-p="${nextPart(n)}">Tiếp: ${NAME(nextPart(n),n).toLowerCase()}</button>`:''}</p><p class="row eq"><button data-a="tab" data-k="home">Về trang chính</button></p></section>`;scrollTo(0,0)}})}

/* ---------- sổ tay ---------- */
const mineC=()=>st.c||cards;let topic=0,find='';
VIEWS.book=()=>`<header class="top"><h1>Sổ tay</h1><p>Bấm một câu để hiện chữ thật to, đưa cho người ta xem.</p></header><section style="padding-top:16px"><input id="find" type="search" aria-label="Tìm" placeholder="Tìm tiếng Việt, pinyin, chữ Hán" value="${esc(find)}"></section><div class="scroll">${['Của tôi',...book.map(b=>b.t)].map((t,i)=>`<button data-a="topic" data-i="${i}" class="${i===topic&&!find?'on':''}">${t}</button>`).join('')}</div><section class="list" id="blist">${blist()}</section>`;
const bl=x=>`<button data-a="big" data-id="${x.id}"><p class="vi">${esc(x.t?x.t+'':x.v)}</p>${rb(x.z,x.p)}${x.t&&x.n?`<p class="dim">${esc(x.n)}</p>`:''}</button>`;
const allB=()=>[...mineC().map((c,i)=>({...c,id:'c'+i})),...book.flatMap((b,i)=>b.x.map((x,j)=>({...x,id:i+'_'+j})))];
const deac=s=>G.plain(String(s)).replace(/đ/g,'d').replace(/[\s,.?!']/g,'');
function blist(){if(find){const k=deac(find),r=allB().filter(x=>[x.v,x.p,x.z,x.t].some(s=>s&&deac(s).includes(k)));return r.length?r.map(bl).join(''):'<p class="pad">Không có câu nào khớp. Thử từ ngắn hơn.</p>'}
  if(!topic)return mineC().map((c,i)=>bl({...c,id:'c'+i})+`<button data-a="edit" data-i="${i}" style="color:var(--link);font-weight:600;padding:12px 0">Sửa thẻ này</button>`).join('')+`<p><button class="go" data-a="edit" data-i="-1">Thêm thẻ</button></p>`;
  return book[topic-1].x.map((x,j)=>bl({...x,id:topic-1+'_'+j})).join('')}
let flip=false,bigX=null;
function big(){const x=bigX,l=[...x.z].length,b=$('#big');b.hidden=false;b.style.setProperty('--fs',l<8?'min(22vw,120px)':l<14?'min(16vw,90px)':l<24?'min(12.5vw,72px)':'min(10.5vw,60px)');
  b.innerHTML=`<div class="t"><div class="${flip?'flip':''}">${rb(x.z,x.p,'hz')}</div><p class="k">${esc(x.v)}</p></div><div class="row eq"><button data-a="say" data-z="${esc(x.z)}">Đọc to</button><button data-a="flip">Xoay chữ</button><button data-a="shut">Đóng</button></div>`;
  let f=parseFloat(getComputedStyle(b.querySelector('.hz')).fontSize);while(b.scrollHeight>b.clientHeight&&f>30)b.style.setProperty('--fs',(f-=3)+'px')} // co chữ cho vừa màn hình
VIEWS.edit=()=>{const c=mineC()[view.i]||{t:'',z:'',p:'',v:'',n:''},f=(k,l,h='')=>`<label for="f${k}">${l}</label><textarea id="f${k}" rows="${k==='z'?3:2}" ${k==='z'?'lang="zh-CN"':''}>${esc(c[k])}</textarea>${h}`;
  return `<section class="pad"><h1>${view.i<0?'Thêm thẻ':'Sửa thẻ'}</h1>${f('t','Tên thẻ')}${f('z','Chữ Hán')}${f('p','Pinyin')}${f('v','Nghĩa tiếng Việt')}${f('n','Ghi chú cho mình')}<p id="fe" class="why"></p><p><button class="go" data-a="savecard">Lưu thẻ</button></p><p class="row eq"><button data-a="tab" data-k="book">Thôi</button>${view.i>=0?`<button data-a="delcard">${view.del?'Bấm lần nữa để xoá':'Xoá thẻ'}</button>`:''}</p></section>`};

/* ---------- tiến độ ---------- */
VIEWS.stat=()=>{const tot=[1,2,3,4,5,6,7].reduce((a,n)=>a+mins(n),0),e=Object.entries(st.e).filter(([k,x])=>TG[k]&&x.n>0&&k!=='word'&&k!=='miss').sort((a,b)=>b[1].n-a[1].n).slice(0,5),seen=Object.keys(st.s).length;
  return `<header class="top"><h1>Tiến độ</h1><div class="kpi"><div><b>${Math.round(tot)}</b><span>phút đã học, trên ${TOTAL}</span></div><div><b>${mastered()}</b><span>câu đã thuộc, trên ${seen} câu đã gặp</span></div></div><p>Thuộc = trả lời đúng ở ít nhất hai lần cách ngày.</p></header>
  <section><h2>5 lỗi hay mắc nhất</h2>${e.length?e.map(([k,x])=>`<div class="err"><b><span>${TG[k][0]}</span><span>${x.n} lần</span></b>${TG[k][1]?`<p>${TG[k][1]}</p>`:''}<p class="dim">Gần nhất: ${esc(x.ex)}</p></div>`).join(''):'<p>Chưa có lỗi nào được ghi. Câu quên hẳn không tính ở đây, chỉ tính lỗi lặp lại.</p>'}
  <h2>Từng ngày</h2><div class="legs">${[1,2,3,4,5,6,7].map(n=>{const m=mins(n),g=dayGoal(n),t=st.d[n]?.test;return `<button data-a="day" data-n="${n}"><b>Ngày ${n}</b><em>${Math.round(m)}/${g} phút</em><span>${n<7?(t?`Thi ${Math.round(t.sc*100)}%`:'Chưa thi'):'Không thi'}</span><div class="bar"><i style="width:${Math.min(100,m/g*100)}%"></i></div></button>`}).join('')}</div></section>`};

/* ---------- cài đặt ---------- */
VIEWS.set=()=>`<header class="top"><h1>Cài đặt</h1></header><section>
<h2>Giao diện</h2><div class="lv">${[['','Theo máy'],['light','Sáng'],['dark','Tối']].map(([k,t])=>`<button data-a="theme" data-k="${k}" class="${st.set.theme===k?'on':''}">${t}</button>`).join('')}</div>
<h2>Mức gợi ý</h2><div class="lv">${[1,2,3].map(i=>`<button data-a="lv" data-n="${i}" class="${st.h.lv===i?'on':''}">${LV[i]}</button>`).join('')}</div><p class="dim">Tự lên mức khi 10 đến 15 câu gần nhất đạt trên 80%. Muốn hạ thì bấm ở đây.</p>
<h2>Giọng đọc</h2>${voices.length?`<label for="vo">Giọng zh-CN trên máy này</label><select id="vo"><option value="">Tự chọn giọng tốt nhất</option>${voices.map(v=>`<option value="${esc(v.voiceURI)}" ${v.voiceURI===st.set.voice?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`:'<p class="note">Chưa thấy giọng zh-CN trên máy này.</p>'}
<label for="ra">Tốc độ thường</label><select id="ra">${[[.85,'Hơi chậm'],[1,'Như người thật'],[1.15,'Nhanh, kiểu tài xế vội']].map(([v,t])=>`<option value="${v}" ${+st.set.rate===v?'selected':''}>${t}</option>`).join('')}</select>
<div class="play"><button data-a="say" data-z="你好，请问地铁站怎么走？">Thử thường</button><button data-a="say" data-slow="1" data-z="你好，请问地铁站怎么走？">Thử chậm</button></div>
<p class="dim">Không nghe gì: gạt công tắc im lặng, tăng âm lượng. Giọng hay hơn: Cài đặt iPhone → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Trung (Trung Quốc đại lục), tải bản Nâng cao.</p>
<h2>Trả lời bằng miệng</h2><p>Thêm bàn phím Tiếng Trung giản thể, bấm micro trên bàn phím rồi nói. iPhone nghe ra chữ nào thì app chấm chữ đó. Máy nghe ra đúng câu là dấu hiệu tốt, nhưng không phải điểm phát âm.</p>
<h2>Dữ liệu dự phòng</h2><p class="dim">${sync}</p><div class="row eq"><button data-a="export">Xuất file</button><button data-a="copy">Chép dữ liệu</button></div>
<label for="imf">Nhập từ file</label><input id="imf" type="file" accept=".json,application/json"><label for="imt">Hoặc dán dữ liệu đã chép</label><textarea id="imt" rows="3"></textarea><p><button data-a="import">Nhập, gộp với tiến độ hiện có</button></p>
${window.OFFLINE?`<h2>Dùng khi không có mạng</h2><p id="off">${OFFLINE.msg}</p><p class="dim">Tiến độ chỉ nằm trên máy này. Xuất file dự phòng trước khi xoá app.</p>`:`<h2>Sổ tay khi không có mạng</h2><p>claude.ai thường không mở được ở Trung Quốc đại lục bằng mạng nội địa. Tải sổ tay thành một file, lưu vào app Tệp, mở lúc nào cũng được.</p><p><button data-a="offline">Tải sổ tay ngoại tuyến</button></p>`}
<h2>Làm lại từ đầu</h2><p><button data-a="reset">${view.sure?'Bấm lần nữa: xoá hết tiến độ':'Xoá tiến độ'}</button></p></section>`;
async function saveFile(name,data){const d=window.claude?.use?await claude.use('downloads').catch(()=>null):null;
  if(d){try{await d.save({filename:name,data});toast('Đã đưa file sang máy.')}catch(e){toast(e.code==='declined'?'Bạn chưa đồng ý lưu file.':'Không lưu được file ở đây. Dùng nút "Chép dữ liệu" thay thế.')}return}
  if(window.claude?.use){toast('Chỗ này không cho tải file. Mở bằng Safari, hoặc dùng "Chép dữ liệu".');return}
  const f=window.OFFLINE&&new File([data],name,{type:name.endsWith('json')?'application/json':'text/html'});
  if(f&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')toast('Không chia sẻ được file. Dùng nút "Chép dữ liệu".')}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();toast('Đã tải '+name)}
function doImport(t){try{const j=JSON.parse(t);if(!j||j.v!==1||typeof j.s!=='object'||typeof j.d!=='object'||!j.h)throw 0;const r=st.r;st={...fresh(),...merge(st,{...j,r})};save();theme();render();toast(`Đã nhập: ${Object.keys(st.s).length} câu.`)}catch{toast('Dữ liệu này không đúng định dạng, tiến độ cũ vẫn giữ nguyên.')}}
const offline=()=>`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sổ tay tiếng Trung</title><style>body{font:18px/1.4 -apple-system,sans-serif;margin:16px;color:#000;background:#fff}h1{font-size:30px}h2{font-size:24px;background:#1238c9;color:#fff;margin:32px -16px 0;padding:12px 16px}div{padding:16px 0;border-bottom:1px solid #ccc}.zh{font-size:40px;font-weight:600;margin:8px 0}.rb{display:flex;flex-wrap:wrap;gap:6px .14em}.rb .g,.rb .c{display:inline-flex}.rb .c{flex-direction:column;align-items:center}.rb i,.rb b,.rb u{font-style:normal;text-decoration:none;white-space:nowrap;line-height:1.2}.rb b{font-weight:inherit}.rb i,.rb u{padding:0 2px}.rb i{font:500 max(15px,.5em)/1.25 -apple-system,system-ui,sans-serif;color:#1238c9}.rb u{font:500 max(14px,.42em)/1.25 -apple-system,system-ui,sans-serif;color:#555}</style><h1>Sổ tay tiếng Trung</h1>${[{t:'Của tôi',x:mineC()},...book].map(b=>`<h2>${b.t}</h2>${b.x.map(x=>`<div>${esc(x.t?x.t+': ':'')}${esc(x.v)}${rb(x.z,x.p)}${x.n&&x.t?`<br><small>${esc(x.n)}</small>`:''}</div>`).join('')}`).join('')}</html>`;

/* ---------- bấm ---------- */
const dump=()=>JSON.stringify({...st,c:mineC()}); // kèm cả thẻ địa chỉ, để bản ngoại tuyến nhận được
const ACT={
 tab:b=>go(b.dataset.k),day:b=>{cur=+b.dataset.n;go('home')},
 part:b=>{const p=b.dataset.p;if(p==='4')go('dlgs',{day:cur});else ({1:part1,2:part2,3:part3,5:role,thi:test,7:part7})[p](cur)},
 more:b=>+b.dataset.p===2?drill(cur):extra(cur),
 dlg:b=>dialog(cur,+b.dataset.i),done4:()=>finishPart(cur,4,'Đã qua hết tình huống của ngày.'),done5:()=>finishPart(cur,5,'Đóng vai xong.'),test:()=>test(cur),
 quit:()=>{const s=S;save();if(s.part===2&&s.res&&s.next)s.next();if(!s.exam&&secs(s.day,s.part)>=goal(s.day,s.part)*60)return finishPart(s.day,s.part,`Trả lời ${s.cnt} câu, được ${s.sum} điểm.`);go(s.part===4?'dlgs':'home',{day:s.day});toast(s.exam?'Bài thi dở không tính, lần sau thi lại từ đầu.':s.g?'Đã lưu các câu vừa đáp. Tình huống này chơi lại từ đầu.':'Đã lưu chỗ đang học.')},
 next:()=>next(),check:()=>{const v=$('#ans').value;if(!v.trim())return toast('Gõ câu trả lời đã.');grade(v)},
 giveup:()=>{const q=S.q,x=q.t==='dict'?q.it:ITEM[q.id];if(x)finish({s:0,tags:['word'],m:'Chưa nhớ thì xem, nói theo hai lần. Câu này sẽ quay lại.'},x,'');else grade('')},
 opt:b=>{const q=S.q,i=+b.dataset.i,k=q.t==='pair'?q.i:q.k,ok=i===k;document.querySelectorAll('.two button').forEach((e,j)=>{e.disabled=true;if(j===k)e.className='y';else if(j===i)e.className='n'});
   const t=q.t==='mean'?'ear':q.t==='tone'?'tone':{'Thanh điệu':'tone','Số hay lẫn':q.o[0][0]==='十二'?'12-20':'num','Cốc hay chai':'bp-coc'}[q.g]||q.g,x=q.t==='tone'||q.t==='mean'?{z:q.z,p:q.p,v:q.v||''}:{z:q.o[k][0],p:q.o[k][1],v:q.o[k][2]};finish({s:ok?1:0,tags:ok?[]:[t],m:ok?'':TG[t][1]},x,'')},
 say:b=>speak(b.dataset.z,b.dataset.slow),rec:record,mine,ab:b=>ab(b.closest('.rec').dataset.z),
 lv:b=>{st.h.lv=+b.dataset.n;st.h.w=[];save();if(view.n==='lesson'){S.q.chips=null;draw()}else render()},
 mineok:b=>{const {raw,r}=S.res,id=S.q.id;(st.x[id]??=[]).push(raw);S.sum+=1-r.s;S.log.at(-1)[1]=1;const ms=day(S.day).miss;if(ms?.[id])ms[id]--;for(const t of r.tags)if(st.e[t])st.e[t].n=Math.max(0,st.e[t].n-1);const o=st.s[id];st.s[id]=[2,NOW()+GAP[2],NOW(),o[3]+1,Math.max(0,o[4]-1)];save();b.remove();toast('Đã ghi nhận, lần sau câu này tính đúng.')},
 topic:b=>{topic=+b.dataset.i;find='';const x=$('.scroll').scrollLeft;render();$('.scroll').scrollLeft=x},
 big:b=>{bigX=allB().find(x=>x.id===b.dataset.id);flip=false;big()},flip:()=>{flip=!flip;big()},shut:()=>{$('#big').hidden=true;synth?.cancel()},
 edit:b=>go('edit',{i:+b.dataset.i}),
 savecard:()=>{const c={};for(const k of 'tzpvn')c[k]=$('#f'+k).value.trim();if(!c.z||!c.t){$('#fe').textContent='Cần ít nhất tên thẻ và chữ Hán.';return}st.c=structuredClone(mineC());if(view.i<0)st.c.push(c);else st.c[view.i]=c;save();topic=0;find='';go('book');toast('Đã lưu thẻ.')},
 delcard:()=>{if(!view.del){view.del=1;$('[data-a=delcard]').textContent='Bấm lần nữa để xoá';return}st.c=mineC().filter((_,i)=>i!==view.i);save();go('book')},
 theme:b=>{st.set.theme=b.dataset.k;save();theme();render()},
 export:()=>saveFile('tieng-trung-du-phong.json',dump()),
 copy:async()=>{const t=dump();try{await navigator.clipboard.writeText(t);toast('Đã chép. Dán vào Ghi chú để giữ.')}catch{const a=$('#imt');a.value=t;a.select();toast('Không tự chép được. Dữ liệu ở ô bên dưới, chọn hết rồi chép.')}},
 import:()=>{const t=$('#imt').value;t.trim()?doImport(t):toast('Dán dữ liệu vào ô trước.')},
 offline:()=>saveFile('so-tay-tieng-trung.html',offline()),
 reset:()=>{if(!view.sure){view.sure=1;$('[data-a=reset]').textContent='Bấm lần nữa: xoá hết tiến độ';return}const c=st.c,set=st.set;st={...fresh(),r:NOW(),c,set};save();go('home');toast('Đã xoá tiến độ. Thẻ của bạn vẫn còn.')}
};
function extra(n){const q=shuf(known(7)).sort((a,b)=>st.s[a][0]-st.s[b][0]).slice(0,40).map(say);if(!q.length)return toast('Chưa có câu nào để ôn.');open({day:n,part:1,left:()=>`còn ${q.length+1}`,next:()=>q.shift(),again:x=>q.splice(3,0,{t:x.t,id:x.id}),end(){finishPart(n,1,'Hết lượt luyện thêm.')}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&(e.target.id==='ans'||view.n==='lesson'&&S?.res&&e.target===document.body)){e.preventDefault();if(!S.res)ACT.check();else next()}else if(e.key==='Escape'&&!$('#big').hidden)ACT.shut()});
document.addEventListener('input',e=>{if(e.target.id==='find'){find=e.target.value.trim();$('#blist').innerHTML=blist()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='vo'){st.set.voice=t.value;save()}if(t.id==='ra'){st.set.rate=+t.value;save()}if(t.id==='imf'&&t.files[0])t.files[0].text().then(doImport)});
render();
window.APP={get st(){return st},set st(v){st=v},ITEM,gen,split3,rb,get S(){return S},queue,mark,steps,merge,parseNum,GAP,go,test,speak,get voices(){return voices},offline};
}
