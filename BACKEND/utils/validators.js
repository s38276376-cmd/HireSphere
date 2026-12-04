const mongoose = require('mongoose');
const { ApiError } = require('../middleware/errorMiddleware');

const ensureValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
};

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const isValidFullName = (value = '') => {
  const trimmed = String(value).trim();
  if (trimmed.length < 2 || trimmed.length > 80) return false;
  if (/\d/.test(trimmed)) return false;
  return /^[A-Za-z][A-Za-z\s.'-]*$/.test(trimmed);
};

const normalizePhoneDigits = (value = '') => String(value).replace(/[\s()-]/g, '').trim();

const isValidPhone = (value = '') => {
  const normalized = normalizePhoneDigits(value);
  if (!normalized) return true; // optional when empty
  return /^\d{10}$/.test(normalized) || /^\+\d{11,13}$/.test(normalized);
};

const isStrongPassword = (value = '') => {
  const str = String(value);
  return (
    str.length >= 8 &&
    /[A-Z]/.test(str) &&
    /[a-z]/.test(str) &&
    /\d/.test(str) &&
    /[^A-Za-z0-9]/.test(str)
  );
};

const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.';

const formatSalaryRange = (min, max) => {
  const symbol = '₹';
  if (!min && !max) return 'Competitive';
  const formatVal = (val) => {
    if (val >= 100000) {
      const lakhs = (val / 100000).toFixed(val % 100000 === 0 ? 0 : 1);
      return `${symbol}${lakhs}L`;
    }
    if (val >= 1000) {
      return `${symbol}${Math.round(val / 1000)}K`;
    }
    return `${symbol}${val}`;
  };
  if (min && max) return `${formatVal(min)} – ${formatVal(max)}`;
  if (min) return `From ${formatVal(min)}`;
  return `Up to ${formatVal(max)}`;
};

module.exports = {
  ensureValidObjectId,
  parsePagination,
  normalizeStringArray,
  isValidFullName,
  normalizePhoneDigits,
  isValidPhone,
  isStrongPassword,
  PASSWORD_POLICY_MESSAGE,
  formatSalaryRange,
};
