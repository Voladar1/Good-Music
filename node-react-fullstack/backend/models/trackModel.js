class TrackModel {
  constructor({ id, title, artistId, artistName, albumId, albumName, duration, fileUrl, coverUrl, isLiked, isRecent, createdAt }) {
    this.id = id;
    this.title = title;
    this.artistId = artistId;
    this.artistName = artistName || null;
    this.albumId = albumId;
    this.albumName = albumName || null;
    this.duration = duration;
    this.fileUrl = fileUrl;
    this.coverUrl = coverUrl;
    this.isLiked = Boolean(isLiked);
    this.isRecent = Boolean(isRecent);
    this.createdAt = createdAt;
  }
}

module.exports = {
  TrackModel
};