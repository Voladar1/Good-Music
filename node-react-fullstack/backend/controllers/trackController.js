const fs = require("fs");
const path = require("path");
const { createHttpError } = require("../errors/httpError");

function getRequiredTrackContext(req) {
  if (!req.services || !req.services.trackService) {
    throw createHttpError(500, "Track service is not available.");
  }

  if (!req.services.logger) {
    throw createHttpError(500, "Request logger is not available.");
  }

  return {
    trackService: req.services.trackService,
    logger: req.services.logger
  };
}

function ensureAuthUser(req) {
  if (!req.authUser || !req.authUser.sub) {
    throw createHttpError(401, "Unauthorized request.");
  }

  return req.authUser;
}

function parseBearerToken(req) {
  const authHeader = req.header("authorization");

  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  return token || null;
}

function resolveTrackFilePath(trackFileUrl) {
  const configuredStoragePath = process.env.MUSIC_STORAGE_PATH
    ? path.resolve(process.env.MUSIC_STORAGE_PATH)
    : path.resolve(__dirname, "..", "..", "music-data");

  if (typeof trackFileUrl !== "string") {
    return null;
  }

  const rawPath = trackFileUrl.trim();

  if (!rawPath) {
    return null;
  }

  if (path.isAbsolute(rawPath) && fs.existsSync(rawPath)) {
    return rawPath;
  }

  const normalizedPath = rawPath.replace(/\\/g, "/");
  const fileName = path.basename(normalizedPath);

  if (!fileName) {
    return null;
  }

  const mappedPath = path.join(configuredStoragePath, fileName);

  if (fs.existsSync(mappedPath)) {
    return mappedPath;
  }

  return path.isAbsolute(rawPath) ? rawPath : mappedPath;
}

function createFileUrlFromUploadedFile(file) {
  if (!file || !file.filename) {
    return null;
  }

  return `/app/storage/music/${file.filename}`;
}

function getFileMimeType(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".mp3") {
    return "audio/mpeg";
  }

  if (extension === ".wav") {
    return "audio/wav";
  }

  if (extension === ".ogg") {
    return "audio/ogg";
  }

  if (extension === ".m4a") {
    return "audio/mp4";
  }

  if (extension === ".png") {
    return "image/png";
  }

  if (extension === ".jpg" || extension === ".jpeg") {
    return "image/jpeg";
  }

  if (extension === ".webp") {
    return "image/webp";
  }

  if (extension === ".gif") {
    return "image/gif";
  }

  return "application/octet-stream";
}

function parseRangeHeader(rangeHeader, totalSize) {
  if (typeof rangeHeader !== "string") {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());

  if (!match) {
    return { valid: false };
  }

  const startValue = match[1];
  const endValue = match[2];
  const start = startValue ? Number(startValue) : 0;
  const end = endValue ? Number(endValue) : Math.min(start + 1024 * 1024 - 1, totalSize - 1);

  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= totalSize) {
    return { valid: false };
  }

  return { valid: true, start, end: Math.min(end, totalSize - 1) };
}

function mapTrack(track) {
  return {
    id: track.id,
    title: track.title,
    artistId: track.artistId,
    artistName: track.artistName,
    albumId: track.albumId,
    albumName: track.albumName,
    duration: track.duration,
    fileUrl: track.fileUrl,
    coverUrl: track.coverUrl,
    isLiked: track.isLiked,
    isRecent: track.isRecent,
    createdAt: track.createdAt
  };
}

async function list(req, res) {
  const authUser = ensureAuthUser(req);
  const { trackService, logger } = getRequiredTrackContext(req);
  const tracks = await trackService.getAllForUser(authUser.sub);

  logger.info({ userId: authUser.sub, count: tracks.length }, "Tracks requested successfully");

  return res.json({
    ok: true,
    tracks: tracks.map(mapTrack)
  });
}

async function create(req, res) {
  try {
    const { trackService, logger } = getRequiredTrackContext(req);
    const body = req.body || {};
    const files = req.files || {};
    const audioFile = Array.isArray(files.audioFile) ? files.audioFile[0] : null;
    const coverImage = Array.isArray(files.coverImage) ? files.coverImage[0] : null;
    const resolvedFileUrl = createFileUrlFromUploadedFile(audioFile) || body.fileUrl;
    const resolvedCoverUrl = createFileUrlFromUploadedFile(coverImage) || body.coverUrl;

    const createdTrack = await trackService.createTrack({
      title: body.title,
      artistName: body.artistName,
      albumName: body.albumName,
      duration: body.duration,
      fileUrl: resolvedFileUrl,
      coverUrl: resolvedCoverUrl
    });

    logger.info({ userId: req.authUser && req.authUser.sub, trackId: createdTrack.id }, "Track created successfully");

    return res.status(201).json({
      ok: true,
      track: mapTrack(createdTrack)
    });
  } catch (error) {
    const files = req.files || {};
    const uploadedFiles = [];

    if (Array.isArray(files.audioFile)) {
      uploadedFiles.push(...files.audioFile);
    }

    if (Array.isArray(files.coverImage)) {
      uploadedFiles.push(...files.coverImage);
    }

    for (const uploadedFile of uploadedFiles) {
      if (uploadedFile && uploadedFile.path && fs.existsSync(uploadedFile.path)) {
        try {
          fs.unlinkSync(uploadedFile.path);
        } catch {
          // Ignore cleanup errors; original create failure will be returned.
        }
      }
    }

    if (!error.statusCode && !error.status) {
      error.statusCode = 400;
    }

    throw error;
  }
}

