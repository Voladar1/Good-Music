class TrackModel {
  constructor({ id, title, artistId, albumId, duration, fileUrl, coverUrl, createdAt }) {
    this.id = id;
    this.title = title;
    this.artistId = artistId;
    this.albumId = albumId;
    this.duration = duration;
    this.fileUrl = fileUrl;
    this.coverUrl = coverUrl;
    this.createdAt = createdAt;
  }
}

module.exports = {
  TrackModel
};