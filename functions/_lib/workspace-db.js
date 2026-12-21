// Mirrors migrations/0003_workspace.sql. Only run after the original DB is available.
export const schema = `CREATE TABLE IF NOT EXISTS reference_targets (
  case_id TEXT NOT NULL CHECK(length(case_id)>0),
  image_id TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  PRIMARY KEY(case_id,image_id)
);
-- One private workspace per account for this phase.
CREATE TABLE IF NOT EXISTS owner_sites (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '我的场地' CHECK(length(trim(name)) BETWEEN 1 AND 80),
  brief TEXT NOT NULL DEFAULT '' CHECK(length(brief)<=3000),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS site_saves (
  user_id INTEGER NOT NULL REFERENCES owner_sites(user_id) ON DELETE CASCADE,
  case_id TEXT NOT NULL,
  image_id TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '' CHECK(length(note)<=500),
  saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id,case_id,image_id),
  FOREIGN KEY(case_id,image_id) REFERENCES reference_targets(case_id,image_id)
);
CREATE INDEX IF NOT EXISTS site_saves_by_target ON site_saves(case_id,image_id);
-- image_id holds a public photo or section ID. Empty for an entire case.
CREATE TABLE IF NOT EXISTS workspace_sync (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision>0),
  writer TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_window (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_expiry ON auth_window(expires);`;
const initialized = new WeakSet();
export async function prepareTables(db) {
  if (initialized.has(db)) return;
  // Check the actual schema without returning any rows. Avoid DDL on every
  // cold start. Existing accounts and sessions must already be provisioned.
  const probe = () => db.prepare(`SELECT u.id,s.user_id,w.revision,p.name,f.image_id,t.active,a.attempts
    FROM users u, sessions s, workspace_sync w, owner_sites p, site_saves f,
    reference_targets t, auth_window a WHERE 0`).all();
  try {
    await probe();
  } catch (e) {
    if (!/no such table: (?:main\.)?(?:workspace_sync|owner_sites|site_saves|reference_targets|auth_window)\b/i.test(String(e))) throw e;
    const statements = schema.replace(/--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean);
    await db.batch(statements.map(s=>db.prepare(s)));
    await probe();
  }
  initialized.add(db);
}
