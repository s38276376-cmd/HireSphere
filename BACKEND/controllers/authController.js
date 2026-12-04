const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { getPublicFileUrl, deleteStoredFile } = require('../config/storage');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const {
  isValidFullName,
  isValidPhone,
  isStrongPassword,
  PASSWORD_POLICY_MESSAGE,
} = require('../utils/validators');
const { doesEmailMatchCompany } = require('../utils/companyDomain');
const {
  handleAccountDeactivationSideEffects,
  handleAccountReactivationSideEffects,
} = require('../services/accountLifecycleService');

const ALLOWED_COMPANY_SIZES = new Set([
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '500-1000',
  '501-1000',
  '1000+',
]);

const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

exports.register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role = 'candidate',
    phone = '',
    companyName = '',
    companySize = '51-200',
    companyLocation = '',
    companyIndustry = '',
    companyWebsite = '',
    companyDescription = '',
  } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }

  if (!isValidFullName(name)) {
    throw new ApiError(
      400,
      'Full name must contain letters and punctuation only (numbers are not allowed)'
    );
  }

  if (!isValidPhone(phone)) {
    throw new ApiError(
      400,
      'Phone must be a valid 10-digit number or a +-prefixed 11 to 13 digit number'
    );
  }

  if (!isStrongPassword(password)) {
    throw new ApiError(400, PASSWORD_POLICY_MESSAGE);
  }

  const allowedSignupRoles = ['candidate', 'recruiter'];
  const assignedRole = allowedSignupRoles.includes(role) ? role : 'candidate';
  const normalizedEmail = email.toLowerCase().trim();

  if (assignedRole === 'recruiter') {
    if (!String(companyName).trim() || !String(companyLocation).trim()) {
      throw new ApiError(400, 'Company name and company location are required for recruiters');
    }
    const domainCheck = doesEmailMatchCompany(normalizedEmail, companyName);
    if (!domainCheck.valid) {
      throw new ApiError(400, domainCheck.reason);
    }
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: assignedRole,
    phone: String(phone).trim(),
  });

  let company = null;
  let candidateProfile = null;

  if (assignedRole === 'candidate') {
    candidateProfile = await CandidateProfile.create({
      userId: user._id,
      phone: String(phone).trim(),
    });
  } else if (assignedRole === 'recruiter') {
    const cleanSize = ALLOWED_COMPANY_SIZES.has(companySize) ? companySize : '51-200';
    company = await Company.create({
      name: String(companyName).trim(),
      size: cleanSize,
      location: String(companyLocation).trim(),
      industry: String(companyIndustry || '').trim() || 'Technology',
      website: String(companyWebsite || '').trim(),
      description:
        String(companyDescription || '').trim() ||
        `${String(companyName).trim()} employer workspace on HireSphere.`,
      recruiterId: user._id,
      verificationStatus: 'pending',
      isCuratedProfile: false,
      isDemoRecord: false,
    });

    const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title: 'New Company Verification',
          message: `${company.name} registered and awaits admin verification.`,
          type: 'company',
          link: '/admin/companies',
          metadata: { companyId: company._id },
        })
      )
    );
  }

  await logActivity({
    userId: user._id,
    userRole: assignedRole,
    action: 'USER_REGISTERED',
    description: `${user.name} registered as ${assignedRole}${company ? ` (${company.name})` : ''}`,
    entityType: 'User',
    entityId: user._id,
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: {
      token,
      user,
      company,
      candidateProfile,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.status === 'deactivated') {
    throw new ApiError(
      403,
      'Your account is deactivated. Click below to reactivate it and continue.',
      null,
      'ACCOUNT_DEACTIVATED'
    );
  }

  if (user.status !== 'active') {
    throw new ApiError(403, `Your account is ${user.status}. Please contact the administrator.`);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);

  let company = null;
  let candidateProfile = null;
  if (user.role === 'recruiter') {
    company = await Company.findOne({ recruiterId: user._id });
  } else if (user.role === 'candidate') {
    candidateProfile = await CandidateProfile.findOne({ userId: user._id });
  }

  res.json({
    success: true,
    message: 'Logged in successfully',
    data: {
      token,
      user,
      company,
      candidateProfile,
    },
  });
});

exports.reactivateAccount = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required to reactivate your account');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account is suspended. Please contact the administrator.');
  }

  user.status = 'active';
  user.lastLoginAt = new Date();
  await user.save();

  await handleAccountReactivationSideEffects(user);

  await logActivity({
    userId: user._id,
    userRole: user.role,
    action: 'ACCOUNT_REACTIVATED',
    description: `${user.email} reactivated their account`,
    entityType: 'User',
    entityId: user._id,
  });

  const token = signToken(user);

  let company = null;
  let candidateProfile = null;
  if (user.role === 'recruiter') {
    company = await Company.findOne({ recruiterId: user._id });
  } else if (user.role === 'candidate') {
    candidateProfile = await CandidateProfile.findOne({ userId: user._id });
  }

  res.json({
    success: true,
    message: 'Account reactivated successfully',
    data: {
      token,
      user,
      company,
      candidateProfile,
    },
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  let company = null;
  let candidateProfile = null;

  if (req.user.role === 'recruiter') {
    company = await Company.findOne({ recruiterId: req.user._id });
  } else if (req.user.role === 'candidate') {
    candidateProfile = await CandidateProfile.findOne({ userId: req.user._id });
  }

  res.json({
    success: true,
    data: {
      user: req.user,
      company,
      candidateProfile,
    },
  });
});

exports.updateAccount = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) {
    if (!isValidFullName(name)) {
      throw new ApiError(
        400,
        'Full name must contain letters and punctuation only (numbers are not allowed)'
      );
    }
    user.name = name.trim();
  }
  if (phone !== undefined) {
    if (!isValidPhone(phone)) {
      throw new ApiError(
        400,
        'Phone must be a valid 10-digit number or a +-prefixed 11 to 13 digit number'
      );
    }
    user.phone = String(phone).trim();
  }

  if (req.file) {
    if (user.avatar) {
      await deleteStoredFile('avatars', user.avatar);
    }
    user.avatar = getPublicFileUrl('avatars', req.file.filename);
  }

  await user.save();

  res.json({
    success: true,
    message: 'Account details updated',
    data: { user },
  });
});

exports.deactivateAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (user.role === 'admin') {
    throw new ApiError(403, 'Administrator accounts cannot be deactivated');
  }

  user.status = 'deactivated';
  await user.save();

  await handleAccountDeactivationSideEffects(user);

  await logActivity({
    userId: user._id,
    userRole: user.role,
    action: 'ACCOUNT_DEACTIVATED',
    description: `${user.email} deactivated their account`,
    entityType: 'User',
    entityId: user._id,
  });

  res.json({
    success: true,
    message: 'Your account has been deactivated',
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Please provide your email address');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    throw new ApiError(404, 'No account found with this email address.');
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const ttlMinutes = Number(process.env.RESET_TOKEN_EXPIRES_MINUTES || 30);

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + ttlMinutes * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientBase}/reset-password/${rawToken}`;

  res.json({
    success: true,
    message: 'Password reset token generated. Redirecting to password reset...',
    resetToken: rawToken,
    resetUrl,
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const token = req.params.token || req.body.token;
  const { password } = req.body;

  if (!token || !password) {
    throw new ApiError(400, 'Reset token and new password are required');
  }

  if (!isStrongPassword(password)) {
    throw new ApiError(400, PASSWORD_POLICY_MESSAGE);
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired');
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});
