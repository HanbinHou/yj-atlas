// Execute the same prepared SQL as D1 in local, in-memory SQLite. No remote dependencies.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createSession } from '../functions/_lib/auth.js';

export function testDB(migrate = false) {
  const sqlite = new DatabaseSync(':memory:');
  const migration = name => readFileSync(new URL('../migrations/' + name, import.meta.url), 'utf8');
  sqlite.exec(migration('0001_members.sql'));
  if (migrate) sqlite.exec(migration('0002_ai_calls.sql'));
  function prepare(query) {
    let values = [];
    const stmt = {
      bind(...args) { values = args; return stmt; },
      run() {
        const statement = sqlite.prepare(query);
        if (statement.columns().length) return {success:true,results:statement.all(...values),meta:{changes:0}};
        return {success:true,results:[],meta:statement.run(...values)};
      },
      first() { return sqlite.prepare(query).get(...values) || null; }
    };
    return stmt;
  }
  const db = {
    sqlite, prepare,
    batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const result = statements.map(stmt => stmt.run());
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    async login(id) {
      sqlite.prepare("INSERT OR IGNORE INTO users (id,email,password_hash) VALUES (?,?,?)")
        .run(id, 'fixture' + id + '@example.invalid','test');
      return 'yj_session=' + await createSession(db, id, new Request('https://example.invalid/'));
    }
  };
  return db;
}
