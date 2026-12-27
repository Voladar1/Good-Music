class TrackService {
  constructor(trackRepository) {
    this.trackRepository = trackRepository;
  }

  async getAllForUser(userId) {
    return this.trackRepository.getAllForUser(userId);
  }

  async createTrack({ title, artistName, albumName, duration, fileUrl }) {
    const normalizedTitle = typeof title === "string" ? title.trim() : "";
    const normalizedArtistName = typeof artistName === "string" ? artistName.trim() : "";
    const normalizedAlbumName = typeof albumName === "string" ? albumName.trim() : "";
    const parsedDuration = Number(duration);
    const normalizedFileUrl = typeof fileUrl === "string" ? fileUrl.trim() : "";

    if (!normalizedTitle || !normalizedArtistName || !Number.isInteger(parsedDuration) || parsedDuration <= 0) {
      throw new Error("Valid title, artistName and positive integer duration are required.");
    }

    if (!normalizedFileUrl) {
      throw new Error("fileUrl is required.");
    }

    return this.trackRepository.create({
      title: normalizedTitle,
      artistId: null,
      artistName: normalizedArtistName,
      albumId: null,
      albumName: normalizedAlbumName || null,
      duration: parsedDuration,
      fileUrl: normalizedFileUrl,
      coverUrl: null
    });
  }

  async deleteTracks(trackIds) {
    if (!Array.isArray(trackIds)) {
      throw new Error("trackIds must be an array.");
    }

    return this.trackRepository.deleteManyByIds(trackIds);
  }

  async setTrackLikedForUser(userId, trackId, liked) {
    const parsedUserId = Number(userId);
    const parsedTrackId = Number(trackId);

    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
      throw new Error("Valid user id is required.");
    }

    if (!Number.isInteger(parsedTrackId) || parsedTrackId <= 0) {
      throw new Error("Valid track id is required.");
    }

    if (typeof liked !== "boolean") {
      throw new Error("liked flag must be boolean.");
    }

    return this.trackRepository.setLikedForUser(parsedUserId, parsedTrackId, liked);
  }
}

module.exports = {
  TrackService
};