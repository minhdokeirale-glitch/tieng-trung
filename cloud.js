// Đăng nhập và lưu tiến độ lên Supabase. URL và khoá "anon/publishable" là loại công khai,
// dữ liệu được khoá theo từng người bằng quy tắc trong src/supabase.sql.
window.CLOUD=(()=>{
  const URL_='https://tvqcfrrnwbgzwebttfvo.supabase.co',KEY_='sb_publishable_5-XUZRcZotWgylbP6G_rkA_UM_6oh-R',SK='tt-dang-nhap',on=/^http/.test(URL_);
  const get=()=>{try{return JSON.parse(localStorage.getItem(SK))}catch{return null}};
  const put=s=>s?localStorage.setItem(SK,JSON.stringify(s)):localStorage.removeItem(SK);
  let seen=null,expired=false;
  async function call(path,o={},tok){
    const r=await fetch(URL_+path,{...o,cache:'no-store',signal:AbortSignal.timeout(20000),headers:{apikey:KEY_,...(tok&&{Authorization:'Bearer '+tok}),'Content-Type':'application/json',...o.headers}});
    if(!r.ok){let j={};try{j=await r.json()}catch{}const e=Error(j.error_code||j.code||r.status);e.status=r.status;e.code=j.error_code||j.code||'';throw e}
    const t=await r.text();return t?JSON.parse(t):null}
  const keep=(j,mail)=>put({a:j.access_token,r:j.refresh_token,x:Date.now()+(j.expires_in||3600)*1000,id:j.user.id,mail:j.user.email||mail});
  const lock=f=>navigator.locks?navigator.locks.request(SK,f):f();
  // vé vào cửa hết hạn sau 1 tiếng: đổi vé mới, hai tab không đổi cùng lúc
  const token=force=>lock(async()=>{const s=get();if(!s)throw Error('out');if(s.x-Date.now()>60000&&s.a!==force)return s.a;
    try{const j=await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.r})});keep(j,s.mail);return j.access_token}
    catch(e){if(e.status===400||e.status===401||e.status===403){put(null);expired=true}throw e}});
  async function rest(path,o){const t=await token();try{return await call(path,o,t)}catch(e){if(e.status!==401)throw e;return call(path,o,await token(t))}}
  return {on,get user(){return on?get():null},get expired(){return expired},
    async login(mail,pw){const j=await call('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:mail,password:pw})});seen=null;expired=false;keep(j,mail)},
    async logout(){const s=get();put(null);seen=null;if(s)call('/auth/v1/logout?scope=local',{method:'POST'},s.a).catch(()=>{})},
    // chỉ tải bản đầy đủ khi máy khác vừa lưu, đỡ tốn dữ liệu di động
    async pull(){const q='/rest/v1/progress?user_id=eq.'+get()?.id+'&select=',m=await rest(q+'rev');if(!m.length||m[0].rev===seen)return null;const d=await rest(q+'rev,data');seen=d[0]?.rev;return d[0]?.data||null},
    async push(data){const rev=crypto.randomUUID?.()||Date.now()+'-'+Math.random();await rest('/rest/v1/progress?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:get().id,rev,data})});seen=rev}};
})();
