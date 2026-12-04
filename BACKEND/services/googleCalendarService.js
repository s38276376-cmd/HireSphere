const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const GoogleOAuthToken = require('../models/GoogleOAuthToken');
const { ApiError } = require('../middleware/errorMiddleware');

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
const GOOGLE_USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v2/userinfo';
const GOOGLE_CALENDAR_EVENTS_ENDPOINT =
  'https://www.googleapis.com/calendar/v3/calendars/primary/events';

const REQUIRED_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.email',
];

const CALENDAR_SCOPE_OPTIONS = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar',
];

const MEET_CODE_PATTERN = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/i;

const isValidGoogleMeetUrl = (rawUrl) => {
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
    return MEET_CODE_PATTERN.test(parsed.pathname);
  } catch {
    return false;
  }
};

const hasCalendarScope = (scopeStr = '') => {
  const granted = String(scopeStr || '')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return CALENDAR_SCOPE_OPTIONS.some((reqScope) => granted.includes(reqScope));
};

const getJwtSecret = () => process.env.JWT_SECRET || 'hiresphere-oauth-state-fallback';

const getGoogleOAuthConfig = () => {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const port = process.env.PORT || 5000;
  const redirectUri = (
    process.env.GOOGLE_REDIRECT_URI || `http://localhost:${port}/api/calendar/google/callback`
  ).trim();

  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
  };
};

const ensureConfigured = () => {
  const cfg = getGoogleOAuthConfig();
  if (!cfg.configured) {
    throw new ApiError(
      503,
      'Google Calendar OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.'
    );
  }
  return cfg;
};

const sanitizeReturnPath = (rawPath = '') => {
  const str = String(rawPath || '').trim();
  if (!str.startsWith('/') || str.startsWith('//')) {
    return '/recruiter/interviews';
  }
  return str;
};

const signOAuthState = ({ userId, returnTo }) =>
  jwt.sign(
    {
      userId: String(userId),
      returnTo: sanitizeReturnPath(returnTo),
      purpose: 'google_calendar_oauth',
    },
    getJwtSecret(),
    { expiresIn: '15m' }
  );

const verifyOAuthState = (stateToken) => {
  if (!stateToken) {
    throw new ApiError(400, 'Missing OAuth state token');
  }
  try {
    const decoded = jwt.verify(stateToken, getJwtSecret());
    if (decoded.purpose !== 'google_calendar_oauth' || !decoded.userId) {
      throw new ApiError(400, 'Invalid OAuth state token');
    }
    return {
      userId: decoded.userId,
      returnTo: sanitizeReturnPath(decoded.returnTo),
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'Invalid or expired OAuth state parameter. Please try connecting again.');
  }
};

const buildAuthorizationUrl = ({ userId, returnTo }) => {
  const cfg = ensureConfigured();
  const state = signOAuthState({ userId, returnTo });
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: REQUIRED_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });

  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
};

const fetchGoogleProfileEmail = async (accessToken) => {
  try {
    const res = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return '';
    const data = await res.json();
    return data.email || '';
  } catch {
    return '';
  }
};

