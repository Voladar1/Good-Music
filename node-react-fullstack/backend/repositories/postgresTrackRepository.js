const { TrackRepository } = require("./trackRepository");
const { TrackModel } = require("../models/trackModel");

class PostgresTrackRepository extends TrackRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  getRecentTtlMinutes() {
    const rawValue = Number(process.env.RECENT_TRACK_TTL_MINUTES);

    if (!Number.isFinite(rawValue) || rawValue <= 0) {
      return 7 * 24 * 60;
    }

    return Math.floor(rawValue);
  }

  async getById(trackId) {
    const parsedTrackId = Number(trackId);

    if (!Number.isInteger(parsedTrackId) || parsedTrackId <= 0) {
      throw new Error("Valid track id is required.");
    }

    const query = `
      SELECT id, title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url, created_at
      FROM tracks
      WHERE id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [parsedTrackId]);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    return new TrackModel({
      id: row.id,
      title: row.title,
      artistId: row.artist_id,
      artistName: row.artist_name,
      albumId: row.album_id,
      albumName: row.album_name,
      duration: row.duration,
      fileUrl: row.file_url,
      coverUrl: row.cover_url,
      isLiked: false,
      isRecent: false,
      createdAt: row.created_at
    });
  }

  async getAllForUser(userId) {
    const parsedUserId = Number(userId);

    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
      throw new Error("Valid user id is required to fetch tracks.");
    }

    const query = `
      SELECT
        t.id,
        t.title,
        t.artist_id,
        t.artist_name,
        t.album_id,
        t.album_name,
        t.duration,
        t.file_url,
        t.cover_url,
        (ult.user_id IS NOT NULL) AS is_liked,
        (urt.played_at IS NOT NULL AND urt.played_at >= NOW() - ($2 * INTERVAL '1 minute')) AS is_recent,
        t.created_at
      FROM tracks t
      LEFT JOIN user_liked_tracks ult
        ON ult.track_id = t.id
       AND ult.user_id = $1
      LEFT JOIN user_recent_tracks urt
        ON urt.track_id = t.id
       AND urt.user_id = $1
      ORDER BY t.id ASC
    `;

    const result = await this.pool.query(query, [parsedUserId, this.getRecentTtlMinutes()]);

    return result.rows.map(
      (row) =>
        new TrackModel({
          id: row.id,
          title: row.title,
          artistId: row.artist_id,
          artistName: row.artist_name,
          albumId: row.album_id,
          albumName: row.album_name,
          duration: row.duration,
          fileUrl: row.file_url,
          coverUrl: row.cover_url,
          isLiked: row.is_liked,
          isRecent: row.is_recent,
          createdAt: row.created_at
        })
    );
  }

  async create(trackData) {
    const query = `
      INSERT INTO tracks (title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, title, artist_id, artist_name, album_id, album_name, duration, file_url, cover_url, created_at
    `;

    const result = await this.pool.query(query, [
      trackData.title,
      trackData.artistId || null,
      trackData.artistName || null,
      trackData.albumId || null,
      trackData.albumName || null,
      trackData.duration,
      trackData.fileUrl,
      trackData.coverUrl || null
    ]);

    const row = result.rows[0];

    return new TrackModel({
      id: row.id,
      title: row.title,
      artistId: row.artist_id,
      artistName: row.artist_name,
      albumId: row.album_id,
      albumName: row.album_name,
      duration: row.duration,
      fileUrl: row.file_url,
      coverUrl: row.cover_url,
      isLiked: false,
      isRecent: false,
      createdAt: row.created_at
    });
  }

  async deleteManyByIds(trackIds) {
    const parsedIds = trackIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);

    if (parsedIds.length === 0) {
      return 0;
    }

    const result = await this.pool.query("DELETE FROM tracks WHERE id = ANY($1::bigint[])", [parsedIds]);
    return result.rowCount;
  }

  async setLikedForUser(userId, trackId, liked) {
    const parsedUserId = Number(userId);
    const parsedTrackId = Number(trackId);

    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0 || !Number.isInteger(parsedTrackId) || parsedTrackId <= 0) {
      throw new Error("Valid userId and trackId are required.");
    }

    const trackExistsResult = await this.pool.query("SELECT 1 FROM tracks WHERE id = $1", [parsedTrackId]);

    if (trackExistsResult.rows.length === 0) {
      throw new Error("Track not found.");
    }

    if (liked) {
      await this.pool.query(
        "INSERT INTO user_liked_tracks (user_id, track_id) VALUES ($1, $2) ON CONFLICT (user_id, track_id) DO NOTHING",
        [parsedUserId, parsedTrackId]
      );

      return true;
    }

    await this.pool.query("DELETE FROM user_liked_tracks WHERE user_id = $1 AND track_id = $2", [parsedUserId, parsedTrackId]);
    return false;
  }

  async touchRecentForUser(userId, trackId) {
    const parsedUserId = Number(userId);
    const parsedTrackId = Number(trackId);

    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0 || !Number.isInteger(parsedTrackId) || parsedTrackId <= 0) {
      throw new Error("Valid userId and trackId are required.");
    }

    const trackExistsResult = await this.pool.query("SELECT 1 FROM tracks WHERE id = $1", [parsedTrackId]);

    if (trackExistsResult.rows.length === 0) {
      throw new Error("Track not found.");
    }

    await this.pool.query(
      "INSERT INTO user_recent_tracks (user_id, track_id, played_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, track_id) DO UPDATE SET played_at = EXCLUDED.played_at",
      [parsedUserId, parsedTrackId]
    );

    return true;
  }
}

module.exports = {
  PostgresTrackRepository
};