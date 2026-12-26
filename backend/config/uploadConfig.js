const path = require('path');

/**
 * Resolves the single consistent upload directory for Multer storage and Express static serving.
 * Set UPLOAD_DIR in production (e.g. a Render Persistent Disk mount path) so uploads survive redeploys.
 */
function getUploadDir(env = process.env) {
  const raw = env.UPLOAD_DIR;
  if (raw && typeof raw === 'string' && raw.trim().length > 0) {
    return path.resolve(raw.trim());
  }
  return path.resolve(__dirname, '../../uploads');
}

module.exports = { getUploadDir };
