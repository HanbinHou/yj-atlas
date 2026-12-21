import { currentUser } from './auth.js';

// Test-period defaults. Optional production overrides must be small positive integers.
const DAY = 86_400_000;
const OFFSET = 8 * 3600_000;
const encoder = new TextEncoder();

export function billingDay(now) {
  const index = Math.floor((now + OFFSET) / DAY);
  return {
    day: new Date(index * DAY).toISOString().slice(0, 10),
    resetAt: new Date((index + 1) * DAY - OFFSET).toISOString(),
  };
}

function ceiling(value, fallback) {
  return /^[1-9]\d{0,3}$/.test(String(value)) ? Number(value) : fallback;
}

export function networkKey(request) {
  // Cloudflare overwrites this header on public edge traffic. Never trust X-Forwarded-For.
  const ip = request.headers.get('CF-Connecting-IP')?.trim().toLowerCase();
  if (!ip || !/^[a-f0-9:.]{2,45}$/.test(ip)) throw new Error('Missing edge network');
  if (!ip.includes(':')) return ip;
  // Group temporary IPv6 addresses in the same /64.
  const canonical = new URL('http://[' + ip + ']/').hostname.slice(1, -1);
  const [front, end] = canonical.split('::');
  const a = front ? front.split(':') : [], b = end ? end.split(':') : [];
  const words = [...a, ...Array(8 - a.length - b.length).fill('0'), ...b];
  if (words.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
    const bytes = words.slice(-2).map(x => parseInt(x, 16));
    return bytes.flatMap(x => [x >> 8, x & 255]).join('.');
  }
  return words.slice(0, 4).join(':') + '::/64';
}

async function dailyIds(env, day, request, user) {
  const secret = env.AI_QUOTA_SECRET || env.DEEPSEEK_API_KEY;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hash = async value => {
    const input = encoder.encode('atlas-ai:v1:' + day + ':' + value);
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, input));
    return Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
  };
  const network = await hash('network:' + networkKey(request));
  const actor = user ? await hash('account:' + user.id) : network;
  return { actor, network };
}

// The conditional INSERT reserves before any paid request. A second request cannot
// pass the same check against a stale count. Failed calls still count towards cost guards.
const counts = `SELECT
  (SELECT COUNT(*) FROM ai_calls WHERE day=? AND actor=? AND state IN ('reserved','ok')) AS used,
  (SELECT COUNT(*) FROM ai_calls WHERE day=? AND network=?) AS network_calls,
  (SELECT COUNT(*) FROM ai_calls WHERE day=?) AS site_calls`;
const reserve = `INSERT INTO ai_calls(id,day,actor,network,tier,mode,state)
  SELECT ?,?,?,?,?,?,'reserved' FROM (${counts})
  WHERE used < ? AND network_calls < ? AND site_calls < ?`;

export const schema = [
  `CREATE TABLE IF NOT EXISTS ai_calls (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  actor TEXT NOT NULL,
  network TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('guest','member')),
  mode TEXT NOT NULL CHECK (mode IN ('find','site','guide')),
  state TEXT NOT NULL CHECK (state IN ('reserved','ok','failed','filtered')),
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0
)`,
  `CREATE INDEX IF NOT EXISTS ai_calls_day_actor ON ai_calls(day, actor, state)`,
  `CREATE INDEX IF NOT EXISTS ai_calls_day_network ON ai_calls(day, network)`,
];

async function meterBatch(db, statements) {
  try {
    return await db.batch(statements);
  } catch (err) {
    // New bindings can start empty. Only bootstrap our own table when it is absent.
    if (!/no such table:\s*(?:main\.)?ai_calls\b/i.test(String(err) + ' ' + String(err?.cause))) throw err;
    await db.batch(schema.map(sql => db.prepare(sql)));
    return db.batch(statements);
  }
}

async function identify({request, env}, now) {
  const db = env.DB;
  if (!db) throw new Error('Quota storage unavailable');
  const user = await currentUser(request, env);
  const tier = user ? 'member' : 'guest';
  const limit = user ? ceiling(env.AI_MEMBER_DAILY, 6) : 2;
  const networkMax = ceiling(env.AI_NETWORK_DAILY, 12);
  const siteMax = ceiling(env.AI_SITE_DAILY, 100);
  const { day, resetAt } = billingDay(now);
  const { actor, network } = await dailyIds(env, day, request, user);
  return { day, resetAt, actor, network, tier, limit, networkMax, siteMax, db };
}

// Expose only the caller's own balance, never site usage or internal identifiers.
export async function readQuota(context, now = Date.now()) {
  const { db, day, actor, tier, limit, resetAt } = await identify(context, now);
  const [read] = await meterBatch(db, [
    db.prepare("SELECT COUNT(*) AS used FROM ai_calls WHERE day=? AND actor=? AND state IN ('reserved','ok')")
      .bind(day, actor)
  ]);
  const used = read.results[0].used;
  if (!read.success || !Number.isInteger(used)) throw new Error('Missing quota state');
  return { tier, limit, remaining: Math.max(0, limit - used), resetAt };
}

export async function reserveTurn(context, mode, now = Date.now()) {
  const { day, resetAt, actor, network, tier, limit, networkMax, siteMax, db } = await identify(context, now);
  const id = crypto.randomUUID();
  const args = [day, actor, day, network, day];
  const [write, read] = await meterBatch(db, [
    db.prepare(reserve).bind(id, day, actor, network, tier, mode, ...args, limit, networkMax, siteMax),
    db.prepare(counts).bind(...args),
    db.prepare("DELETE FROM ai_calls WHERE day < date(?, '-6 days')").bind(day),
  ]);
  const stats = read.results[0];
  if (!write.success || !read.success || !stats || !Number.isInteger(stats.used)) throw new Error('Missing quota state');
  const quota = { tier, limit, remaining: Math.max(0, limit - stats.used), resetAt };
  if (write.meta.changes !== 1) {
    const deny = (code, error) => ({ code, error, quota });
    if (stats.used >= limit) return tier === 'member'
      ? deny('member_limit', '今日账号的 AI 额度已用完，北京时间明天零点恢复。')
      : deny('guest_limit', '当前网络今天的 2 轮访客体验已用完，登录后可使用账号额度。');
    if (stats.network_calls >= networkMax) return deny('network_limit', '当前网络今天的 AI 调用已达上限，明天再试。');
    if (stats.site_calls >= siteMax) return deny('site_limit', '今天的全站 AI 额度已用完，明天再试。');
    throw new Error('Quota reservation failed');
  }
  const tokens = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  async function settle(state, usage) {
    const result = await db.prepare(`UPDATE ai_calls SET state=?,input_tokens=?,output_tokens=?
      WHERE id=? AND state='reserved'`).bind(state, tokens(usage?.prompt_tokens), tokens(usage?.completion_tokens), id).run();
    if (!result.success || result.meta.changes !== 1) throw new Error('Quota confirmation failed');
    if (state !== 'ok') {
      const current = await db.prepare(counts).bind(...args).first();
      quota.remaining = Math.max(0, limit - current.used);
    }
    return quota;
  }
  return { quota, settle };
}
