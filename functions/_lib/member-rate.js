import { networkKey } from './ai-quota.js';
import { sha256hex, json } from './auth.js';
import { prepareTables } from './workspace-db.js';

// Count attempts before expensive password processing. No cleartext email or
// network address in this table. Unconfigured local fixtures share one bucket.
export async function checkEmailLimit({request,env},mode,email) {
  const signup=mode==='register',now=Math.floor(Date.now()/1000);
  const window=signup?3600:900;
  const start=now-now%window;
  const ip=request.headers.has('CF-Connecting-IP')?networkKey(request):'local';
  const key=[env.AUTH_RATE_SECRET||'',start,mode,ip].join('|');
  const values=[[await sha256hex(key),signup?8:40]];
  if (!signup) values.push([await sha256hex(key+'|'+email),12]);
  await prepareTables(env.DB);
  const ops=values.map(([bucket,max])=>env.DB.prepare(`INSERT INTO auth_window(bucket,attempts,expires)
     VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1
     WHERE attempts<? RETURNING attempts`).bind(bucket,start+window,max));
  ops.push(env.DB.prepare('DELETE FROM auth_window WHERE expires<=?').bind(now));
  const results=await env.DB.batch(ops);
  if(values.some((_,i)=>!results[i].results.length)){
    return json({error:'操作频繁，请稍后再试。'},429,{'retry-after':String(start+window-now)});
  }
  return null;
}
