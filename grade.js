// Chấm điểm bằng luật, không cần AI. Điểm: 1 đúng, 0.5 đúng ý sai từ, 0 sai.
window.G=(()=>{
const C2S={},SYL=new Set(['r','wifi','g','a','aa','it','iphone','app']);
for(const [s,cs] of Object.entries(CHARS)){const k=s.replace(/v/g,'u');SYL.add(k);for(const c of cs)(C2S[c]??=[]).push(k)}
C2S['儿']=['er','r'];C2S['您']=['nin','ni'];C2S['你']=['ni','nin'];
const isH=c=>/[\u4e00-\u9fff]/.test(c);
const plain=s=>s.toLowerCase().replace(/ü|v|u:/g,'u').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const D='零一二三四五六七八九';
function num(n){ // số nguyên -> chữ Hán, 2 trước 百/千 là 两
  if(n<10)return D[n];
  if(n<20)return '十'+(n%10?D[n%10]:'');
  if(n<100)return D[n/10|0]+'十'+(n%10?D[n%10]:'');
  if(n<1000){const h=n/100|0,r=n%100;return (h==2?'两':D[h])+'百'+(r?(r<10?'零'+D[r]:(r<20?'一':'')+num(r)):'')}
  const t=n/1000|0,r=n%1000;return (t==2?'两':num(t))+'千'+(r?(r<100?'零'+(r<20&&r>9?'一':''):'')+num(r):'');
}
// chữ số trong câu gõ -> chữ Hán; 2 đứng trước lượng từ -> 两
const digits=(s,spell)=>s.replace(/\d+/g,(m,i)=>{
  if(spell||m.length>4)return [...m].map(c=>D[c]).join('');
  const rest=s.slice(i+m.length).trimStart();
  if(m==='2'&&!/^(号|hao|楼|lou|月|$)/i.test(rest))return '两';
  return num(+m)});
function seg(run){ // tách chuỗi pinyin dính liền thành âm tiết, ít âm tiết nhất
  const n=run.length,b=Array(n+1).fill(null);b[0]=[0,[]];
  for(let i=0;i<n;i++)if(b[i]){for(let l=1;l<=6&&i+l<=n;l++){const w=run.slice(i,i+l),ok=SYL.has(w);if(!ok&&l>1)continue;
    const c=b[i][0]+(ok?(w==='r'||w==='g'||w==='a'?1.4:1):5);if(!b[i+l]||c<b[i+l][0])b[i+l]=[c,[...b[i][1],w]]}}
  return b[n]?b[n][1]:[];
}
function toks(s,spell){ // -> [{c?:chữ Hán, s:[âm tiết]}]
  s=digits(plain(s).replace(/([a-z])[1-5](?![\d])/g,'$1 '),spell);const out=[];
  for(const m of s.matchAll(/[\u4e00-\u9fff]|[a-z']+/g)){const t=m[0];
    if(isH(t))out.push({c:t,s:C2S[t]||['?']});
    else for(const p of t.split("'"))for(const x of seg(p))out.push({s:[x]})}
  return out;
}
const LEADH=/^(请问|请|你好|您好|那|好的|师傅|哦|嗯|对)/,TAILH=/[啊呢吧呀啦哦哈]$/;
const eqT=(a,b)=>a.c&&b.c&&a.c===b.c||a.s.some(x=>b.s.includes(x));
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>eqT(x,b[i]));
// gõ chữ Hán thì phải đúng chữ, trùng âm chưa đủ (骑士 không phải 其实). Gõ pinyin thì so âm
const ALT=['他她它','你您','的得地','做作','吗嘛','元圆','账帐','哦噢喔'];
const eqC=(a,b)=>!a.c||!b.c||a.c===b.c||ALT.some(g=>g.includes(a.c)&&g.includes(b.c));
const lech=(u,t)=>u.map((x,i)=>[x,t[i]]).filter(([a,b])=>!eqC(a,b));
const saiChu=w=>({s:.5,tags:['chu'],m:'Đúng âm, sai chữ: '+w.slice(0,3).map(([a,b])=>`${a.c} phải là ${b.c}`).join(', ')+'.'});
// khớp chuỗi pinyin viết liền, không phụ thuộc cách tách
function glued(raw,t){const u=plain(raw).replace(/[^a-z]/g,'');if(!u||/[\u4e00-\u9fff\d]/.test(raw))return false;
  let pos=new Set([0]);for(const x of t){const nx=new Set();for(const p of pos)for(const y of x.s)if(u.startsWith(y,p))nx.add(p+y.length);if(!nx.size)return false;pos=nx}
  return pos.has(u.length)}
const clean=z=>z.replace(/[，。？！：、\s]/g,'');
function forms(z){z=clean(z);const f=[z],a=z.replace(TAILH,''),b=z.replace(LEADH,'');for(const x of [a,b,b.replace(TAILH,'')])if(x&&!f.includes(x))f.push(x);return f}
const LEADP=[['qing','wen'],['qing'],['ni','hao'],['nin','hao'],['na'],['hao','de'],['shi','fu'],['dui']],TAILP=['a','ne','ba','ya','la','o'];
function uforms(u){const f=[u];const one=x=>{const r=[];for(const l of LEADP)if(x.length>l.length&&l.every((s,i)=>x[i].s.includes(s)&&(!x[i].c||'请问你您好那的师傅对'.includes(x[i].c))))r.push(x.slice(l.length));
    const e=x[x.length-1];if(x.length>1&&(e.c?/[啊呢吧呀啦哦]/.test(e.c):TAILP.includes(e.s[0])))r.push(x.slice(0,-1));return r};
  for(let i=0;i<f.length&&f.length<12;i++)f.push(...one(f[i]));return f}
function align(u,t){ // khoảng cách sửa, trả về các cặp
  const n=u.length,m=t.length,d=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>i?j?0:i:j));
  const sc=(a,b)=>eqT(a,b)?0:conf(a,b)?.6:1.2;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+sc(u[i-1],t[j-1]));
  let i=n,j=m,p=[];while(i||j){if(i&&j&&Math.abs(d[i][j]-d[i-1][j-1]-sc(u[i-1],t[j-1]))<1e-9){p.unshift([u[--i],t[--j]])}else if(i&&Math.abs(d[i][j]-d[i-1][j]-1)<1e-9)p.unshift([u[--i],null]);else p.unshift([null,t[--j]])}
  return {cost:d[n][m],p}}
