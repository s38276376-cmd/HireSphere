import { useState } from 'react';
import { Calendar, CheckCircle2, Link2Off, Video, AlertTriangle } from 'lucide-react';
import { calendarService } from '../services/calendarService';
import { getErrorMessage } from '../services/api';

export const GoogleCalendarConnectionCard = ({
  status,
  onStatusChange,
  returnTo = '/recruiter/interviews',
  compact = false,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConnect = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await calendarService.getGoogleAuthUrl(returnTo);
      if (res.data?.authUrl) {
        window.location.href = res.data.authUrl;
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    setError('');
    try {
      await calendarService.disconnectGoogle();
      if (onStatusChange) await onStatusChange();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!status) return null;

  return (
    <div className={compact ? 'hs-card-soft' : 'hs-dash-section'}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div className="d-flex align-items-start gap-3">
          <div className="hs-stat-icon flex-shrink-0">
            <Video size={18} />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h6 className="mb-0">Google Calendar &amp; Google Meet</h6>
              {status.connected ? (
                <span className="hs-status-badge hs-status-active">
                  <CheckCircle2 size={12} /> Connected
                </span>
              ) : !status.configured ? (
                <span className="hs-status-badge hs-status-pending">Setup Required</span>
              ) : status.status === 'missing_scope' ? (
                <span className="hs-status-badge hs-status-rejected">Calendar Permission Missing</span>
              ) : status.status === 'revoked' ? (
                <span className="hs-status-badge hs-status-rejected">Reconnect Required</span>
              ) : (
                <span className="hs-status-badge hs-status-applied">Not Connected</span>
              )}
            </div>
            <div className="small hs-text-muted mt-1">
              {status.connected
                ? `Connected to ${status.googleEmail || 'Google Calendar'}. Video interviews automatically generate a verified Google Meet link.`
                : !status.configured
                ? 'Server Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured yet. Video Meet links cannot be generated until OAuth credentials are added.'
                : status.status === 'missing_scope'
                ? 'Your previous Google sign-in did not include Google Calendar event permissions. Click Reconnect Google Calendar and approve the Calendar access checkbox.'
                : status.status === 'revoked'
                ? 'Your Google Calendar authorization expired or was revoked. Reconnect to generate Google Meet links.'
                : 'Connect your Google Calendar account to automatically create real calendar invites and Google Meet conference links.'}
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {status.connected ? (
            <button
              type="button"
              className="hs-btn-outline hs-btn-sm"
              disabled={busy}
              onClick={handleDisconnect}
            >
              <Link2Off size={14} /> {busy ? 'Disconnecting...' : 'Disconnect'}
            </button>
          ) : status.configured ? (
            <button
              type="button"
              className="hs-btn-primary hs-btn-sm"
              disabled={busy}
              onClick={handleConnect}
            >
              <Calendar size={14} />{' '}
              {busy
                ? 'Redirecting...'
                : status.status === 'revoked' || status.status === 'missing_scope'
                ? 'Reconnect Google Calendar'
                : 'Connect Google Calendar'}
            </button>
          ) : null}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 small mt-3 mb-0 d-flex align-items-center gap-2">
          <AlertTriangle size={15} /> {error}
        </div>
      )}
    </div>
  );
};

export default GoogleCalendarConnectionCard;
