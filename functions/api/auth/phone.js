import { currentUser, createSession, json, randomToken, readCookie, sessionCookie, sha256hex } from '../../_lib/auth.js';
import { networkKey } from '../../_lib/ai-quota.js';
import { configured, mac, sendCode, checkCode } from '../../_lib/phone-provider.js';

const cookieName = '__Host-atlas-sms';
// Old Pages deployment URLs can outlive a production rollback. Keep billable
// requests and the session cookies on the canonical Atlas site only.
const active = (env,request) => new URL(request.url).origin === 'https://yjatlas.com' && configured(env);
const unavailable = () => json({error:'手机号登录暂未开通，请使用邮箱。'},503);
const denied = () => json({error:'验证码已失效或未在当前浏览器申请，请重新获取。'},400);
const busy = () => json({error:'短信服务暂时不可用，请稍后再试或使用邮箱。'},503);
const conflict = () => json({error:'当前账号或手机号已经绑定，无法重复绑定或合并账号。'},409);

// Same statements as migrations/0004_phone.sql. Existing deployments can opt in
// without touching the user's email identity or the other D1 tables.
const schema = [
  `CREATE TABLE IF NOT EXISTS phone_key_guard (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  key_tag TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS phone_identities (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone_hash TEXT NOT NULL UNIQUE,
  tail TEXT NOT NULL CHECK(length(tail)=4),
  verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE TABLE IF NOT EXISTS phone_challenges (
  id TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  network_hash TEXT NOT NULL,
  created INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  stage TEXT NOT NULL CHECK(stage IN ('sending','ready','checking','closed'))
)`,
  `CREATE INDEX IF NOT EXISTS phone_challenges_created ON phone_challenges(created)`,
  `CREATE INDEX IF NOT EXISTS phone_challenges_phone ON phone_challenges(phone_hash,created)`,
  `CREATE INDEX IF NOT EXISTS phone_challenges_ip ON phone_challenges(network_hash,created)`,
];

async function setup(env) {
  const db = env.DB;
  const tag = await mac(env.PHONE_HMAC_SECRET, 'atlas:phone:key-version:v1');
  // Changing the phone key silently would split existing accounts. Fail closed.
  let found;
  try {
    found = await db.prepare('SELECT key_tag FROM phone_key_guard WHERE singleton=1').first();
  } catch (e) {
    if (!/no such table: (?:main\.)?phone_key_guard/i.test(String(e))) throw e;
  }
  if (!found) {
    const results = await db.batch([
      ...schema.map(sql => db.prepare(sql)),
      db.prepare('INSERT OR IGNORE INTO phone_key_guard VALUES(1,?)').bind(tag),
      db.prepare('SELECT key_tag FROM phone_key_guard WHERE singleton=1'),
    ]);
    found = results.at(-1).results[0];
  }
  if (found?.key_tag !== tag) throw Error('Phone configuration mismatch');
}

async function onRequestGet({env,request}) {
  const disabled = {enabled:false,bound:false,maskedPhone:null};
  if (!active(env,request)) return json(disabled);
  try {
    await setup(env);
    const user = await currentUser(request,env);
    const row = user && await env.DB.prepare('SELECT tail FROM phone_identities WHERE user_id=?').bind(user.id).first();
    return json({enabled:true,signedIn:!!user,bound:!!row,maskedPhone:row ? '*******'+row.tail : null});
  } catch {
    return json({...disabled,error:'手机号登录暂不可用。'},503);
  }
}

async function send({env,request},phone,phoneHash,id,token) {
  const db = env.DB;
  const network = await mac(env.PHONE_HMAC_SECRET,'atlas:sms:network:'+networkKey(request));
  // Reserve before making a paid request. Failures count toward all rolling
  // windows. Each network includes one public IPv4 or an IPv6 /64.
  const [,reservation] = await db.batch([
    db.prepare('DELETE FROM phone_challenges WHERE created <= unixepoch()-86400'),
    db.prepare(`INSERT INTO phone_challenges (id,phone_hash,network_hash,created,stage)
      SELECT ?1,?2,?3,unixepoch(),'sending'
      WHERE NOT EXISTS (SELECT 1 FROM phone_challenges WHERE phone_hash=?2 AND
        (created>unixepoch()-60 OR (stage='checking' AND created>unixepoch()-300)))
      AND (SELECT count(*) FROM phone_challenges WHERE phone_hash=?2) < 5
      AND (SELECT count(*) FROM phone_challenges WHERE network_hash=?3 AND created>unixepoch()-3600) < 10
      AND (SELECT count(*) FROM phone_challenges) < 50`).bind(id,phoneHash,network),
  ]);
  if (reservation.meta.changes !== 1) {
    const recent = await db.prepare('SELECT MAX(created)+60-unixepoch() AS remaining FROM phone_challenges WHERE phone_hash=?').bind(phoneHash).first();
    if (recent?.remaining > 0) {
      return json({error:'刚申请过验证码，请先查看短信。',retryAfter:recent.remaining},429,{'retry-after':String(recent.remaining)});
    }
    return json({error:'短信申请次数已达上限，请稍后再试。已有邮箱账号可以用邮箱登录。'},429);
  }
  await sendCode(env,phone,id.slice(0,32));
  await db.prepare("UPDATE phone_challenges SET stage='ready' WHERE id=?").bind(id).run();
  return json({ok:true,retryAfter:60},200,{
    'set-cookie': `${cookieName}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=300`,
  });
}

