const { TrackRepository } = require("./trackRepository");
const { TrackModel } = require("../models/trackModel");

class PostgresTrackRepository extends TrackRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  async getAll() {
    const query = `
      SELECT id, title, artist_id, album_id, duration, file_url, cover_url, created_at
      FROM tracks
      ORDER BY id ASC
    `;

    const result = await this.pool.query(query);

    return result.rows.map(
      (row) =>
        new TrackModel({
          id: row.id,
          title: row.title,
          artistId: row.artist_id,
          albumId: row.album_id,
          duration: row.duration,
          fileUrl: row.file_url,
          coverUrl: row.cover_url,
          createdAt: row.created_at
        })
    );
  }
}

module.exports = {
  PostgresTrackRepository
};