const PAIRS=[['zh','ch'],['z','c'],['j','q'],['b','p'],['d','t'],['zh','z'],['ch','c'],['sh','s'],['l','n']];
const split=s=>{const m=s.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)(.*)$/);return [m[1],m[2]]};
function conf(a,b){for(const x of a.s)for(const y of b.s){
    if(x==='zhi'&&y==='chi')return 'chi';
    if(x==='bei'&&y==='ping'||x==='ping'&&y==='bei')return 'bp-coc';
    const [i,f]=split(x),[k,g]=split(y);if(f===g)for(const p of PAIRS)if(i!==k&&p.includes(i)&&p.includes(k))return p.join('/');
    if(i===k&&(f===g+'g'||g===f+'g'))return 'n/ng'}
  return null}
const TAG={
 'chi':['chī gõ thành "zhi"','"Ăn" là chī (吃), bật hơi mạnh. "zhi" là âm khác, người nghe sẽ không ra chữ ăn.'],
 'bp-coc':['Lẫn bēi (cốc) với píng (chai)','杯 bēi là cốc, 瓶 píng là chai. Gọi nhầm là họ đưa nhầm.'],
 '12-20':["Lẫn 12 với 20","十二 shí'èr = 12, 二十 èrshí = 20. Số đứng trước 十 là hàng chục."],
 'yi':['Quên yì trước bǎi','Tiếng Trung bắt buộc nói "một trăm": yìbǎi, không nói cụt bǎi. 150 là yìbǎi wǔ.'],
 'duzi':['Quên dùzi (bụng)','Thiếu 肚子 dùzi thì người nghe không biết đau hay khó chịu ở đâu.'],
 'order':['Ngược trật tự từ',''],
 'half':['Câu hai ý chỉ đáp một',''],
 'chu':['Đúng âm, sai chữ','Bàn phím gợi ý nhiều chữ cùng âm. Nhìn mặt chữ rồi hãy chọn.'],
 'num':['Sai con số','Con số khác hẳn nên không tính nửa điểm. Nghe hoặc đọc lại từng hàng.'],
 'neg':['Lẫn hoặc thiếu 不 / 没','Thiếu hay thừa từ phủ định là đảo nghĩa cả câu.'],
 'miss':['Thiếu hoặc thừa từ',''],
 'word':['Chưa nhớ từ hoặc câu',''],
 'zh/ch':['Lẫn zh với ch','zh không bật hơi, ch bật hơi mạnh. Đặt tay trước miệng: ch phải thấy gió.'],
 'z/c':['Lẫn z với c','z không bật hơi, c bật hơi (gần "ts" có gió).'],
 'j/q':['Lẫn j với q','j không bật hơi, q bật hơi. Lưỡi để cùng một chỗ.'],
 'b/p':['Lẫn b với p','b không bật hơi, p bật hơi mạnh.'],
 'd/t':['Lẫn d với t','d giống "t" tiếng Việt, t giống "th" bật hơi.'],
 'zh/z':['Lẫn zh với z','zh cong lưỡi, z lưỡi thẳng chạm răng.'],
 'ch/c':['Lẫn ch với c','ch cong lưỡi, c lưỡi thẳng chạm răng.'],
 'sh/s':['Lẫn sh với s','sh cong lưỡi, s lưỡi thẳng.'],
 'l/n':['Lẫn l với n','l và n là hai âm khác nhau, dễ thành chữ khác.'],
 'n/ng':['Lẫn đuôi n với ng','Đuôi n lưỡi chạm lợi trên, đuôi ng thì không.'],
 'tone':['Nghe nhầm thanh điệu','Thanh 1 ngang cao, 2 đi lên, 3 xuống thấp, 4 giáng mạnh.'],
 'ear':['Nghe không ra ý câu','Bắt từ hỏi trước: 几, 哪儿, 多少, 吗, 还是. Rồi mới nghe phần còn lại.'],
 'time':['Nghe sai giờ','半 = rưỡi, 一刻 = 15 phút, 差五分九点 = 9 giờ kém 5.'],
 'price':['Nghe sai giá tiền','Số lẻ sau 百 là hàng chục: 三百八 = 380. Có 零 mới là hàng đơn vị: 三百零八 = 308.'],
};
function orderRule(z){
  if(/密码/.test(z))return 'Chủ trước, vật sau: Wifi rồi mới tới 密码, ngược với "mật khẩu Wifi".';
  if(/对.+过敏/.test(z))return 'Khung cố định: 对 + thứ gây dị ứng + 过敏, thứ gây dị ứng đứng trước.';
  if(/号.?.?出口/.test(z))return 'Lớn trước, nhỏ sau: 地铁站 → 五号 → 出口.';
  if(/第一次/.test(z))return '第一次 đứng trước động từ.';
  if(/^.*在.+(等|停|换|见)/.test(z))return 'Cụm chỉ nơi chốn 在… đứng trước động từ, ngược tiếng Việt.';
  if(/(点|天|早上|晚上|下午).*(见|到|起飞|买)/.test(z))return 'Thời gian đứng trước động từ, lớn trước nhỏ sau.';
  if(/的/.test(z))return 'Phần bổ nghĩa + 的 đứng trước danh từ, ngược tiếng Việt.';
  if(/疼/.test(z))return 'Chỗ đau đứng trước 疼.';
  if(/多少|几|哪|怎么|什么/.test(z))return 'Từ hỏi nằm đúng chỗ của câu trả lời, không đẩy lên đầu câu.';
  return 'Đủ từ nhưng sai chỗ. Khung chung: ai → khi nào → ở đâu → làm gì.'}
