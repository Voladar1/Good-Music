const users = [
  {
    id: 1,
    email: "demo@goodmusic.local",
    passwordHash: "demo123",
    username: "demo",
    createdAt: new Date("2026-01-01T10:00:00.000Z")
  },
  {
    id: 2,
    email: "admin@goodmusic.local",
    passwordHash: "admin123",
    username: "admin",
    createdAt: new Date("2026-01-02T10:00:00.000Z")
  }
];

const tracks = [
  {
    id: 1,
    title: "Midnight Echo",
    artistId: 1,
    albumId: 1,
    duration: 216,
    fileUrl: "https://cdn.goodmusic.local/tracks/midnight-echo.mp3",
    coverUrl: "https://cdn.goodmusic.local/covers/midnight-echo.jpg",
    createdAt: new Date("2026-01-03T10:00:00.000Z")
  },
  {
    id: 2,
    title: "Neon Skies",
    artistId: 2,
    albumId: null,
    duration: 194,
    fileUrl: "https://cdn.goodmusic.local/tracks/neon-skies.mp3",
    coverUrl: null,
    createdAt: new Date("2026-01-04T10:00:00.000Z")
  }
];

module.exports = {
  users,
  tracks
};