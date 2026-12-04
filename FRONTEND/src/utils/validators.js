export const MAX_RESUME_SIZE_BYTES = 2 * 1024 * 1024;

export const validateFullName = (value = '') => {
  const trimmed = String(value).trim();
  if (!trimmed || trimmed.length < 2) {
    return 'Full name must be at least 2 characters.';
  }
  if (/\d/.test(trimmed) || !/^[A-Za-z][A-Za-z\s.'-]*$/.test(trimmed)) {
    return 'Full name must contain letters and punctuation only (no numbers).';
  }
  return '';
};

export const validatePhone = (value = '') => {
  const normalized = String(value).replace(/[\s()-]/g, '').trim();
  if (!normalized) return '';
  if (/^\d{10}$/.test(normalized) || /^\+\d{11,13}$/.test(normalized)) {
    return '';
  }
  return 'Phone must be a 10-digit number or a +-prefixed 11 to 13 digit number.';
};

export const validateStrongPassword = (value = '') => {
  const str = String(value);
  if (
    str.length < 8 ||
    !/[A-Z]/.test(str) ||
    !/[a-z]/.test(str) ||
    !/\d/.test(str) ||
    !/[^A-Za-z0-9]/.test(str)
  ) {
    return 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.';
  }
  return '';
};

export const validatePdfFile = (file) => {
  if (!file) return 'Please select a PDF file.';
  const isPdfExt = file.name?.toLowerCase().endsWith('.pdf');
  const isPdfMime = !file.type || file.type === 'application/pdf';
  if (!isPdfExt || !isPdfMime) {
    return 'Only .pdf files (application/pdf) are allowed.';
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return 'PDF file exceeds the maximum allowed size of 2 MB.';
  }
  return '';
};

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'protonmail.com',
  'proton.me',
  'aol.com',
  'mail.com',
  'yandex.com',
  'rediffmail.com',
  'zoho.com',
  'gmx.com',
]);

const STRIP_SUFFIXES = new Set([
  'private',
  'pvt',
  'ltd',
  'limited',
  'inc',
  'incorporated',
  'llc',
  'llp',
  'corp',
  'corporation',
  'co',
  'company',
  'technologies',
  'technology',
  'tech',
  'solutions',
  'solution',
  'services',
  'service',
  'systems',
  'system',
  'software',
  'labs',
  'lab',
  'india',
  'global',
  'international',
  'group',
  'digital',
  'platforms',
  'platform',
  'enterprises',
  'enterprise',
  'consultancy',
  'consulting',
  'networks',
  'network',
  'ventures',
]);

const MULTI_TLDS = new Set(['co', 'com', 'org', 'net', 'ac', 'edu', 'gov', 'in', 'io', 'ai', 'dev', 'app', 'tech']);

const tokenizeCompanyName = (companyName = '') => {
  const rawTokens = String(companyName)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const coreTokens = rawTokens.filter((t) => !STRIP_SUFFIXES.has(t));
  return { rawTokens, coreTokens: coreTokens.length > 0 ? coreTokens : rawTokens };
};

export const getExpectedDomainHint = (companyName = '') => {
  const { rawTokens, coreTokens } = tokenizeCompanyName(companyName);
  if (coreTokens.length === 0) {
    return 'Enter your company name to see the expected corporate email domain.';
  }
  const joinedCore = coreTokens.join('');
  const primary = coreTokens[0];
  const acronym = rawTokens.length >= 2 ? rawTokens.map((t) => t[0]).join('') : '';
  const suggestions = [`@${joinedCore}.com`];
  if (primary !== joinedCore && primary.length >= 3) {
    suggestions.push(`@${primary}.in`);
  }
  if (acronym.length >= 2 && acronym !== joinedCore) {
    suggestions.push(`@${acronym}.com`);
  }
  return `Expected work email matching company: ${suggestions.join(' or ')}`;
};

export const validateRecruiterWorkEmail = (email = '', companyName = '') => {
  const trimmedEmail = String(email).toLowerCase().trim();
  if (!trimmedEmail || !trimmedEmail.includes('@')) return '';
  const domain = trimmedEmail.split('@')[1] || '';
  if (!domain) return '';

  if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
    return `Personal domain "@${domain}" is not allowed. ${getExpectedDomainHint(companyName)}`;
  }
  if (!companyName || !companyName.trim()) return '';

  const parts = domain.split('.').filter(Boolean);
  const stripped = [...parts];
  if (stripped.length > 1) stripped.pop();
  if (stripped.length > 1 && MULTI_TLDS.has(stripped[stripped.length - 1])) {
    stripped.pop();
  }
  const labels = stripped.length > 0 ? stripped : parts;

  const { rawTokens, coreTokens } = tokenizeCompanyName(companyName);
  const joinedCore = coreTokens.join('');
  const joinedRaw = rawTokens.join('');
  const rawAcronym = rawTokens.length >= 2 ? rawTokens.map((t) => t[0]).join('') : '';
  const coreAcronym = coreTokens.length >= 2 ? coreTokens.map((t) => t[0]).join('') : '';

  const matched = labels.some((label) => {
    if (label === joinedCore || label === joinedRaw) return true;
    if (rawAcronym.length >= 2 && label === rawAcronym) return true;
    if (coreAcronym.length >= 2 && label === coreAcronym) return true;
    if (joinedCore.length >= 3 && (label.includes(joinedCore) || (joinedCore.includes(label) && label.length >= 3))) {
      return true;
    }
    return coreTokens.some(
      (token) => token.length >= 3 && (label === token || label.startsWith(token) || label.includes(token))
    );
  });

  if (!matched) {
    return `Email domain "@${domain}" does not match "${companyName.trim()}". ${getExpectedDomainHint(companyName)}`;
  }
  return '';
};