async function removeMany(req, res) {
  const { trackService, logger } = getRequiredTrackContext(req);
  const { trackIds } = req.body || {};

  try {
    const deletedCount = await trackService.deleteTracks(trackIds);

    logger.info({ userId: req.authUser && req.authUser.sub, deletedCount }, "Tracks deleted successfully");

    return res.json({
      ok: true,
      deletedCount
    });
  } catch (error) {
    if (!error.statusCode && !error.status) {
      error.statusCode = 400;
    }

    throw error;
  }
}

async function setLiked(req, res) {
  const authUser = ensureAuthUser(req);
  const { trackService, logger } = getRequiredTrackContext(req);
  const trackId = req.params.trackId;
  const { liked } = req.body || {};

  try {
    const isLiked = await trackService.setTrackLikedForUser(authUser.sub, trackId, liked);

    logger.info(
      { userId: authUser.sub, trackId: Number(trackId), liked: isLiked },
      "Track liked state updated successfully"
    );

    return res.json({
      ok: true,
      trackId: Number(trackId),
      liked: isLiked
    });
  } catch (error) {
    if (!error.statusCode && !error.status) {
      error.statusCode = 400;
    }

    throw error;
  }
}

async function setRecent(req, res) {
  const authUser = ensureAuthUser(req);
  const { trackService, logger } = getRequiredTrackContext(req);
  const trackId = req.params.trackId;

  try {
    await trackService.touchRecentForUser(authUser.sub, trackId);

    logger.info(
      { userId: authUser.sub, trackId: Number(trackId) },
      "Track recent state updated successfully"
    );

    return res.json({
      ok: true,
      trackId: Number(trackId)
    });
  } catch (error) {
    if (!error.statusCode && !error.status) {
      error.statusCode = 400;
    }

    throw error;
  }
}

async function stream(req, res) {
  const streamToken = parseBearerToken(req) || (req.query && req.query.accessToken ? String(req.query.accessToken) : null);

  if (!req.services || !req.services.tokenService) {
    throw createHttpError(500, "Track streaming infrastructure is not available.");
  }

  if (!streamToken) {
    throw createHttpError(401, "Authorization token is required.");
  }

  let authUser;

  try {
    authUser = req.services.tokenService.verifyAccessToken(streamToken);
  } catch (tokenError) {
    try {
      const streamGraceSeconds = Number(process.env.STREAM_TOKEN_GRACE_SECONDS || 7200);
      authUser = req.services.tokenService.verifyAccessTokenForStream(streamToken, streamGraceSeconds);
    } catch (graceError) {
      if (req.services && req.services.logger) {
        req.services.logger.warn({ tokenError: graceError.message }, "Audio stream token validation failed");
      }

      throw createHttpError(401, "Token is invalid or expired.");
    }
  }

  const { trackService, logger } = getRequiredTrackContext(req);
  const trackId = req.params.trackId;
  const track = await trackService.getById(trackId);

  if (!track) {
    throw createHttpError(404, "Track not found.");
  }

  const filePath = resolveTrackFilePath(track.fileUrl);

  if (!filePath || !fs.existsSync(filePath)) {
    throw createHttpError(404, "Track file is not available on server.");
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = parseRangeHeader(req.headers.range, fileSize);
  const mimeType = getFileMimeType(filePath);

  if (range && !range.valid) {
    res.setHeader("Content-Range", `bytes */${fileSize}`);
    throw createHttpError(416, "Requested range is not satisfiable.");
  }

  if (range && range.valid) {
    const start = range.start;
    const end = range.end;
    const contentLength = end - start + 1;

    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Length", contentLength);
    res.setHeader("Content-Type", mimeType);

    logger.info({ userId: authUser.sub, trackId: track.id, start, end }, "Streaming audio chunk");

    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.status(200);
  res.setHeader("Content-Length", fileSize);
  res.setHeader("Content-Type", mimeType);
  res.setHeader("Accept-Ranges", "bytes");

  logger.info({ userId: authUser.sub, trackId: track.id }, "Streaming full audio file");

  fs.createReadStream(filePath).pipe(res);
}

async function cover(req, res) {
  const streamToken = parseBearerToken(req) || (req.query && req.query.accessToken ? String(req.query.accessToken) : null);

  if (!req.services || !req.services.tokenService) {
    throw createHttpError(500, "Track cover infrastructure is not available.");
  }

  if (!streamToken) {
    throw createHttpError(401, "Authorization token is required.");
  }

  let authUser;

  try {
    authUser = req.services.tokenService.verifyAccessToken(streamToken);
  } catch (tokenError) {
    try {
      const streamGraceSeconds = Number(process.env.STREAM_TOKEN_GRACE_SECONDS || 7200);
      authUser = req.services.tokenService.verifyAccessTokenForStream(streamToken, streamGraceSeconds);
    } catch (graceError) {
      if (req.services && req.services.logger) {
        req.services.logger.warn({ tokenError: graceError.message }, "Track cover token validation failed");
      }

      throw createHttpError(401, "Token is invalid or expired.");
    }
  }

  const { trackService, logger } = getRequiredTrackContext(req);
  const trackId = req.params.trackId;
  const track = await trackService.getById(trackId);

  if (!track || !track.coverUrl) {
    throw createHttpError(404, "Track cover is not available.");
  }

  const coverPath = resolveTrackFilePath(track.coverUrl);

  if (!coverPath || !fs.existsSync(coverPath)) {
    throw createHttpError(404, "Track cover file is not available on server.");
  }

  logger.info({ userId: authUser.sub, trackId: track.id }, "Serving track cover image");

  res.setHeader("Content-Type", getFileMimeType(coverPath));
  return res.sendFile(coverPath);
}

module.exports = {
  list,
  create,
  removeMany,
  setLiked,
  setRecent,
  stream,
  cover
};