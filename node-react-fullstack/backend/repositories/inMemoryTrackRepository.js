const { TrackRepository } = require("./trackRepository");
const { TrackModel } = require("../models/trackModel");

class InMemoryTrackRepository extends TrackRepository {
  constructor(seedTracks) {
    super();
    this.tracks = seedTracks.map((track) => new TrackModel(track));
  }

  async getAll() {
    return [...this.tracks];
  }
}

module.exports = {
  InMemoryTrackRepository
};