-- Neujahr 2027: Protokoll der Nachrichten, Kapseln, Uhr-Status
CREATE TABLE IF NOT EXISTS push_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, kind TEXT NOT NULL, key TEXT, status TEXT NOT NULL, ok INTEGER NOT NULL DEFAULT 0, reason TEXT);
CREATE INDEX IF NOT EXISTS push_attempts_key ON push_attempts(key);
CREATE TABLE IF NOT EXISTS caps_taken (date TEXT NOT NULL, product TEXT NOT NULL, amount REAL NOT NULL, taken_at TEXT NOT NULL, PRIMARY KEY (date, product));
CREATE TABLE IF NOT EXISTS caps_box (week TEXT PRIMARY KEY, content TEXT NOT NULL, filled_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS watch_items (date TEXT PRIMARY KEY, hash TEXT NOT NULL, ok INTEGER NOT NULL, at TEXT NOT NULL, err TEXT);