const NUMC=/[零一二两三四五六七八九十百千半幺]/;
const numsOf=z=>(clean(z).replace(/一(下|点|些|起|共|直|定|样)|第一|(.)一\2/g,'').match(/[零一二两三四五六七八九十百千半幺]+/g)||[]).filter(x=>x!=='一'&&x!=='半');
const has=(u,z)=>{const t=toks(z);if(!t.length)return -1;let lo=-1;for(let i=0;i+t.length<=u.length;i++)if(t.every((x,k)=>eqT(u[i+k],x))){if(t.every((x,k)=>eqC(u[i+k],x)))return i;if(lo<0)lo=i}return lo}; // ưu tiên chỗ đúng mặt chữ
const cnt=(u,h)=>u.filter(x=>eqT(x,{c:h,s:C2S[h]})&&(!x.c||x.c===h)).length;
const show=x=>x.c||x.s[0];
function exact(raw,acc,strict){ // strict: câu hai ý, không được bỏ chữ 对/好 ở đầu câu mẫu
  const us=[toks(raw),toks(raw,true)].flatMap(uforms);
  let best=null; // {a: cách nói khớp, w: các chữ trùng âm nhưng sai mặt chữ}
  for(const a of acc)for(const f of strict?[clean(a),clean(a).replace(TAILH,'')]:forms(a)){const t=toks(f);if(glued(raw,t))return {a,w:[]};
    for(const u of us)if(same(u,t)){const w=lech(u,t);if(!w.length)return {a,w};if(!best||w.length<best.w.length)best={a,w}}}
  return best}
