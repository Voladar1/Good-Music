class TrackRepository {
  async getById(trackId) {
    throw new Error("Not implemented: getById(trackId)");
  }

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

  async touchRecentForUser(userId, trackId) {
    throw new Error("Not implemented: touchRecentForUser(userId, trackId)");
  }
}

module.exports = {
  TrackRepository
};