-- Onyx Database Schema

-- Table admin users
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Table films
CREATE TABLE IF NOT EXISTS films (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  titre TEXT NOT NULL,
  titre_original TEXT,
  annee INTEGER,
  duree TEXT,
  note REAL DEFAULT 0,
  genres TEXT DEFAULT '[]',
  description TEXT,
  casting TEXT DEFAULT '[]',
  poster TEXT,
  backdrop TEXT,
  banner TEXT,
  tmdb_id INTEGER,
  badge TEXT DEFAULT '',
  featured INTEGER DEFAULT 0,
  byse_embed TEXT,
  byse_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Table torrent jobs (Torbox → Byse pipeline)
CREATE TABLE IF NOT EXISTS torrent_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  torrent_url TEXT NOT NULL,
  torbox_id TEXT,
  torbox_name TEXT,
  status TEXT DEFAULT 'pending',
  byse_url TEXT,
  byse_embed TEXT,
  film_id INTEGER,
  error_msg TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (film_id) REFERENCES films(id)
);

-- Default admin account (change password later)
INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (
  'admin',
  '$2a$10$rBJnPfBKmHqRm4MhXD1DWO3tZGiL1bsXBZ2KT7CnZfKexRZVMjfUu'
);
