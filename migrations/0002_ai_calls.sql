-- Atlas AI trial. No account, contact, prompt, document or raw IP is stored here.
CREATE TABLE IF NOT EXISTS ai_calls (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  actor TEXT NOT NULL,
  network TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('guest','member')),
  mode TEXT NOT NULL CHECK (mode IN ('find','site','guide')),
  state TEXT NOT NULL CHECK (state IN ('reserved','ok','failed','filtered')),
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ai_calls_day_actor ON ai_calls(day, actor, state);
CREATE INDEX IF NOT EXISTS ai_calls_day_network ON ai_calls(day, network);
