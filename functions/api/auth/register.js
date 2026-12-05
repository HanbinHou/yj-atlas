import {
  json, sameOrigin, validEmail, normalizeEmail, hashPassword,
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

  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  const name = String(body.name || '').trim().slice(0, 40);

  if (!validEmail(email)) return json({ error: '请输入有效的邮箱地址' }, 400);
  if (password.length < 8 || password.length > 72) return json({ error: '密码长度需为 8–72 位' }, 400);

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) return json({ error: '该邮箱已注册，请直接登录' }, 409);

  const passwordHash = await hashPassword(password);
  const result = await env.DB.prepare(
    `INSERT INTO users (email, password_hash, name, status) VALUES (?, ?, ?, 'active')`
  ).bind(email, passwordHash, name || null).run();
  const userId = result.meta?.last_row_id;
  if (!userId) return json({ error: '注册失败，请稍后重试' }, 500);

  const token = await createSession(env.DB, userId, request);
  return json(
    { ok: true, user: { email, name: name || null } },
    200,
    { 'set-cookie': sessionCookie(token) }
  );
}

export async function onRequest({ request }) {
  return json({ error: 'Method Not Allowed' }, 405, { allow: 'POST' });
}
