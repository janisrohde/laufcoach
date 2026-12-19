-- Plan-Verschiebung durch den Coach: ab from_date wird der ganze Plan um `days` Tage nach hinten geschoben.
CREATE TABLE IF NOT EXISTS plan_shifts (id INTEGER PRIMARY KEY AUTOINCREMENT, from_date TEXT NOT NULL, days INTEGER NOT NULL, reason TEXT, created_at TEXT NOT NULL);
