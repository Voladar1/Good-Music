const { users, tracks, likedTracks, recentTracks } = require("../data/seedData");
const { getPostgresPool } = require("../db/postgresClient");
const { InMemoryUserRepository } = require("./inMemoryUserRepository");
const { InMemoryTrackRepository } = require("./inMemoryTrackRepository");
const { PostgresUserRepository } = require("./postgresUserRepository");
const { PostgresTrackRepository } = require("./postgresTrackRepository");

function createRepositories() {
  const usePostgres = process.env.USE_POSTGRES === "true";

  if (!usePostgres) {
    return {
      userRepository: new InMemoryUserRepository(users),
      trackRepository: new InMemoryTrackRepository(tracks, likedTracks, recentTracks),
      mode: "in-memory"
    };
  }

  const pool = getPostgresPool();

  return {
    userRepository: new PostgresUserRepository(pool),
    trackRepository: new PostgresTrackRepository(pool),
    mode: "postgres"
  };
}

module.exports = {
  createRepositories
};