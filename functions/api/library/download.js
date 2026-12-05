import { json, currentUser } from '../../_lib/auth.js';

// 会员下载入口：只有登录且状态正常的会员才能拿到真实链接。
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: '数据库未配置' }, 500);

  const user = await currentUser(request, env);
  if (!user) return json({ error: '请先注册或登录会员账号' }, 401);

  const id = new URL(request.url).searchParams.get('id');
  if (!id || !/^YJ-\d{4}$/.test(id)) return json({ error: '参数错误' }, 400);

  const row = await env.DB.prepare(
    'SELECT book_id, provider, url, code FROM book_files WHERE book_id = ? AND visible = 1'
  ).bind(id).first();

  if (!row) return json({ error: '本书暂未开放下载' }, 404);

  return json({
    ok: true,
    provider: row.provider,
    url: row.url,
    code: row.code || '',
    note: '链接来自外部网盘，若失效请在联系页留言。',
  });
}

export async function onRequest({ request }) {
  return json({ error: 'Method Not Allowed' }, 405, { allow: 'GET' });
}
