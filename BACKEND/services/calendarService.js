/**
 * Calendar integration service:
 * 1) Builds Google Calendar deep-link URLs for instant user-authorized adding
 * 2) Generates RFC 5545 .ics calendar files downloadable by candidates & recruiters
 */

const parseInterviewDateTime = (dateInput, timeStr = '10:00') => {
  const baseDate = new Date(dateInput);
  const [hoursStr = '10', minsStr = '00'] = String(timeStr).split(':');
  const hours = parseInt(hoursStr, 10) || 10;
  const minutes = parseInt(minsStr, 10) || 0;

  const start = new Date(baseDate);
  start.setHours(hours, minutes, 0, 0);
  return start;
};

const formatUtcCompact = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
};

const buildGoogleCalendarUrl = ({
  title,
  description,
  location,
  date,
  time,
  durationMinutes = 45,
}) => {
  const start = parseInterviewDateTime(date, time);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatUtcCompact(start)}/${formatUtcCompact(end)}`,
    details: description || '',
    location: location || '',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const buildIcsContent = ({
  uid,
  title,
  description,
  location,
  date,
  time,
  durationMinutes = 45,
}) => {
  const start = parseInterviewDateTime(date, time);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const now = new Date();

  const escapeText = (val = '') =>
    String(val).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HireSphere ATS//Interview Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@hiresphere.app`,
    `DTSTAMP:${formatUtcCompact(now)}`,
    `DTSTART:${formatUtcCompact(start)}`,
    `DTEND:${formatUtcCompact(end)}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(location)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

module.exports = {
  buildGoogleCalendarUrl,
  buildIcsContent,
};