async function verify({env},phone,phoneHash,id,code) {
  const db = env.DB;
  const claim = await db.prepare(`UPDATE phone_challenges SET stage='checking',attempts=attempts+1
    WHERE id=?1 AND phone_hash=?2 AND stage='ready' AND attempts<5 AND created>unixepoch()-300
    AND created=(SELECT MAX(created) FROM phone_challenges WHERE phone_hash=?2)`).bind(id,phoneHash).run();
  if (claim.meta.changes !== 1) return denied();
  let passed = false;
  try {
    passed = await checkCode(env,phone,id.slice(0,32),code);
  } catch {
    // A transport/protocol error might hide a redeemed code. Consume the challenge.
    await db.prepare("UPDATE phone_challenges SET stage='closed' WHERE id=?").bind(id).run();
    return busy();
  }
  const result = await db.prepare(`UPDATE phone_challenges
    SET stage=CASE WHEN ?1=1 OR attempts>=5 THEN 'closed' ELSE 'ready' END
    WHERE id=?2 AND stage='checking' AND created>unixepoch()-300`).bind(passed?1:0,id).run();
  if (!result.meta.changes) return denied();
  return passed ? null : json({error:'验证码有误，请核对最新短信。连续输错 5 次需重新获取。'},400);
}

async function signIn({env,request},phoneHash,tail) {
  const db = env.DB;
  // Legacy users.email is required. Random, non-deliverable aliases have no
  // usable password. Existing identities are never replaced or merged.
  const alias = crypto.randomUUID()+'@phone.invalid';
  const results = await db.batch([
    db.prepare(`INSERT INTO users(email,password_hash) SELECT ?,'!phone'
      WHERE NOT EXISTS (SELECT 1 FROM phone_identities WHERE phone_hash=?)`).bind(alias,phoneHash),
    db.prepare(`INSERT INTO phone_identities(user_id,phone_hash,tail)
      SELECT id,?,? FROM users WHERE email=? AND password_hash='!phone'`).bind(phoneHash,tail,alias),
    db.prepare(`UPDATE users SET last_login_at=CURRENT_TIMESTAMP WHERE status='active'
      AND id=(SELECT user_id FROM phone_identities WHERE phone_hash=?) RETURNING id`).bind(phoneHash),
  ]);
  const user = results[2].results[0];
  if (!user) return json({error:'当前账号无法登录。'},403);
  const session = await createSession(db,user.id,request);
  return json({ok:true},200,{'set-cookie':sessionCookie(session)});
}

async function onRequestPost(ctx) {
  const {env,request} = ctx;
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return json({error:'请从本站发起请求。'},403);
  if (!active(env,request)) return unavailable();
  if (!/^application\/json\b/i.test(request.headers.get('content-type')||'') ||
      Number(request.headers.get('content-length')) > 1024) return json({error:'请求格式错误。'},400);
  let body;
  try {
    const text = await request.text();
    if (text.length > 1024) return json({error:'请求过长。'},413);
    body = JSON.parse(text);
  } catch { return json({error:'请求格式错误。'},400); }
  const {phone:raw,action,intent,code} = body || {};
  if (!['send','verify'].includes(action) || !['login','bind'].includes(intent))
    return json({error:'请选择手机号登录或绑定手机。'},400);
  const phone = typeof raw==='string' ? raw.trim().replace(/^\+86\s*/,'') : '';
  if (!/^1[3-9]\d{9}$/.test(phone)) return json({error:'请输入 11 位中国大陆手机号。'},400);
  if (action==='verify' && (typeof code!=='string' || !/^\d{6}$/.test(code)))
    return json({error:'请输入 6 位数字验证码。'},400);
  try {
    await setup(env);
    const user = await currentUser(request,env);
    if (intent==='bind' && !user) return json({error:'请先登录要绑定的邮箱账号。'},401);
    if (intent==='login' && user) return json({error:'已登录，请先退出或在账号页绑定手机。'},409);
    if (user && await env.DB.prepare('SELECT 1 FROM phone_identities WHERE user_id=?').bind(user.id).first())
      return conflict();
    const phoneHash = await mac(env.PHONE_HMAC_SECRET,'atlas:phone:v1:+86'+phone);
    // The random cookie, intent, current session, phone and owner must all match.
    const token = action==='send' ? randomToken() : readCookie(request,cookieName);
    if (!/^[\w-]{43}$/.test(token||'')) return denied();
    const session = user ? readCookie(request,'yj_session') : '';
    const id = await sha256hex(JSON.stringify([token,intent,session,user?.id,phoneHash]));
    if (action==='send') return await send(ctx,phone,phoneHash,id,token);
    const failure = await verify(ctx,phone,phoneHash,id,code);
    if (failure) return failure;
    if (intent==='login') return await signIn(ctx,phoneHash,phone.slice(-4));
    // Binding never moves a number to another account and never creates a session.
    if ((await currentUser(request,env))?.id !== user.id) return denied();
    const insert = await env.DB.prepare(`INSERT OR IGNORE INTO phone_identities(user_id,phone_hash,tail)
      SELECT id,?,? FROM users WHERE id=? AND status='active'`).bind(phoneHash,phone.slice(-4),user.id).run();
    return insert.meta.changes===1 ? json({ok:true}) : conflict();
  } catch {
    return busy();
  }
}

export { onRequestGet, onRequestPost };
