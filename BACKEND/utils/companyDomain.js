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
  return {
    rawTokens,
    coreTokens: coreTokens.length > 0 ? coreTokens : rawTokens,
  };
};

const getExpectedDomainHint = (companyName = '') => {
  const { rawTokens, coreTokens } = tokenizeCompanyName(companyName);
  if (coreTokens.length === 0) {
    return 'Use your corporate email domain matching your company name (e.g. name@yourcompany.com)';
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
  return `Work email domain should match ${String(companyName).trim()} (e.g. ${suggestions.join(' or ')})`;
};

const extractEmailDomainLabels = (email = '') => {
  const domain = String(email).toLowerCase().trim().split('@')[1] || '';
  if (!domain) return { domain: '', labels: [] };
  const parts = domain.split('.').filter(Boolean);
  // Remove trailing TLD segments (e.g. .com, .co.in)
  const stripped = [...parts];
  if (stripped.length > 1) stripped.pop();
  if (stripped.length > 1 && MULTI_TLDS.has(stripped[stripped.length - 1])) {
    stripped.pop();
  }
  return {
    domain,
    labels: stripped.length > 0 ? stripped : parts,
  };
};

const doesEmailMatchCompany = (email = '', companyName = '') => {
  const { domain, labels } = extractEmailDomainLabels(email);
  if (!domain || labels.length === 0) {
    return { valid: false, reason: 'Please provide a valid work email address.' };
  }
  if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      reason: `Personal email domains like @${domain} are not allowed for recruiter signup. ${getExpectedDomainHint(companyName)}`,
    };
  }

  const { rawTokens, coreTokens } = tokenizeCompanyName(companyName);
  if (rawTokens.length === 0) {
    return { valid: false, reason: 'Please enter a valid company name first.' };
  }

  const joinedCore = coreTokens.join('');
  const joinedRaw = rawTokens.join('');
  const rawAcronym = rawTokens.length >= 2 ? rawTokens.map((t) => t[0]).join('') : '';
  const coreAcronym = coreTokens.length >= 2 ? coreTokens.map((t) => t[0]).join('') : '';

  const matched = labels.some((label) => {
    if (label === joinedCore || label === joinedRaw) return true;
    if (rawAcronym.length >= 2 && label === rawAcronym) return true;
    if (coreAcronym.length >= 2 && label === coreAcronym) return true;
    if (joinedCore.length >= 3 && (label.includes(joinedCore) || joinedCore.includes(label) && label.length >= 3)) {
      return true;
    }
    return coreTokens.some(
      (token) => token.length >= 3 && (label === token || label.startsWith(token) || label.includes(token))
    );
  });

  if (!matched) {
    return {
      valid: false,
      reason: `Work email domain "@${domain}" does not match "${companyName.trim()}". ${getExpectedDomainHint(companyName)}`,
    };
  }

  return { valid: true, reason: '' };
};

module.exports = {
  PERSONAL_EMAIL_DOMAINS,
  getExpectedDomainHint,
  doesEmailMatchCompany,
};
