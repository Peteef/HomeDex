-- account_id has no foreign key, because a module reads no platform tables.
CREATE TABLE fit_monitor_entries (
  id INTEGER PRIMARY KEY,
  account_id INTEGER NOT NULL,
  entry_on TEXT NOT NULL,
  weight_tenths INTEGER NOT NULL CHECK (weight_tenths BETWEEN 200 AND 3000),
  note TEXT CHECK (note IS NULL OR length(note) BETWEEN 1 AND 200),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (account_id, entry_on)
);
