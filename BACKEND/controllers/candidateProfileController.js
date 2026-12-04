const path = require('path');
const CandidateProfile = require('../models/CandidateProfile');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const {
  UPLOAD_ROOT,
  getPublicFileUrl,
  getStorageProvider,
  deleteStoredFile,
} = require('../config/storage');
const {
  normalizeStringArray,
  ensureValidObjectId,
  isValidFullName,
  isValidPhone,
} = require('../utils/validators');
const { parseResumeFromFile } = require('../services/resumeParserService');
const { logActivity } = require('../services/activityService');

const getOrCreateProfile = async (userId) => {
  let profile = await CandidateProfile.findOne({ userId });
  if (!profile) {
    profile = await CandidateProfile.create({ userId });
  }
  return profile;
};

exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  await profile.populate('userId', 'name email phone avatar status');

  res.json({
    success: true,
    data: { profile },
  });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const {
    name,
    headline,
    bio,
    phone,
    location,
    totalExperienceYears,
    skills,
    education,
    experience,
    certifications,
    projects,
    achievements,
    profileLinks,
  } = req.body;

  if (name !== undefined) {
    if (!isValidFullName(name)) {
      throw new ApiError(
        400,
        'Full name must contain letters and punctuation only (numbers are not allowed)'
      );
    }
  }
  if (phone !== undefined && !isValidPhone(phone)) {
    throw new ApiError(
      400,
      'Phone must be a valid 10-digit number or a +-prefixed 11 to 13 digit number'
    );
  }

  if (name) {
    await User.findByIdAndUpdate(req.user._id, {
      name: name.trim(),
      ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
    });
  } else if (phone !== undefined) {
    await User.findByIdAndUpdate(req.user._id, { phone: String(phone).trim() });
  }

  if (headline !== undefined) profile.headline = String(headline).trim();
  if (bio !== undefined) profile.bio = String(bio).trim();
  if (phone !== undefined) profile.phone = String(phone).trim();
  if (location !== undefined) profile.location = String(location).trim();
  if (totalExperienceYears !== undefined) {
    profile.totalExperienceYears = Math.max(0, Number(totalExperienceYears) || 0);
  }
  if (skills !== undefined) profile.skills = normalizeStringArray(skills);
  if (Array.isArray(education)) profile.education = education;
  if (Array.isArray(experience)) profile.experience = experience;
  if (Array.isArray(certifications)) profile.certifications = certifications;
  if (Array.isArray(projects)) profile.projects = projects;
  if (Array.isArray(achievements)) profile.achievements = achievements;
  if (profileLinks && typeof profileLinks === 'object') {
    profile.profileLinks = {
      linkedin: profileLinks.linkedin || '',
      github: profileLinks.github || '',
      portfolio: profileLinks.portfolio || '',
    };
  }

  await profile.save();
  await profile.populate('userId', 'name email phone avatar status');

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'PROFILE_UPDATED',
    description: 'Updated candidate profile details',
    entityType: 'CandidateProfile',
    entityId: profile._id,
  });

  res.json({
    success: true,
    message: 'Profile saved successfully',
    data: { profile },
  });
});

exports.uploadProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload');
  }

  const profile = await getOrCreateProfile(req.user._id);
  if (profile.profilePicture) {
    await deleteStoredFile('avatars', profile.profilePicture);
  }

  const imageUrl = getPublicFileUrl('avatars', req.file.filename);
  profile.profilePicture = imageUrl;
  await profile.save();

  await User.findByIdAndUpdate(req.user._id, { avatar: imageUrl });
  await profile.populate('userId', 'name email phone avatar status');

  res.json({
    success: true,
    message: 'Profile picture updated',
    data: { profile, imageUrl },
  });
});

