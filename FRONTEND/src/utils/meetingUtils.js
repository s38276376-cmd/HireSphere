const MEET_CODE_PATH_REGEX = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/i;

export const isOnlineInterview = (iv) =>
  iv?.interviewType === 'Video' || iv?.interviewType === 'Technical Panel';

export const isValidGoogleMeetUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'meet.google.com') return false;
    const pathLower = parsed.pathname.toLowerCase();
    if (
      pathLower.includes('_meet') ||
      pathLower.includes('whoops') ||
      pathLower.includes('demo') ||
      pathLower.includes('placeholder')
    ) {
      return false;
    }
    return MEET_CODE_PATH_REGEX.test(parsed.pathname);
  } catch {
    return false;
  }
};

export const getMeetingJoinState = (iv) => {
  if (!iv) {
    return {
      isOnline: false,
      canJoin: false,
      validUrl: '',
      badgeStatus: 'Pending Connection',
      statusText: 'Interview details unavailable.',
    };
  }

  if (iv.status === 'Cancelled') {
    return {
      isOnline: isOnlineInterview(iv),
      canJoin: false,
      validUrl: '',
      badgeStatus: 'Cancelled',
      statusText: 'Interview cancelled.',
    };
  }

  const online = isOnlineInterview(iv);
  if (!online) {
    return {
      isOnline: false,
      canJoin: false,
      validUrl: '',
      badgeStatus: iv.interviewType,
      statusText: '',
    };
  }

  const valid = isValidGoogleMeetUrl(iv.meetingLink);
  if (valid) {
    return {
      isOnline: true,
      canJoin: true,
      validUrl: iv.meetingLink.trim(),
      badgeStatus: 'Meet Link Ready',
      statusText: '',
    };
  }

  if (iv.meetingStatus === 'Conference Pending') {
    return {
      isOnline: true,
      canJoin: false,
      validUrl: '',
      badgeStatus: 'Conference Pending',
      statusText: 'Google Meet conference generation is still pending.',
    };
  }

  if (iv.meetingStatus === 'Invalid Link') {
    return {
      isOnline: true,
      canJoin: false,
      validUrl: '',
      badgeStatus: 'Invalid Link',
      statusText: 'Saved meeting URL was invalid. Regenerate a verified Google Meet conference.',
    };
  }

  return {
    isOnline: true,
    canJoin: false,
    validUrl: '',
    badgeStatus: 'Pending Connection',
    statusText: 'Verified Google Meet link has not been generated yet.',
  };
};
