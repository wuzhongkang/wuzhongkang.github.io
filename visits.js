// 访客记录：打开页面时记录 IP（经 ipify 查询）、页面和时间到 Supabase visits 表
(function(){
  function record(){
    try {
      if (!window.SUPABASE_URL || !window.supabase) return;
      var sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      fetch('https://api.ipify.org?format=json')
        .then(function(r){ return r.json(); })
        .then(function(d){
          return sb.from('visits').insert({
            ip: d.ip || 'unknown',
            page: location.pathname.split('/').pop() || 'index.html',
            user_agent: navigator.userAgent.slice(0, 200)
          });
        })
        .catch(function(){ /* 记录失败不影响页面 */ });
    } catch (e) { /* 忽略 */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', record);
  else record();
})();