exports.uploadResumeFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a PDF resume file to upload');
  }

  const profile = await getOrCreateProfile(req.user._id);

  if (profile.resume && profile.resume.fileName) {
    await deleteStoredFile('resumes', profile.resume.fileName);
  }

  profile.resume = {
    url: getPublicFileUrl('resumes', req.file.filename),
    originalName: req.file.originalname,
    fileName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    storageProvider: getStorageProvider(),
    uploadedAt: new Date(),
  };

  await profile.save();
  await profile.populate('userId', 'name email phone avatar status');

  let parsedPreview = null;
  try {
    const filePath = path.join(UPLOAD_ROOT, 'resumes', req.file.filename);
    parsedPreview = await parseResumeFromFile(filePath);
  } catch (err) {
    console.error('[Resume Parse Warning]', err.message);
  }

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'RESUME_UPLOADED',
    description: `Uploaded resume ${req.file.originalname}`,
    entityType: 'CandidateProfile',
    entityId: profile._id,
  });

  res.json({
    success: true,
    message: 'Resume uploaded successfully',
    data: {
      profile,
      parsedPreview,
    },
  });
});

exports.parseMyResume = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  let targetPath = '';

  if (req.file) {
    targetPath = req.file.path;
  } else if (profile.resume && profile.resume.fileName) {
    targetPath = path.join(UPLOAD_ROOT, 'resumes', profile.resume.fileName);
  } else {
    throw new ApiError(400, 'Upload a PDF resume first before parsing');
  }

  const extracted = await parseResumeFromFile(targetPath);

  res.json({
    success: true,
    message: 'Resume parsed. Review and confirm fields before saving.',
    data: { extracted },
  });
});

exports.confirmParsedProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const {
    name,
    phone,
    location,
    headline,
    bio,
    totalExperienceYears,
    skills,
    education,
    experience,
    projects,
    certifications,
    achievements,
    profileLinks,
  } = req.body;

  if (name && String(name).trim()) {
    await User.findByIdAndUpdate(req.user._id, {
      name: String(name).trim(),
      ...(phone ? { phone: String(phone).trim() } : {}),
    });
  }

  if (phone !== undefined) profile.phone = String(phone).trim();
  if (location !== undefined) profile.location = String(location).trim();
  if (headline !== undefined) profile.headline = String(headline).trim();
  if (bio !== undefined) profile.bio = String(bio).trim();
  if (totalExperienceYears !== undefined) {
    profile.totalExperienceYears = Math.max(0, Number(totalExperienceYears) || 0);
  }
  if (Array.isArray(skills)) profile.skills = normalizeStringArray(skills);
  if (Array.isArray(education)) profile.education = education;
  if (Array.isArray(experience)) profile.experience = experience;
  if (Array.isArray(projects)) profile.projects = projects;
  if (Array.isArray(certifications)) profile.certifications = certifications;
  if (Array.isArray(achievements)) profile.achievements = achievements;
  if (profileLinks && typeof profileLinks === 'object') {
    profile.profileLinks = {
      linkedin: profileLinks.linkedin || profile.profileLinks?.linkedin || '',
      github: profileLinks.github || profile.profileLinks?.github || '',
      portfolio: profileLinks.portfolio || profile.profileLinks?.portfolio || '',
    };
  }

  await profile.save();
  await profile.populate('userId', 'name email phone avatar status');

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'RESUME_AUTOFILL_CONFIRMED',
    description: 'Confirmed and saved autofilled resume details to profile',
    entityType: 'CandidateProfile',
    entityId: profile._id,
  });

  res.json({
    success: true,
    message: 'Autofilled profile details confirmed and saved',
    data: { profile },
  });
});

exports.getCandidateProfileById = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.userId, 'Candidate ID');
  const profile = await CandidateProfile.findOne({ userId: req.params.userId }).populate(
    'userId',
    'name email phone avatar status createdAt'
  );

  if (!profile) {
    throw new ApiError(404, 'Candidate profile not found');
  }

  res.json({
    success: true,
    data: { profile },
  });
});
