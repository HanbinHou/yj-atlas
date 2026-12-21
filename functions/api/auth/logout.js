import { json, readCookie, sha256hex, clearSessionCookie, sameOrigin } from '../../_lib/auth.js';

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: '请通过页面退出' }, 405, {allow:'POST'});
  if (!sameOrigin(request)) return json({ error: '非法来源' }, 403);
  if (!env.DB) return json({ error: '数据库未配置' }, 500);
  const token = readCookie(request, 'yj_session');
  if (token) {
    const tokenHash = await sha256hex(token);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
}
