const { serializeException } = require("../logging/logger");

function getRequiredTrackContext(req) {
  if (!req.services || !req.services.trackService) {
    throw new Error("Track service is not available.");
  }

  if (!req.services.logger) {
    throw new Error("Request logger is not available.");
  }

  return {
    trackService: req.services.trackService,
    logger: req.services.logger
  };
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
  try {
    if (!req.authUser || !req.authUser.sub) {
      return res.status(401).json({
        ok: false,
        message: "Unauthorized request."
      });
    }

    const { trackService, logger } = getRequiredTrackContext(req);
    const tracks = await trackService.getAllForUser(req.authUser.sub);

    logger.info({ userId: req.authUser.sub, count: tracks.length }, "Tracks requested successfully");

    return res.json({
      ok: true,
      tracks: tracks.map(mapTrack)
    });
  } catch (error) {
    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in tracks flow");
    }

    return res.status(500).json({
      ok: false,
      message: `Tracks flow failed: ${error.message}`
    });
  }
}

async function create(req, res) {
  try {
    const { trackService, logger } = getRequiredTrackContext(req);
    const { title, artistName, albumName, duration, fileUrl } = req.body || {};
    const createdTrack = await trackService.createTrack({ title, artistName, albumName, duration, fileUrl });

    logger.info({ userId: req.authUser && req.authUser.sub, trackId: createdTrack.id }, "Track created successfully");

    return res.status(201).json({
      ok: true,
      track: mapTrack(createdTrack)
    });
  } catch (error) {
    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in track create flow");
    }

    return res.status(400).json({
      ok: false,
      message: `Track create failed: ${error.message}`
    });
  }
}

async function removeMany(req, res) {
  try {
    const { trackService, logger } = getRequiredTrackContext(req);
    const { trackIds } = req.body || {};
    const deletedCount = await trackService.deleteTracks(trackIds);

    logger.info({ userId: req.authUser && req.authUser.sub, deletedCount }, "Tracks deleted successfully");

    return res.json({
      ok: true,
      deletedCount
    });
  } catch (error) {
    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in track delete flow");
    }

    return res.status(400).json({
      ok: false,
      message: `Track delete failed: ${error.message}`
    });
  }
}

async function setLiked(req, res) {
  try {
    if (!req.authUser || !req.authUser.sub) {
      return res.status(401).json({
        ok: false,
        message: "Unauthorized request."
      });
    }

    const { trackService, logger } = getRequiredTrackContext(req);
    const trackId = req.params.trackId;
    const { liked } = req.body || {};
    const isLiked = await trackService.setTrackLikedForUser(req.authUser.sub, trackId, liked);

    logger.info(
      { userId: req.authUser.sub, trackId: Number(trackId), liked: isLiked },
      "Track liked state updated successfully"
    );

    return res.json({
      ok: true,
      trackId: Number(trackId),
      liked: isLiked
    });
  } catch (error) {
    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in track like flow");
    }

    return res.status(400).json({
      ok: false,
      message: `Track like update failed: ${error.message}`
    });
  }
}

module.exports = {
  list,
  create,
  removeMany,
  setLiked
};