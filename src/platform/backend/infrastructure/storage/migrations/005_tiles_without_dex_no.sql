-- SQLite cannot drop a UNIQUE column, so the tiles table is rebuilt. Migrations run in a
-- transaction with foreign keys on, where dropping tiles would cascade into pins and tile_texts,
-- so those two are rebuilt too and dropped first. Renaming new_tiles to tiles then rewrites
-- their references to it.

CREATE TABLE new_tiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('link', 'module')),
  icon TEXT NOT NULL,
  url TEXT,
  module_id TEXT UNIQUE,
  scope TEXT NOT NULL CHECK (scope IN ('shared', 'personal')),
  owner_id INTEGER REFERENCES users (id),
  platforms TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK (
    (kind = 'link' AND url IS NOT NULL AND module_id IS NULL AND owner_id IS NOT NULL)
    OR (kind = 'module' AND module_id IS NOT NULL AND url IS NULL)
  ),
  CHECK (scope = 'shared' OR owner_id IS NOT NULL)
);

INSERT INTO new_tiles (id, kind, icon, url, module_id, scope, owner_id, platforms, created_at, updated_at)
SELECT id, kind, icon, url, module_id, scope, owner_id, platforms, created_at, updated_at
FROM tiles;

-- Keeps the ids of deleted tiles from being given out again.
DELETE FROM sqlite_sequence WHERE name = 'new_tiles';
INSERT INTO sqlite_sequence (name, seq) SELECT 'new_tiles', seq FROM sqlite_sequence WHERE name = 'tiles';

CREATE TABLE new_tile_texts (
  tile_id INTEGER NOT NULL REFERENCES new_tiles (id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  PRIMARY KEY (tile_id, language)
);

INSERT INTO new_tile_texts SELECT tile_id, language, title, description FROM tile_texts;

CREATE TABLE new_pins (
  user_id INTEGER NOT NULL REFERENCES users (id),
  tile_id INTEGER NOT NULL REFERENCES new_tiles (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, tile_id)
);

INSERT INTO new_pins SELECT user_id, tile_id, created_at FROM pins;

DROP TABLE pins;
DROP TABLE tile_texts;
DROP TABLE tiles;

ALTER TABLE new_tiles RENAME TO tiles;
ALTER TABLE new_tile_texts RENAME TO tile_texts;
ALTER TABLE new_pins RENAME TO pins;

CREATE INDEX tiles_owner_id ON tiles (owner_id);
CREATE INDEX pins_tile_id ON pins (tile_id);