const exchangeCodeForTokens = async ({ code, userId }) => {
  if (!code) {
    throw new ApiError(400, 'Missing Google authorization code');
  }
  const cfg = ensureConfigured();

  const body = new URLSearchParams({
    code,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new ApiError(
      400,
      tokenData.error_description || tokenData.error || 'Failed to exchange Google OAuth code for tokens'
    );
  }

  const existing = await GoogleOAuthToken.findOne({ userId }).select('+encryptedRefreshToken');
  const googleEmail = await fetchGoogleProfileEmail(tokenData.access_token);
  const grantedScope = tokenData.scope || '';
  const calendarGranted = hasCalendarScope(grantedScope);
  const expiresInSec = Number(tokenData.expires_in) || 3500;
  const expiresAt = new Date(Date.now() + expiresInSec * 1000);

  const encryptedAccessToken = GoogleOAuthToken.encryptToken(tokenData.access_token);
  const encryptedRefreshToken = tokenData.refresh_token
    ? GoogleOAuthToken.encryptToken(tokenData.refresh_token)
    : existing?.encryptedRefreshToken || '';

  const record = await GoogleOAuthToken.findOneAndUpdate(
    { userId },
    {
      userId,
      googleEmail: googleEmail || existing?.googleEmail || '',
      encryptedAccessToken,
      encryptedRefreshToken,
      tokenType: tokenData.token_type || 'Bearer',
      scope: grantedScope,
      expiresAt,
      status: calendarGranted ? 'connected' : 'missing_scope',
      lastRefreshedAt: new Date(),
      lastError: calendarGranted
        ? ''
        : 'Google Calendar event creation permission was not granted during sign-in.',
    },
    { upsert: true, new: true }
  );

  if (!calendarGranted) {
    throw new ApiError(
      403,
      'Google Calendar event permission was not granted. Please reconnect and allow access to view and edit your calendar events.'
    );
  }

  return {
    connected: true,
    status: record.status,
    googleEmail: record.googleEmail,
    expiresAt: record.expiresAt,
  };
};

const refreshUserAccessToken = async (tokenDoc) => {
  const cfg = ensureConfigured();
  const refreshToken = GoogleOAuthToken.decryptToken(tokenDoc.encryptedRefreshToken);

  if (!refreshToken) {
    tokenDoc.status = 'revoked';
    tokenDoc.lastError = 'No refresh token available. Please reconnect Google Calendar.';
    await tokenDoc.save();
    throw new ApiError(
      401,
      'Google Calendar authorization expired. Please reconnect your Google account.'
    );
  }

  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const refreshRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await refreshRes.json().catch(() => ({}));
  if (!refreshRes.ok || !data.access_token) {
    tokenDoc.status = 'revoked';
    tokenDoc.lastError = data.error_description || data.error || 'Refresh token revoked';
    await tokenDoc.save();
    throw new ApiError(
      401,
      'Google Calendar session expired or was revoked. Please reconnect your Google account.'
    );
  }

  const expiresInSec = Number(data.expires_in) || 3500;
  tokenDoc.encryptedAccessToken = GoogleOAuthToken.encryptToken(data.access_token);
  if (data.refresh_token) {
    tokenDoc.encryptedRefreshToken = GoogleOAuthToken.encryptToken(data.refresh_token);
  }
  tokenDoc.expiresAt = new Date(Date.now() + expiresInSec * 1000);
  tokenDoc.status = 'connected';
  tokenDoc.lastRefreshedAt = new Date();
  tokenDoc.lastError = '';
  await tokenDoc.save();

  return data.access_token;
};

const getValidAccessTokenForUser = async (userId) => {
  ensureConfigured();
  const tokenDoc = await GoogleOAuthToken.findOne({ userId }).select(
    '+encryptedAccessToken +encryptedRefreshToken'
  );

  if (!tokenDoc) {
    throw new ApiError(
      400,
      'Connect your Google Calendar account before scheduling a Google Meet interview.'
    );
  }

  if (tokenDoc.status === 'missing_scope' || !hasCalendarScope(tokenDoc.scope)) {
    throw new ApiError(
      403,
      'Your Google connection does not include Google Calendar event permissions. Please reconnect Google Calendar and approve Calendar access.'
    );
  }

  if (tokenDoc.status === 'revoked') {
    throw new ApiError(
      401,
      'Your Google Calendar authorization was revoked or expired. Please reconnect your Google account.'
    );
  }

  const expiresSoon =
    !tokenDoc.expiresAt || new Date(tokenDoc.expiresAt).getTime() <= Date.now() + 60 * 1000;

  if (!expiresSoon) {
    const plain = GoogleOAuthToken.decryptToken(tokenDoc.encryptedAccessToken);
    if (plain) {
      return { accessToken: plain, tokenDoc };
    }
  }

  const refreshed = await refreshUserAccessToken(tokenDoc);
  return { accessToken: refreshed, tokenDoc };
};

const getConnectionStatus = async (userId) => {
  const cfg = getGoogleOAuthConfig();
  const tokenDoc = await GoogleOAuthToken.findOne({ userId }).lean();

  if (!tokenDoc) {
    return {
      configured: cfg.configured,
      connected: false,
      status: 'disconnected',
      googleEmail: '',
      expiresAt: null,
      lastError: '',
      redirectUri: cfg.redirectUri,
    };
  }

  const missingScope =
    tokenDoc.status === 'missing_scope' || !hasCalendarScope(tokenDoc.scope);

  return {
    configured: cfg.configured,
    connected: tokenDoc.status === 'connected' && !missingScope,
    status: missingScope ? 'missing_scope' : tokenDoc.status,
    googleEmail: tokenDoc.googleEmail || '',
    expiresAt: tokenDoc.expiresAt || null,
    lastError: missingScope
      ? 'Google Calendar permission missing. Reconnect and grant calendar access.'
      : tokenDoc.lastError || '',
    redirectUri: cfg.redirectUri,
  };
};

const disconnectGoogleAccount = async (userId) => {
  const tokenDoc = await GoogleOAuthToken.findOne({ userId }).select(
    '+encryptedAccessToken +encryptedRefreshToken'
  );
  if (!tokenDoc) {
    return { disconnected: true };
  }

  const tokenToRevoke =
    GoogleOAuthToken.decryptToken(tokenDoc.encryptedRefreshToken) ||
    GoogleOAuthToken.decryptToken(tokenDoc.encryptedAccessToken);

  if (tokenToRevoke) {
    try {
      await fetch(`${GOOGLE_REVOKE_ENDPOINT}?token=${encodeURIComponent(tokenToRevoke)}`, {
        method: 'POST',
      });
    } catch {
      // Best-effort remote revoke; local credentials still removed
    }
  }

  await GoogleOAuthToken.deleteOne({ userId });
  return { disconnected: true };
};

const buildIsoStartEnd = ({ date, time, durationMinutes = 45 }) => {
  const dateObj = new Date(date);
  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  const [hoursStr = '10', minsStr = '00'] = String(time || '10:00').trim().split(':');
  const hh = String(Math.min(23, Math.max(0, Number(hoursStr) || 0))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(minsStr) || 0))).padStart(2, '0');

  const timeZone = process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata';
  const startDate = new Date(`${year}-${month}-${day}T${hh}:${mm}:00+05:30`);
  const durationMs = Math.max(15, Number(durationMinutes) || 45) * 60 * 1000;
  const endDate = new Date(startDate.getTime() + durationMs);

  return {
    startDateTime: startDate.toISOString(),
    endDateTime: endDate.toISOString(),
    timeZone,
  };
};

