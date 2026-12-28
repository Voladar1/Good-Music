const users = [
  {
    id: 1,
    email: "demo@goodmusic.local",
    passwordHash: "$2b$12$CqGQUGPueA54Dq4km5j28OxMi4K/8AesJ1GVudHBbagOIB.BEy2Ma",
    username: "demo",
    role: 1,
    createdAt: new Date("2026-01-01T10:00:00.000Z")
  },
  {
    id: 2,
    email: "admin@goodmusic.local",
    passwordHash: "$2b$12$AxAULJhOcrmu6y8srDgOPOfj3Oc8YiCtg790D4HaUBWssWVrOL5PW",
    username: "admin",
    role: 0,
    createdAt: new Date("2026-01-02T10:00:00.000Z")
  }
];

const tracks = [
  {
    id: 1,
    title: "Midnight Dreams",
    artistId: 1,
    artistName: "Neon Pulse",
    albumId: 1,
    albumName: "Night Pulse",
    duration: 222,
    fileUrl: "/app/storage/music/midnight-dreams.mp3",
    coverUrl: "https://cdn.goodmusic.local/covers/midnight-dreams.jpg",
    createdAt: new Date("2026-01-03T10:00:00.000Z")
  },
  {
    id: 2,
    title: "Electric Soul",
    artistId: 2,
    artistName: "Cyber Wave",
    albumId: null,
    albumName: "Electric Soul",
    duration: 258,
    fileUrl: "/app/storage/music/electric-soul.mp3",
    coverUrl: null,
    createdAt: new Date("2026-01-04T10:00:00.000Z")
  },
  {
    id: 3,
    title: "Purple Horizon",
    artistId: 3,
    artistName: "Synth Masters",
    albumId: null,
    albumName: "Purple Horizon",
    duration: 236,
    fileUrl: "/app/storage/music/purple-horizon.mp3",
    coverUrl: null,
    createdAt: new Date("2026-01-05T10:00:00.000Z")
  },
  {
    id: 4,
    title: "Cosmic Journey",
    artistId: 4,
    artistName: "Star Echo",
    albumId: null,
    albumName: "Cosmic Journey",
    duration: 312,
    fileUrl: "/app/storage/music/cosmic-journey.mp3",
    coverUrl: null,
    createdAt: new Date("2026-01-06T10:00:00.000Z")
  },
  {
    id: 5,
    title: "Aurora Night",
    artistId: 5,
    artistName: "Dreamline",
    albumId: null,
    albumName: "Aurora Night",
    duration: 243,
    fileUrl: "/app/storage/music/aurora-night.mp3",
    coverUrl: null,
    createdAt: new Date("2026-01-07T10:00:00.000Z")
  }
];

const likedTracks = [
  { userId: 1, trackId: 1 },
  { userId: 1, trackId: 3 },
  { userId: 1, trackId: 5 },
  { userId: 2, trackId: 2 }
];

const now = Date.now();
const minutesAgo = (value) => new Date(now - value * 60 * 1000);

const recentTracks = [
  { userId: 1, trackId: 1, playedAt: minutesAgo(5) },
  { userId: 1, trackId: 2, playedAt: minutesAgo(20) },
  { userId: 1, trackId: 5, playedAt: minutesAgo(45) },
  { userId: 2, trackId: 4, playedAt: minutesAgo(10) }
];

module.exports = {
  users,
  tracks,
  likedTracks,
  recentTracks
};