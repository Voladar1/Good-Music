const { TrackRepository } = require("./trackRepository");
const { TrackModel } = require("../models/trackModel");

class InMemoryTrackRepository extends TrackRepository {
  constructor(seedTracks, likedTracks, recentTracks) {
    super();
    this.tracks = seedTracks.map((track) => new TrackModel(track));
    this.likedUsersByTrack = this.createUserLookupByTrack(likedTracks);
    this.recentPlayedAtByUserTrack = this.createRecentLookup(recentTracks);
  }

  createUserLookupByTrack(relations) {
    const lookup = new Map();

    for (const relation of relations) {
      const trackId = Number(relation.trackId);
      const userId = Number(relation.userId);

      if (!lookup.has(trackId)) {
        lookup.set(trackId, new Set());
      }

      lookup.get(trackId).add(userId);
    }

    return lookup;
  }

  hasUserRelation(lookup, trackId, userId) {
    const userIds = lookup.get(Number(trackId));
    return Boolean(userIds && userIds.has(Number(userId)));
  }

  createRecentLookup(relations) {
    const lookup = new Map();

    for (const relation of relations) {
      const userId = Number(relation.userId);
      const trackId = Number(relation.trackId);
      const playedAt = relation.playedAt ? new Date(relation.playedAt) : new Date();

      if (!Number.isInteger(userId) || !Number.isInteger(trackId)) {
        continue;
      }

      lookup.set(`${userId}:${trackId}`, playedAt);
    }

    return lookup;
  }

  getRecentTtlMinutes() {
    const rawValue = Number(process.env.RECENT_TRACK_TTL_MINUTES);

    if (!Number.isFinite(rawValue) || rawValue <= 0) {
      return 7 * 24 * 60;
    }

    return Math.floor(rawValue);
  }

  isRecentForUser(userId, trackId) {
    const playedAt = this.recentPlayedAtByUserTrack.get(`${Number(userId)}:${Number(trackId)}`);

    if (!playedAt) {
      return false;
    }

    const ttlMs = this.getRecentTtlMinutes() * 60 * 1000;
    return Date.now() - playedAt.getTime() <= ttlMs;
  }

  async getById(trackId) {
    const parsedTrackId = Number(trackId);
    return this.tracks.find((track) => Number(track.id) === parsedTrackId) || null;
  }

  async getAllForUser(userId) {
    return this.tracks.map(
      (track) =>
        new TrackModel({
          ...track,
          isLiked: this.hasUserRelation(this.likedUsersByTrack, track.id, userId),
          isRecent: this.isRecentForUser(userId, track.id)
        })
    );
  }

  async create(trackData) {
    const nextId = this.tracks.reduce((maxId, track) => Math.max(maxId, Number(track.id) || 0), 0) + 1;

    const createdTrack = new TrackModel({
      id: nextId,
      title: trackData.title,
      artistId: trackData.artistId || null,
      artistName: trackData.artistName || null,
      albumId: trackData.albumId || null,
      albumName: trackData.albumName || null,
      duration: trackData.duration,
      fileUrl: trackData.fileUrl,
      coverUrl: trackData.coverUrl || null,
      isLiked: false,
      isRecent: false,
      createdAt: new Date()
    });

    this.tracks.push(createdTrack);
    return createdTrack;
  }

  async deleteManyByIds(trackIds) {
    const deleteSet = new Set(trackIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0));

    if (deleteSet.size === 0) {
      return 0;
    }

    const originalCount = this.tracks.length;
    this.tracks = this.tracks.filter((track) => !deleteSet.has(Number(track.id)));

    for (const trackId of deleteSet) {
      this.likedUsersByTrack.delete(trackId);
      for (const key of this.recentPlayedAtByUserTrack.keys()) {
        if (key.endsWith(`:${trackId}`)) {
          this.recentPlayedAtByUserTrack.delete(key);
        }
      }
    }

    return originalCount - this.tracks.length;
  }

  async setLikedForUser(userId, trackId, liked) {
    const parsedUserId = Number(userId);
    const parsedTrackId = Number(trackId);
    const trackExists = this.tracks.some((track) => Number(track.id) === parsedTrackId);

    if (!trackExists) {
      throw new Error("Track not found.");
    }

    if (!this.likedUsersByTrack.has(parsedTrackId)) {
      this.likedUsersByTrack.set(parsedTrackId, new Set());
    }

    const likedSet = this.likedUsersByTrack.get(parsedTrackId);

    if (liked) {
      likedSet.add(parsedUserId);
    } else {
      likedSet.delete(parsedUserId);
    }

    return this.hasUserRelation(this.likedUsersByTrack, parsedTrackId, parsedUserId);
  }

  async touchRecentForUser(userId, trackId) {
    const parsedUserId = Number(userId);
    const parsedTrackId = Number(trackId);
    const trackExists = this.tracks.some((track) => Number(track.id) === parsedTrackId);

    if (!trackExists) {
      throw new Error("Track not found.");
    }

    this.recentPlayedAtByUserTrack.set(`${parsedUserId}:${parsedTrackId}`, new Date());
    return true;
  }
}

module.exports = {
  InMemoryTrackRepository
};