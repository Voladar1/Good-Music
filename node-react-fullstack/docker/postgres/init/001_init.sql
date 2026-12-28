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
VALUES ('demo@goodmusic.local', '$2b$12$CqGQUGPueA54Dq4km5j28OxMi4K/8AesJ1GVudHBbagOIB.BEy2Ma', 'demo', 1)
ON CONFLICT (username) DO UPDATE
SET
	email = EXCLUDED.email,
	password_hash = EXCLUDED.password_hash,
	role = EXCLUDED.role;

INSERT INTO users (email, password_hash, username, role)
VALUES ('admin@goodmusic.local', '$2b$12$AxAULJhOcrmu6y8srDgOPOfj3Oc8YiCtg790D4HaUBWssWVrOL5PW', 'admin', 0)
ON CONFLICT (username) DO UPDATE
SET
	email = EXCLUDED.email,
	password_hash = EXCLUDED.password_hash,
	role = EXCLUDED.role;

UPDATE users SET role = 1 WHERE username = 'demo';
UPDATE users SET role = 0 WHERE username = 'admin';


INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'All Star',
	1,
	'Smash Mouth',
	NULL,
	'Astro Lounge',
	201,
	'/app/storage/music/All Star - Smash Mouth.mp3',
	'/app/storage/music/smash-mouth-all-star.jpeg'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'All Star' AND artist_id = 1
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'Faded',
	2,
	'Alan Walker',
	NULL,
	'Different World',
	212,
	'/app/storage/music/Faded - Alan Walker.mp3',
	'/app/storage/music/alan-walker-faded.jpeg'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'Faded' AND artist_id = 2
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'GigaChad Theme (Phonk House Version)',
	3,
	'g3ox_em',
	NULL,
	'Single',
	183,
	'/app/storage/music/GigaChad Theme (Phonk House Version) - g3ox_em.mp3',
	'/app/storage/music/g3ox-em-gigachad-theme-phonk-house-version.jpeg'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'GigaChad Theme (Phonk House Version)' AND artist_id = 3
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'Sweden',
	4,
	'C418',
	NULL,
	'Minecraft - Volume Alpha',
	215,
	'/app/storage/music/Sweden - C418.mp3',
	'/app/storage/music/c418-sweden.jpeg'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'Sweden' AND artist_id = 4
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'Midnight Echo',
	5,
	'Neon Pulse',
	NULL,
	'Night Pulse',
	222,
	'/app/storage/music/midnight-echo.mp3',
	'/app/storage/music/midnight-echo.jpg'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'Midnight Echo' AND artist_id = 5
);

INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
SELECT
	'Nastelbom Royalty Free',
	6,
	'Nastelbom',
	NULL,
	'Royalty Free',
	154,
	'/app/storage/music/nastelbom-royalty-free.mp3',
	'/app/storage/music/nastelbom-royalty-free.png'
WHERE NOT EXISTS (
	SELECT 1
	FROM tracks
	WHERE title = 'Nastelbom Royalty Free' AND artist_id = 6
);

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Midnight Echo' AND t.artist_id = 5
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Sweden' AND t.artist_id = 4
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Faded' AND t.artist_id = 2
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_liked_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'All Star' AND t.artist_id = 1
WHERE u.username = 'admin'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'All Star' AND t.artist_id = 1
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Sweden' AND t.artist_id = 4
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'Midnight Echo' AND t.artist_id = 5
WHERE u.username = 'demo'
ON CONFLICT DO NOTHING;

INSERT INTO user_recent_tracks (user_id, track_id)
SELECT u.id, t.id
FROM users u
JOIN tracks t ON t.title = 'GigaChad Theme (Phonk House Version)' AND t.artist_id = 3
WHERE u.username = 'admin'
ON CONFLICT DO NOTHING;
