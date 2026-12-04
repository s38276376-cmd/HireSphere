const fs = require('fs');
const path = require('path');

/**
 * Storage configuration abstraction.
 * Defaults to local disk storage under BACKEND/uploads, while keeping
 * cloud/object storage (e.g. AWS S3) cleanly pluggable via STORAGE_PROVIDER.
 */
const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

const ensureUploadDirs = () => {
  ['resumes', 'logos', 'avatars'].forEach((folder) => {
    const dirPath = path.join(UPLOAD_ROOT, folder);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
};

const getStorageProvider = () => {
  return process.env.STORAGE_PROVIDER || 'local';
};

const getPublicFileUrl = (folder, fileName) => {
  if (!fileName) return '';
  if (getStorageProvider() === 's3' && process.env.AWS_BUCKET_NAME) {
    return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${folder}/${fileName}`;
  }
  return `/uploads/${folder}/${fileName}`;
};

const deleteStoredFile = async (folder, fileName) => {
  if (!fileName || getStorageProvider() !== 'local') return;
  const fullPath = path.join(UPLOAD_ROOT, folder, path.basename(fileName));
  if (fs.existsSync(fullPath)) {
    await fs.promises.unlink(fullPath);
  }
};

module.exports = {
  UPLOAD_ROOT,
  ensureUploadDirs,
  getStorageProvider,
  getPublicFileUrl,
  deleteStoredFile,
};
