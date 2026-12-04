const multer = require('multer');
const path = require('path');
const { UPLOAD_ROOT, ensureUploadDirs } = require('../config/storage');
const { ApiError } = require('./errorMiddleware');

ensureUploadDirs();

const MAX_RESUME_BYTES = 2 * 1024 * 1024;

const createDiskStorage = (folder, prefix) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, path.join(UPLOAD_ROOT, folder));
    },
    filename: (req, file, cb) => {
      const userPart = req.user ? String(req.user._id) : 'anon';
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = `${prefix}-${userPart}-${Date.now()}${ext}`;
      cb(null, safeName);
    },
  });

const pdfFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    return cb(new ApiError(400, 'Only PDF files (.pdf) are allowed for resumes'));
  }
  return cb(null, true);
};

const imageFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = ['.png', '.jpg', '.jpeg', '.webp'];
  const allowedMime = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedExt.includes(ext) || !allowedMime.includes(file.mimetype)) {
    return cb(new ApiError(400, 'Only PNG, JPG, or WEBP image files are allowed'));
  }
  return cb(null, true);
};

const uploadResume = multer({
  storage: createDiskStorage('resumes', 'resume'),
  limits: { fileSize: MAX_RESUME_BYTES },
  fileFilter: pdfFileFilter,
});

const uploadAvatar = multer({
  storage: createDiskStorage('avatars', 'avatar'),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

const uploadLogo = multer({
  storage: createDiskStorage('logos', 'logo'),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

module.exports = {
  uploadResume,
  uploadAvatar,
  uploadLogo,
};