const extractMeetUri = (eventPayload = {}) => {
  const entryPoints = eventPayload.conferenceData?.entryPoints || [];
  const videoEntry = entryPoints.find(
    (ep) => ep.entryPointType === 'video' && isValidGoogleMeetUrl(ep.uri)
  );
  if (videoEntry?.uri) return videoEntry.uri.trim();

  if (isValidGoogleMeetUrl(eventPayload.hangoutLink)) {
    return eventPayload.hangoutLink.trim();
  }
  return '';
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const pollConferenceEventUntilReady = async ({
  eventId,
  accessToken,
  tokenDoc,
  initialEvent = null,
}) => {
  let latestEvent = initialEvent;
  const delays = [400, 700, 1000, 1500, 2000];

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const validUri = extractMeetUri(latestEvent);
    const reqStatus = latestEvent?.conferenceData?.createRequest?.status?.statusCode;

    if (validUri && (!reqStatus || reqStatus === 'success')) {
      return { event: latestEvent, meetingLink: validUri };
    }

    if (reqStatus === 'failure') {
      throw new ApiError(
        502,
        'Google Calendar reported failure creating the Google Meet conference.'
      );
    }

    if (attempt === delays.length) break;
    await sleep(delays[attempt]);

    let getRes = await fetch(
      `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(eventId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (getRes.status === 401) {
      accessToken = await refreshUserAccessToken(tokenDoc);
      getRes = await fetch(
        `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(eventId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
    }

    if (getRes.ok) {
      latestEvent = await getRes.json().catch(() => latestEvent);
    }
  }

  throw new ApiError(
    504,
    'Google Meet conference creation is still pending or did not return a valid video URL. Please try again.'
  );
};

const createGoogleMeetInterviewEvent = async ({
  userId,
  summary,
  description = '',
  date,
  time,
  durationMinutes = 45,
  attendeeEmails = [],
  requestId = `hiresphere-${crypto.randomUUID()}`,
}) => {
  let { accessToken, tokenDoc } = await getValidAccessTokenForUser(userId);
  const { startDateTime, endDateTime, timeZone } = buildIsoStartEnd({
    date,
    time,
    durationMinutes,
  });

  const payload = {
    summary,
    description,
    start: { dateTime: startDateTime, timeZone },
    end: { dateTime: endDateTime, timeZone },
    attendees: [...new Set(attendeeEmails.filter(Boolean))].map((email) => ({ email })),
    conferenceData: {
      createRequest: {
        requestId,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
  };

  const url = `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}?conferenceDataVersion=1&sendUpdates=all`;
  let res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    accessToken = await refreshUserAccessToken(tokenDoc);
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      const reason = data.error?.message || 'Calendar access unauthorized';
      tokenDoc.status = res.status === 403 ? 'missing_scope' : 'revoked';
      tokenDoc.lastError = reason;
      await tokenDoc.save();
      throw new ApiError(
        401,
        'Google Calendar permission failed or was revoked. Please reconnect Google Calendar and approve Calendar access.'
      );
    }
    throw new ApiError(
      502,
      data.error?.message || 'Google Calendar failed to create the Google Meet event'
    );
  }

  if (!data.id) {
    throw new ApiError(502, 'Google Calendar did not return a created event ID.');
  }

  try {
    const { event: resolvedEvent, meetingLink } = await pollConferenceEventUntilReady({
      eventId: data.id,
      accessToken,
      tokenDoc,
      initialEvent: data,
    });

    return {
      googleEventId: resolvedEvent.id || data.id,
      conferenceRequestId: requestId,
      meetingLink,
      calendarEventUrl: resolvedEvent.htmlLink || data.htmlLink || '',
    };
  } catch (err) {
    // Clean up un-conferenced event on Google Calendar so orphan duplicates are not left behind
    try {
      await fetch(
        `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(data.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
    } catch {
      // Ignore cleanup failures
    }
    throw err;
  }
};

const attachMeetToExistingEventOrCreate = async ({
  userId,
  existingGoogleEventId = '',
  summary,
  description = '',
  date,
  time,
  durationMinutes = 45,
  attendeeEmails = [],
}) => {
  if (!existingGoogleEventId) {
    return createGoogleMeetInterviewEvent({
      userId,
      summary,
      description,
      date,
      time,
      durationMinutes,
      attendeeEmails,
    });
  }

  let { accessToken, tokenDoc } = await getValidAccessTokenForUser(userId);
  const eventUrl = `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(
    existingGoogleEventId
  )}`;

  let getRes = await fetch(eventUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (getRes.status === 401) {
    accessToken = await refreshUserAccessToken(tokenDoc);
    getRes = await fetch(eventUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  if (getRes.status === 404 || getRes.status === 410) {
    // Previously deleted remotely from Google Calendar: create one fresh event
    return createGoogleMeetInterviewEvent({
      userId,
      summary,
      description,
      date,
      time,
      durationMinutes,
      attendeeEmails,
    });
  }

  if (!getRes.ok) {
    const errData = await getRes.json().catch(() => ({}));
    throw new ApiError(
      502,
      errData.error?.message || 'Unable to inspect existing Google Calendar event.'
    );
  }

  const existingEvent = await getRes.json().catch(() => ({}));
  const existingValidLink = extractMeetUri(existingEvent);
  if (existingValidLink) {
    return {
      googleEventId: existingEvent.id || existingGoogleEventId,
      conferenceRequestId: existingEvent.conferenceData?.createRequest?.requestId || '',
      meetingLink: existingValidLink,
      calendarEventUrl: existingEvent.htmlLink || '',
    };
  }

  // Attach conferenceData to the EXISTING event (no duplicate event created)
  const requestId = `hiresphere-${crypto.randomUUID()}`;
  const { startDateTime, endDateTime, timeZone } = buildIsoStartEnd({
    date,
    time,
    durationMinutes,
  });

  const patchUrl = `${eventUrl}?conferenceDataVersion=1&sendUpdates=all`;
  const patchRes = await fetch(patchUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary,
      description,
      start: { dateTime: startDateTime, timeZone },
      end: { dateTime: endDateTime, timeZone },
      attendees: [...new Set(attendeeEmails.filter(Boolean))].map((email) => ({ email })),
      conferenceData: {
        createRequest: {
          requestId,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
    }),
  });

  const patchedData = await patchRes.json().catch(() => ({}));
  if (!patchRes.ok) {
    throw new ApiError(
      502,
      patchedData.error?.message || 'Failed to attach Google Meet conference to existing event.'
    );
  }

  const { event: resolvedEvent, meetingLink } = await pollConferenceEventUntilReady({
    eventId: patchedData.id || existingGoogleEventId,
    accessToken,
    tokenDoc,
    initialEvent: patchedData,
  });

  return {
    googleEventId: resolvedEvent.id || existingGoogleEventId,
    conferenceRequestId: requestId,
    meetingLink,
    calendarEventUrl: resolvedEvent.htmlLink || patchedData.htmlLink || '',
  };
};

const updateGoogleMeetInterviewEvent = async ({
  userId,
  googleEventId,
  summary,
  description = '',
  date,
  time,
  durationMinutes = 45,
}) => {
  if (!googleEventId) return null;
  let { accessToken, tokenDoc } = await getValidAccessTokenForUser(userId);
  const { startDateTime, endDateTime, timeZone } = buildIsoStartEnd({
    date,
    time,
    durationMinutes,
  });

  const url = `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(
    googleEventId
  )}?conferenceDataVersion=1&sendUpdates=all`;

  let res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary,
      description,
      start: { dateTime: startDateTime, timeZone },
      end: { dateTime: endDateTime, timeZone },
    }),
  });

  if (res.status === 401) {
    accessToken = await refreshUserAccessToken(tokenDoc);
    res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary,
        description,
        start: { dateTime: startDateTime, timeZone },
        end: { dateTime: endDateTime, timeZone },
      }),
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      502,
      data.error?.message || 'Failed to update the Google Calendar interview event'
    );
  }

  return {
    googleEventId: data.id || googleEventId,
    meetingLink: extractMeetUri(data),
    calendarEventUrl: data.htmlLink || '',
  };
};

const cancelGoogleMeetInterviewEvent = async ({ userId, googleEventId }) => {
  if (!googleEventId) return;
  try {
    const { accessToken } = await getValidAccessTokenForUser(userId);
    await fetch(
      `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(googleEventId)}?sendUpdates=all`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
  } catch {
    // Allow internal interview cancellation even if the calendar event was deleted or revoked remotely
  }
};

module.exports = {
  REQUIRED_SCOPES,
  isValidGoogleMeetUrl,
  hasCalendarScope,
  getGoogleOAuthConfig,
  signOAuthState,
  verifyOAuthState,
  buildAuthorizationUrl,
  exchangeCodeForTokens,
  getConnectionStatus,
  disconnectGoogleAccount,
  getValidAccessTokenForUser,
  createGoogleMeetInterviewEvent,
  attachMeetToExistingEventOrCreate,
  updateGoogleMeetInterviewEvent,
  cancelGoogleMeetInterviewEvent,
};
