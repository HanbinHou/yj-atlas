import { json } from '../../_lib/auth.js';

// 管理接口：写入/更新某本书的下载链接。需要 ADMIN_KEY。
// POST /api/admin/files  { bookId, provider, url, code, visible }
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: '数据库未配置' }, 500);
  const key = request.headers.get('x-admin-key') || '';
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: '无权限' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: '请求格式错误' }, 400);
  }

  const bookId = String(body.bookId || '');
  if (!/^YJ-\d{4}$/.test(bookId)) return json({ error: 'bookId 格式错误' }, 400);
  const provider = body.provider === 'r2' ? 'r2' : 'baidu';
  const url = String(body.url || '').trim();
  if (!url) return json({ error: '缺少 url' }, 400);
  const code = String(body.code || '').trim().slice(0, 20);
  const visible = body.visible === false ? 0 : 1;

  await env.DB.prepare(
    `INSERT INTO book_files (book_id, provider, url, code, visible, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(book_id) DO UPDATE SET
       provider = excluded.provider, url = excluded.url, code = excluded.code,
       visible = excluded.visible, updated_at = datetime('now')`
  ).bind(bookId, provider, url, code, visible).run();

  return json({ ok: true, bookId, provider, visible });
}

export async function onRequest({ request }) {
  return json({ error: 'Method Not Allowed' }, 405, { allow: 'POST' });
}