// it: {z, a:[cách nói khác], n: ghi chú}
function sentence(raw,it){
  const acc=[it.z,...(it.a||[])];
  if(!toks(raw).length)return {s:0,tags:['word'],m:'Chưa có câu trả lời.'};
  const ok=exact(raw,acc);
  if(ok)return ok.w.length?saiChu(ok.w):{s:1,tags:[],m:ok.a===it.z?'':'Cách nói này cũng đúng.'};
  let best=null;for(const a of acc)for(const f of forms(a))for(const u of uforms(toks(raw))){const t=toks(f),r=align(u,t);r.k=r.cost/Math.max(t.length,1);r.u=u;r.t=t;r.z=f;if(!best||r.k<best.k-1e-9)best=r}
  const {u,t,p,z}=best,tags=[];
  const sorted=x=>x.map(y=>y.s[0]).sort().join(' ');
  const perm=u.length===t.length&&(sorted(u)===sorted(t)||(()=>{const r=[...t];return u.every(x=>{const i=r.findIndex(y=>eqT(x,y));if(i<0)return false;r.splice(i,1);return true})})());
  const uz=u.map(x=>x.s[0]).join(' '),tz=t.map(x=>x.s[0]).join(' ');
  if(/shi er(?! shi)/.test(tz)&&/er shi/.test(uz)&&!/er shi/.test(tz)||/er shi/.test(tz)&&/shi er/.test(uz)&&!/shi er/.test(tz))return {s:0,tags:['12-20'],m:TAG['12-20'][1]};
  if(perm)return {s:.5,tags:['order'],m:orderRule(it.z)};
  // đủ từ (thiếu tối đa một từ nối) nhưng đảo chỗ, vd 我过敏海鲜
  if(u.length>=4&&t.length-u.length<=1&&t.length>=u.length&&best.cost>=2){const r=[...t];if(u.every(x=>{const i=r.findIndex(y=>eqT(x,y));return i>=0&&r.splice(i,1)})&&r.every(x=>/[对在的了是往从]/.test(x.c||'')))return {s:.5,tags:['order'],m:orderRule(it.z)}}
  const subs=p.filter(([a,b])=>a&&b&&!eqT(a,b)),miss=p.filter(([a])=>!a).map(x=>x[1]),extra=p.filter(([,b])=>!b).map(x=>x[0]);
  for(const [a,b] of subs){const c=conf(a,b);if(c&&!tags.includes(c))tags.push(c)}
  const near=1-best.cost/Math.max(u.length,t.length);
  if(near<.4&&!/肚子/.test(z)&&t.length>2||near<=0)return {s:0,tags:['word'],m:'Chưa ra ý cần nói. Nghe câu chuẩn rồi nói theo hai lần.'};
  const allConf=subs.length>0&&subs.every(([a,b])=>conf(a,b));
  const mz=miss.map(show).join('');
  const lostYi=/一百/.test(z)&&miss.some(x=>x.c==='一')&&has(u,'一百')<0;
  if(lostYi)tags.push('yi');
  if(/肚子/.test(z)&&has(u,'肚子')<0&&miss.some(x=>x.c==='肚'))tags.push('duzi');
  const neg=['不','没'].some(h=>cnt(u,h)!==[...z].filter(c=>c===h).length);
  if(neg&&!allConf){return {s:0,tags:['neg'],m:TAG.neg[1]}}
  const nb=numsOf(z).filter(x=>has(u,x)<0);
  if(nb.length&&!lostYi&&!allConf)return {s:0,tags:['num'],m:TAG.num[1]};
  const good=allConf&&!miss.length&&!extra.length||lostYi&&!subs.length&&miss.length===1||t.length>=3&&near>=.6;
  let m=tags.filter(x=>TAG[x]).slice(0,1).map(x=>TAG[x][1]).join(' ');
  if(!tags.length)tags.push(good?'miss':'word');
  if(good&&!m){const b=[];if(miss.length)b.push('Thiếu '+miss.map(show).join('')+'.');if(subs.length)b.push(subs.slice(0,2).map(([a,c])=>`"${show(a)}" phải là ${show(c)}`).join(', ')+'.');else if(extra.length)b.push('Thừa "'+extra.map(show).join(' ')+'".');m=b.slice(0,2).join(' ')}
  if(!good&&!m)m='Chưa ra ý cần nói. Nghe câu chuẩn rồi nói theo hai lần.';
  return {s:good?.5:0,tags,m}}
