CREATE TABLE IF NOT EXISTS roles (
	id INTEGER PRIMARY KEY,
	name VARCHAR(64) NOT NULL UNIQUE
);

INSERT INTO roles (id, name)
VALUES
	(0, 'admin'),
	(1, 'user')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name;

CREATE TABLE IF NOT EXISTS users (
	id BIGSERIAL PRIMARY KEY,
	email VARCHAR(255) NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	username VARCHAR(100) NOT NULL UNIQUE,
	role INTEGER NOT NULL DEFAULT 1,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role INTEGER NOT NULL DEFAULT 1;

ALTER TABLE users DROP CONSTRAINT IF EXISTS fk_users_role;
ALTER TABLE users
	ADD CONSTRAINT fk_users_role
	FOREIGN KEY (role)
	REFERENCES roles(id);

CREATE TABLE IF NOT EXISTS tracks (
	id BIGSERIAL PRIMARY KEY,
	title VARCHAR(255) NOT NULL,
	artist_id BIGINT,
	artist_name VARCHAR(255),
	album_id BIGINT,
	album_name VARCHAR(255),
	duration INTEGER NOT NULL CHECK (duration > 0),
	file_url TEXT NOT NULL,
	cover_url TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE tracks ADD COLUMN IF NOT EXISTS artist_name VARCHAR(255);
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS album_name VARCHAR(255);
ALTER TABLE tracks ALTER COLUMN artist_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tracks_artist_id ON tracks(artist_id);
CREATE INDEX IF NOT EXISTS idx_tracks_album_id ON tracks(album_id);

CREATE TABLE IF NOT EXISTS user_liked_tracks (
	user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	track_id BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	PRIMARY KEY (user_id, track_id)
);

CREATE TABLE IF NOT EXISTS user_recent_tracks (
	user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	track_id BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
	played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	PRIMARY KEY (user_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_user_liked_tracks_track_id ON user_liked_tracks(track_id);
CREATE INDEX IF NOT EXISTS idx_user_recent_tracks_track_id ON user_recent_tracks(track_id);

INSERT INTO users (email, password_hash, username, role)
VALUES
	('demo@goodmusic.local', 'demo123', 'demo', 1),
  ('admin@goodmusic.local', 'admin123', 'admin', 0)
ON CONFLICT DO NOTHING;

UPDATE users SET role = 1 WHERE username = 'demo';
UPDATE users SET role = 0 WHERE username = 'admin';


INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'Midnight Dreams',
  1,
	'Neon Pulse',
  1,
	'Night Pulse',
	222,
  '/app/storage/music/midnight-dreams.mp3',
	'https://cdn.goodmusic.local/covers/midnight-dreams.jpg'
WHERE NOT EXISTS (
  SELECT 1
  FROM tracks
	WHERE title = 'Midnight Dreams' AND artist_id = 1
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
  'Electric Soul',
  2,
  'Cyber Wave',
  NULL,
	'Electric Soul',
  258,
  '/app/storage/music/electric-soul.mp3',
	NULL
WHERE NOT EXISTS (
  SELECT 1
  FROM tracks
  WHERE title = 'Electric Soul' AND artist_id = 2
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
  'Purple Horizon',
  3,
  'Synth Masters',
  NULL,
	'Purple Horizon',
  236,
  '/app/storage/music/purple-horizon.mp3',
	NULL
WHERE NOT EXISTS (
  SELECT 1
  FROM tracks
  WHERE title = 'Purple Horizon' AND artist_id = 3
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
  'Cosmic Journey',
  4,
  'Star Echo',
  NULL,
	'Cosmic Journey',
  312,
  '/app/storage/music/cosmic-journey.mp3',
	NULL
WHERE NOT EXISTS (
  SELECT 1
  FROM tracks
  WHERE title = 'Cosmic Journey' AND artist_id = 4
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
  'Aurora Night',
  5,
  'Dreamline',
  NULL,
	'Aurora Night',
  243,
  '/app/storage/music/aurora-night.mp3',
	NULL
WHERE NOT EXISTS (
  SELECT 1
  FROM tracks
  WHERE title = 'Aurora Night' AND artist_id = 5
);

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Midnight Dreams' AND t.artist_id = 1
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Purple Horizon' AND t.artist_id = 3
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Aurora Night' AND t.artist_id = 5
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Electric Soul' AND t.artist_id = 2
WHERE u.username = 'admin'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Midnight Dreams' AND t.artist_id = 1
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Electric Soul' AND t.artist_id = 2
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Aurora Night' AND t.artist_id = 5
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Cosmic Journey' AND t.artist_id = 4
WHERE u.username = 'admin'
ON CONFLICT DO NOTHING;
