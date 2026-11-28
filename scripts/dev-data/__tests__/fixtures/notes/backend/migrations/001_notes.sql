CREATE TABLE notes_lists (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL
);

CREATE TABLE notes_items (
  id INTEGER PRIMARY KEY,
  list_id INTEGER NOT NULL REFERENCES notes_lists (id),
  text TEXT NOT NULL
);
