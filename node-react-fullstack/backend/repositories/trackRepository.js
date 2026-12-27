class TrackRepository {
  async getAllForUser(userId) {
    throw new Error("Not implemented: getAllForUser(userId)");
  }

  async create(trackData) {
    throw new Error("Not implemented: create(trackData)");
  }

  async deleteManyByIds(trackIds) {
    throw new Error("Not implemented: deleteManyByIds(trackIds)");
  }

  async setLikedForUser(userId, trackId, liked) {
    throw new Error("Not implemented: setLikedForUser(userId, trackId, liked)");
  }
}

module.exports = {
  TrackRepository
};