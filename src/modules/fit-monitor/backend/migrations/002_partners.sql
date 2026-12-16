-- updated_at is Unix milliseconds.
CREATE TABLE fit_monitor_partners (
  account_id INTEGER PRIMARY KEY,
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 12),
  updated_at INTEGER NOT NULL
);
