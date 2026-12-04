const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const googleCalendarService = require('../services/googleCalendarService');

const getClientBaseUrl = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

exports.getGoogleStatus = asyncHandler(async (req, res) => {
  const status = await googleCalendarService.getConnectionStatus(req.user._id);
  res.json({
    success: true,
    data: status,
  });
});

exports.getGoogleAuthUrl = asyncHandler(async (req, res) => {
  const authUrl = googleCalendarService.buildAuthorizationUrl({
    userId: req.user._id,
    returnTo: req.query.returnTo || '/recruiter/interviews',
  });

  res.json({
    success: true,
    data: { authUrl },
  });
});

exports.handleGoogleCallback = asyncHandler(async (req, res) => {
  const { code, state, error } = req.query;
  const clientBase = getClientBaseUrl();

  let returnTo = '/recruiter/interviews';
  let userId = null;

  if (state) {
    try {
      const parsed = googleCalendarService.verifyOAuthState(state);
      userId = parsed.userId;
      returnTo = parsed.returnTo;
    } catch (err) {
      return res.redirect(`${clientBase}${returnTo}?google_calendar=state_error`);
    }
  }

  if (error) {
    return res.redirect(
      `${clientBase}${returnTo}?google_calendar=denied&reason=${encodeURIComponent(error)}`
    );
  }

  if (!code || !userId) {
    throw new ApiError(400, 'Invalid Google OAuth callback parameters');
  }

  try {
    await googleCalendarService.exchangeCodeForTokens({ code, userId });
    return res.redirect(`${clientBase}${returnTo}?google_calendar=connected`);
  } catch (err) {
    const codeTag = err.statusCode === 403 ? 'missing_scope' : 'error';
    return res.redirect(
      `${clientBase}${returnTo}?google_calendar=${codeTag}&reason=${encodeURIComponent(err.message)}`
    );
  }
});

exports.disconnectGoogle = asyncHandler(async (req, res) => {
  await googleCalendarService.disconnectGoogleAccount(req.user._id);
  res.json({
    success: true,
    message: 'Google Calendar account disconnected',
  });
});
