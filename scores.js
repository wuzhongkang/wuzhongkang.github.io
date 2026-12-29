// 游戏分数云同步：登录后把成绩存到 Supabase 的 scores 表
// 用法：页面引入 supabase-js、auth-config.js、scores.js 后，
//   saveScore('snake', 120)  // 保存一局成绩（未登录时静默跳过）
//   loadBest('snake').then(function(best){ ... })  // 读云端最高分
(function(){
  var client = null;
  function getClient(){
    if (client) return client;
    if (!window.SUPABASE_URL || window.SUPABASE_URL.indexOf('YOUR-PROJECT') !== -1) return null;
    if (!window.supabase) return null;
    client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    return client;
  }

  // 分数合理性校验（前端第一道防线，服务端约束见 supabase-scores-guard.sql）
  var SCORE_LIMITS = {
    snake: { min: 0, max: 100000 },
    adventure: { min: 0, max: 100000 },
    doudizhu: { min: -100000, max: 100000 }
  };
  var lastSubmitAt = {}; // game -> 上次提交时间戳，5 秒内只提交一次

  window.saveScore = async function(game, score){
    var stamp = 0;
    try {
      var limit = SCORE_LIMITS[game];
      if (!limit) return false;
      if (typeof score !== 'number' || !isFinite(score)) return false;
      score = Math.round(score);
      if (score < limit.min || score > limit.max) return false;
      var now = Date.now();
      if (now - (lastSubmitAt[game] || 0) < 5000) return false;
      stamp = now;
      lastSubmitAt[game] = now;
      var sb = getClient(); if (!sb) return false;
      var res = await sb.auth.getSession();
      var user = res.data.session ? res.data.session.user : null;
      if (!user) return false;
      var ins = await sb.from('scores').insert({ user_id: user.id, game: game, score: score });
      if (ins.error && lastSubmitAt[game] === stamp) delete lastSubmitAt[game];
      return !ins.error;
    } catch (e) {
      if (stamp && lastSubmitAt[game] === stamp) delete lastSubmitAt[game];
      return false;
    }
  };

  window.loadBest = async function(game){
    try {
      var sb = getClient(); if (!sb) return null;
      var res = await sb.auth.getSession();
      var user = res.data.session ? res.data.session.user : null;
      if (!user) return null;
      var q = await sb.from('scores').select('score')
        .eq('user_id', user.id).eq('game', game)
        .order('score', { ascending: false }).limit(1);
      if (q.error || !q.data || !q.data.length) return null;
      return q.data[0].score;
    } catch (e) { return null; }
  };

  // 右上角登录状态小徽标
  function badge(){
    var sb = getClient(); if (!sb) return;
    var el = document.createElement('a');
    el.href = 'login.html';
    el.style.cssText = 'position:fixed;top:10px;right:12px;z-index:99;font-size:13px;' +
      'color:#93a4bc;background:rgba(20,28,40,.85);border:1px solid #22304a;' +
      'padding:4px 12px;border-radius:999px;text-decoration:none';
    el.textContent = '登录存分数';
    document.body.appendChild(el);
    sb.auth.getSession().then(function(res){
      var user = res.data.session ? res.data.session.user : null;
      if (user && user.email) el.textContent = '☁ ' + user.email.split('@')[0];
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge);
  else badge();
})();
