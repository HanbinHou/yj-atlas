// Display only. The server decides whether a request is allowed.
const messages = {
  guest_limit: '今日访客 AI 体验已用完',
  member_limit: '今日账号 AI 额度已用完',
  site_limit: '全站今日 AI 额度已用完',
  network_limit: '当前网络今日 AI 额度已用完',
  rate_limit: '请求较频繁，请稍后再试'
};

function midnight() {
  const shifted = Date.now() + 8 * 3600000;
  return (Math.floor(shifted / 86400000) + 1) * 86400000 - 8 * 3600000;
}

export function createQuota(user, onReset) {
  const guest = user?.id == null;
  const key = 'atlas.ai.quota.' + (guest ? 'guest' : 'member.' + user.id);
  let state, timer;
  try { state = JSON.parse(sessionStorage.getItem(key)); } catch {}
  function reset() {
    state = null;
    try { sessionStorage.removeItem(key); } catch {}
    onReset();
  }
  function schedule() {
    clearTimeout(timer);
    if (state) timer = setTimeout(reset, Math.max(0, state.until - Date.now()) + 100);
  }
  if (!Number.isFinite(state?.until) || state.until <= Date.now()) state = null;
  schedule();

  function receive({quota, code}, response) {
    const rejection = response.status === 429;
    if (!quota && !rejection) return;
    const valid = Number.isInteger(quota?.limit) && Number.isInteger(quota?.remaining);
    const tier = quota?.tier || (guest ? 'guest' : 'member');
    const block = rejection ? (Object.hasOwn(messages, code) ? code : 'rate_limit')
      : valid && quota.remaining === 0 ? tier + '_limit' : '';
    const retry = Math.max(1, Math.min(60, Number(response.headers.get('Retry-After')) || 60));
    const until = block === 'rate_limit' ? Date.now() + retry * 1000
      : Date.parse(quota?.resetAt) || midnight();
    state = {block, until, tier, remaining: quota?.remaining, limit: quota?.limit};
    // Never carry a newly signed-in user's allowance into a guest session, or vice versa.
    if (tier === (guest ? 'guest' : 'member')) {
      try { sessionStorage.setItem(key, JSON.stringify(state)); } catch {}
    }
    schedule();
  }
  function html(find = false) {
    const block = state?.block;
    const visitor = state ? state.tier === 'guest' : guest;
    let note = visitor ? '访客同一公网 IP 每天共享 2 轮 AI' : '账号每天可使用 6 轮 AI';
    if (Number.isInteger(state?.remaining) && Number.isInteger(state.limit))
      note = (visitor ? '访客' : '账号') + '今日剩余 ' + state.remaining + ' / ' + state.limit + ' 轮 AI';
    if (Object.hasOwn(messages, block)) note = messages[block];
    if (block && block !== 'rate_limit') note += '，北京时间 0 点重置';
    const login = block === 'guest_limit'
      ? '<a data-quota-login href="/account/login/?next=' + encodeURIComponent(location.pathname) + '">登录或注册</a>' : '';
    const browse = block && !find ? '<a data-quota-find href="/">继续找参考</a>' : '';
    return '<span data-ai-quota role="status">' + note + login + browse + '</span>';
  }
  return { receive, html, blocked: () => !!state?.block, dispose: () => clearTimeout(timer) };
}
