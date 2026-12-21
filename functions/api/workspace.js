import {currentUser,json,sameOrigin} from '../_lib/auth.js';
import {prepareTables} from '../_lib/workspace-db.js';
import studies from '../../src/data/illustrated-cases.json' with { type:'json' };

// The server controls valid cross-device references. Local uploads and chat are
// deliberately absent from both the write contract and the response.
const targets = new Map();
for (const c of studies) {
  targets.set(c.id,[c.id,'']);
  for (const id of Object.keys(c.photos)) targets.set(id,[c.id,id]);
  c.sections.forEach((_,i)=>{
    const id=c.id+'-S'+(i+1);
    targets.set(id,[c.id,id]);
  });
}

const summarySQL = `SELECT COALESCE(s.name,'我的场地') AS name,COALESCE(s.brief,'') AS facts,
   COALESCE(w.revision,0) AS revision
 FROM (SELECT ? AS id) u LEFT JOIN owner_sites s ON s.user_id=u.id
 LEFT JOIN workspace_sync w ON w.user_id=u.id`;
const savedSQL = `SELECT r.case_id,r.image_id FROM site_saves r
 JOIN reference_targets t USING(case_id,image_id)
 WHERE r.user_id=? AND t.active=1 ORDER BY r.rowid DESC`;
const ownsWrite='EXISTS (SELECT 1 FROM workspace_sync WHERE user_id=? AND writer=?)';
function readStatements(db,id) {
  return [db.prepare(summarySQL).bind(id),db.prepare(savedSQL).bind(id)];
}
function snapshot(id,results,conflict=false) {
  const data=results.at(-2).results[0];
  const saved=results.at(-1).results.filter(r=>targets.get(r.image_id||r.case_id)?.[0]===r.case_id)
    .map(r=>r.image_id||r.case_id);
  return json({ok:!conflict,userId:id,revision:data.revision,name:data.name,facts:data.facts,saved,
    ...(conflict?{error:'另一台设备已更新场地，请合并后再保存。'}:{})},conflict?409:200);
}

function valid(data) {
  return data && Object.keys(data).every(k=>['userId','revision','name','facts','saved'].includes(k)) &&
    Number.isSafeInteger(data.revision) && data.revision>=0 && Number.isSafeInteger(data.userId) &&
    typeof data.name==='string' && data.name.trim().length>0 && [...data.name].length<=28 &&
    typeof data.facts==='string' && [...data.facts].length<=650 && !/[\0]/.test(data.name+data.facts) &&
    Array.isArray(data.saved) && data.saved.length<=targets.size &&
    data.saved.every(key=>targets.has(key)) && new Set(data.saved).size===data.saved.length;
}

async function update(db,id,data) {
  // The version claim and its dependent writes execute as one D1 batch.
  // A stale version gets a read-only snapshot even when another write races.
  const mark=crypto.randomUUID(), v=data.revision;
  const rows=JSON.stringify(data.saved.map(key=>targets.get(key)).reverse());
  const fromRows="SELECT value->>0 AS c,value->>1 AS m FROM json_each(?)";
  const results=await db.batch([
    db.prepare(`INSERT INTO workspace_sync(user_id,revision,writer)
      SELECT ?,1,? WHERE ?=0 OR EXISTS(SELECT 1 FROM workspace_sync WHERE user_id=? AND revision=?)
      ON CONFLICT(user_id) DO UPDATE SET revision=revision+1,writer=excluded.writer
      WHERE revision=? RETURNING revision`).bind(id,mark,v,id,v,v),
    db.prepare(`INSERT INTO owner_sites(user_id,name,brief)
      SELECT ?,?,? WHERE ${ownsWrite}
      ON CONFLICT(user_id) DO UPDATE SET name=excluded.name,brief=excluded.brief,updated_at=CURRENT_TIMESTAMP`)
      .bind(id,data.name,data.facts,id,mark),
    db.prepare(`INSERT INTO reference_targets(case_id,image_id)
      SELECT c,m FROM (${fromRows}) WHERE ${ownsWrite} ON CONFLICT(case_id,image_id) DO NOTHING`)
      .bind(rows,id,mark),
    db.prepare(`DELETE FROM site_saves WHERE user_id=? AND ${ownsWrite}
      AND (case_id,image_id) NOT IN (${fromRows})`).bind(id,id,mark,rows),
    db.prepare(`INSERT INTO site_saves(user_id,case_id,image_id)
      SELECT ?,value->>0,value->>1 FROM json_each(?) WHERE ${ownsWrite}
      ORDER BY key ON CONFLICT(user_id,case_id,image_id) DO NOTHING`).bind(id,rows,id,mark),
    ...readStatements(db,id)
  ]);
  return snapshot(id,results,!results[0].results.length);
}

export async function onRequest({request,env}) {
  const write=request.method==='POST';
  if(!write && request.method!=='GET') return json({error:'请求方式不支持'},405,{allow:'GET, POST'});
  if(!sameOrigin(request) || (write && (request.headers.get('origin')!==new URL(request.url).origin ||
    request.headers.get('x-atlas-client')!=='workspace'))) return json({error:'请从 Atlas 页面操作。'},403);
  if (!env.DB) return json({error:'云端暂不可用，请保留本机资料。'},503);
  try {
    // A GET checks storage availability even when the session has expired.
    // No private record can be read or saved without an active session.
    await prepareTables(env.DB);
    const user=await currentUser(request,env);
    if (!user) return json({error:'请重新登录后同步。'},401);
    let data;
    if (write) {
      if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) return json({error:'需要 JSON 数据。'},415);
      if (Number(request.headers.get('content-length'))>16384) return json({error:'资料过长。'},413);
      try {
        const body=await request.text();
        if(body.length>16384) return json({error:'资料过长。'},413);
        data=JSON.parse(body);
      } catch {return json({error:'资料格式有误。'},400)}
      if(!valid(data)) return json({error:'请检查场地名称、说明和收藏编号。'},400);
      if(data.userId!==user.id) return json({error:'登录账号已切换，请重新打开场地。'},403);
    }
    if (write) return await update(env.DB,user.id,data);
    return snapshot(user.id,await env.DB.batch(readStatements(env.DB,user.id)));
  } catch {
    return json({error:'云端同步暂时不可用，重新打开时请保留本机资料。'},503);
  }
}
