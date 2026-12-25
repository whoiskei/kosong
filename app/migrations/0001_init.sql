-- One row per tab that has been sent. The organiser's browser holds the key; only its hash is stored.
CREATE TABLE tabs (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- One row per friend who owes something: the short link id and what their page shows.
CREATE TABLE links (
  id TEXT PRIMARY KEY,
  tab_id TEXT NOT NULL REFERENCES tabs(id) ON DELETE CASCADE,
  person TEXT NOT NULL,
  data TEXT NOT NULL,
  paid_at INTEGER,
  created_at INTEGER NOT NULL,
  UNIQUE (tab_id, person)
);
CREATE INDEX links_tab ON links(tab_id);
