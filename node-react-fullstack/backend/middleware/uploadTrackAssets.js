const fs = require("fs");
const path = require("path");
const multer = require("multer");

function resolveStoragePath() {
  return process.env.MUSIC_STORAGE_PATH
    ? path.resolve(process.env.MUSIC_STORAGE_PATH)
    : path.resolve(__dirname, "..", "..", "music-data");
}

const storage = multer.diskStorage({
  destination(req, file, callback) {
    const storagePath = resolveStoragePath();
    fs.mkdirSync(storagePath, { recursive: true });
    callback(null, storagePath);
  },
  filename(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase();
    const safeExtension = extension || ".bin";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    callback(null, `${uniqueSuffix}${safeExtension}`);
  }
});

function fileFilter(req, file, callback) {
  if (file.fieldname === "audioFile") {
    if (!file.mimetype || !file.mimetype.toLowerCase().startsWith("audio/")) {
      callback(new Error("audioFile must be an audio file."));
      return;
    }

    callback(null, true);
    return;
  }

  if (file.fieldname === "coverImage") {
    if (!file.mimetype || !file.mimetype.toLowerCase().startsWith("image/")) {
      callback(new Error("coverImage must be an image file."));
      return;
    }

    callback(null, true);
    return;
  }

  callback(new Error("Unsupported upload field."));
}

const uploadTrackAssets = multer({
  storage,
  fileFilter,
  limits: {
    files: 2,
    fileSize: 50 * 1024 * 1024
  }
}).fields([
  { name: "audioFile", maxCount: 1 },
  { name: "coverImage", maxCount: 1 }
]);

module.exports = {
  uploadTrackAssets
};