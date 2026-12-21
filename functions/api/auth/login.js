import { checkEmailLimit } from '../../_lib/member-rate.js';
import {
  json, sameOrigin, normalizeEmail, verifyPassword, phoneOnly, validEmail,
  createSession, sessionCookie,
} from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: '数据库未配置' }, 500);
  if (!sameOrigin(request)) return json({ error: '非法来源' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: '请求格式错误' }, 400);
  }

  const email = normalizeEmail(body?.email);
  const password = String(body?.password || '');
  if (!email || !password) return json({ error: '请输入邮箱和密码' }, 400);
  if (phoneOnly(email) || !validEmail(email) || password.length > 72)
    return json({ error: '邮箱或密码不正确' }, 401);

  try {
    const limited = await checkEmailLimit({request,env}, 'login', email);
    if (limited) return limited;
  } catch { return json({ error: '会员服务暂时无法连接，请稍后重试。' }, 503); }

  const user = await env.DB.prepare(
    'SELECT id, email, name, password_hash, status FROM users WHERE email = ?'
  ).bind(email).first();

  // 统一错误文案，避免暴露邮箱是否存在
  if (!user || user.status !== 'active') return json({ error: '邮箱或密码不正确' }, 401);
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return json({ error: '邮箱或密码不正确' }, 401);

  await env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?")
    .bind(user.id).run();

  const token = await createSession(env.DB, user.id, request);
  return json(
    { ok: true, user: { email: user.email, name: user.name } },
    200,
    { 'set-cookie': sessionCookie(token) }
  );
}

export async function onRequest({ request }) {
  return json({ error: 'Method Not Allowed' }, 405, { allow: 'POST' });
}
