-- Public aliases contain no phone data. Private lookups depend on a stable PHONE_HMAC_SECRET.
CREATE TABLE IF NOT EXISTS phone_key_guard (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  key_tag TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS phone_identities (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone_hash TEXT NOT NULL UNIQUE,
  tail TEXT NOT NULL CHECK(length(tail)=4),
  verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS phone_challenges (
  id TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  network_hash TEXT NOT NULL,
  created INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  stage TEXT NOT NULL CHECK(stage IN ('sending','ready','checking','closed'))
);
CREATE INDEX IF NOT EXISTS phone_challenges_created ON phone_challenges(created);
CREATE INDEX IF NOT EXISTS phone_challenges_phone ON phone_challenges(phone_hash,created);
CREATE INDEX IF NOT EXISTS phone_challenges_ip ON phone_challenges(network_hash,created);