// lượt hội thoại: u {z,a,k:[[nhãn,[từ khoá]]]}
function reply(raw,u){
  const T=toks(raw);if(!T.length)return {s:0,tags:['word'],m:'Chưa có câu trả lời.'};
  const ex=exact(raw,[u.z,...u.a],u.k.length>1);if(ex)return ex.w.length?saiChu(ex.w):{s:1,tags:[],m:''};
  const vs=[T,toks(raw,true)],allow=[u.z,...u.a].join('|');
  const sai=[];
  const hit=u.k.map(([,ks])=>{let w=null;const ok=ks.filter(k=>vs.some(t=>{const i=has(t,k);if(i<0)return false;
    const pv=t[i-1];if(pv&&!/^[不没]/.test(k)&&(eqT(pv,{s:['bu']})||eqT(pv,{s:['mei']}))&&!new RegExp('[不没]'+k).test(allow))return false;
    const kt=toks(k),l=lech(t.slice(i,i+kt.length),kt);if(!w||l.length<w.length)w=l;return true})).length>0;
    if(ok&&w.length)sai.push(...w);return ok});
  const lost=u.k.filter((_,i)=>!hit[i]).map(k=>k[0].toLowerCase());
  const r=sentence(raw,u);
  if(!lost.length){
    if(r.tags[0]==='order'||r.tags.includes('chi'))return r;
    if(r.tags.includes('yi')&&r.s)return r;
    if(sai.length)return saiChu(sai);
    return {s:1,tags:[],m:T.length<toks(u.z).length*.5?'Đủ ý, người ta hiểu. Nhưng hơi cụt, thử nói trọn như câu dưới.':'Đủ ý. So với câu chuẩn bên dưới xem khác chỗ nào.'}}
  if(u.k.length>1&&lost.length<u.k.length)return {s:.5,tags:['half',...r.tags.filter(x=>!['miss','word','num','neg','order'].includes(x))],m:`Mới đáp ${u.k.length-lost.length} trên ${u.k.length} ý, còn thiếu: ${lost.join(', ')}.`};
  if(r.s)return r;
  return {s:0,tags:r.tags,m:r.tags[0]==='word'?`Chưa thấy ý cần nói: ${lost.join(', ')}.`:r.m}}
return {sentence,reply,num,toks,TAG,plain,exact}
})();
