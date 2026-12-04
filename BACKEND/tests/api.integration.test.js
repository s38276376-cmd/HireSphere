const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const PDFDocument = require('pdfkit');

// Ensure isolated test database before importing server/models
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const buildTestMongoUri = (baseUri) => {
  if (!baseUri) return 'mongodb://127.0.0.1:27017/hiresphere_integration_test';
  const url = new URL(baseUri);
  url.pathname = '/hiresphere_integration_test';
  return url.toString();
};

process.env.MONGODB_URI = buildTestMongoUri(process.env.MONGODB_URI);
process.env.JWT_SECRET = process.env.JWT_SECRET || 'hiresphere_test_jwt_secret';

const connectDB = require('../config/db');
const { app } = require('../server');
const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const Interview = require('../models/Interview');
const GoogleOAuthToken = require('../models/GoogleOAuthToken');

let httpServer;
let baseUrl;
const createdUploadFiles = [];

const createSampleResumePdfBuffer = () =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).text('Aarav Sharma');
    doc.fontSize(11).text('Senior MERN Stack Engineer | Bengaluru, India');
    doc.text('Email: aarav.sharma@example.com | Phone: +91 9876543210');
    doc.text('https://github.com/aaravsharma | https://linkedin.com/in/aaravsharma');
    doc.moveDown(0.5);

    doc.fontSize(12).text('SUMMARY');
    doc
      .fontSize(10)
      .text(
        'Full-stack software engineer with 4 years of experience building scalable Node.js and React platforms.'
      );
    doc.moveDown(0.5);

    doc.fontSize(12).text('EXPERIENCE');
    doc.fontSize(10).text('Senior Software Engineer at FinBox (2022 - Present)');
    doc.text('Built microservices using Node.js, Express.js, MongoDB, and React.');
    doc.moveDown(0.5);

    doc.fontSize(12).text('EDUCATION');
    doc.fontSize(10).text('B.Tech in Computer Science - NIT Surathkal (2017 - 2021)');
    doc.moveDown(0.5);

    doc.fontSize(12).text('PROJECTS');
    doc.fontSize(10).text('Distributed Task Queue — Built with Redis, Docker, and Node.js.');
    doc.moveDown(0.5);

    doc.fontSize(12).text('CERTIFICATIONS');
    doc.fontSize(10).text('AWS Certified Developer - Associate');
    doc.moveDown(0.5);

    doc.fontSize(12).text('SKILLS');
    doc.fontSize(10).text('JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, Docker');
    doc.end();
  });

const apiJson = async (route, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
};

test.before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();

  httpServer = await new Promise((resolve) => {
    const listener = app.listen(0, () => resolve(listener));
  });
  const address = httpServer.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  for (const relPath of createdUploadFiles) {
    const absPath = path.join(__dirname, '..', relPath.replace(/^\/+/, ''));
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
});

test('HireSphere end-to-end feature & validation suite', async () => {
  const STRONG_PASS = 'HireSphere@2026';

  // Seed one active Admin for notifications & moderation checks
  const adminPasswordHash = await bcrypt.hash(STRONG_PASS, 10);
  await User.create({
    name: 'Platform Admin',
    email: 'admin@hiresphere.in',
    passwordHash: adminPasswordHash,
    role: 'admin',
    status: 'active',
  });

  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@hiresphere.in', password: STRONG_PASS },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.data.token;

  // 1. Strict auth validation rules
  const invalidNameRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Candidate 123',
      email: 'cand123@example.com',
      phone: '9876543210',
      password: STRONG_PASS,
      role: 'candidate',
    },
  });
  assert.equal(invalidNameRes.status, 400);

  const invalidPhoneRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '12345',
      password: STRONG_PASS,
      role: 'candidate',
    },
  });
  assert.equal(invalidPhoneRes.status, 400);

  const weakPassRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '9876543210',
      password: 'password123',
      role: 'candidate',
    },
  });
  assert.equal(weakPassRes.status, 400);

  // Recruiter signup rejects personal & mismatched email domains
  const gmailRecruiterRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Neha Verma',
      email: 'neha.verma@gmail.com',
      phone: '+919876543210',
      password: STRONG_PASS,
      role: 'recruiter',
      companyName: 'Acme Logistics Pvt Ltd',
      companySize: '501-1000',
      companyLocation: 'Bengaluru, India',
    },
  });
  assert.equal(gmailRecruiterRes.status, 400);

  const mismatchedRecruiterRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Neha Verma',
      email: 'neha@othercompany.io',
      phone: '+919876543210',
      password: STRONG_PASS,
      role: 'recruiter',
      companyName: 'Acme Logistics Pvt Ltd',
      companySize: '501-1000',
      companyLocation: 'Bengaluru, India',
    },
  });
  assert.equal(mismatchedRecruiterRes.status, 400);

  // Valid recruiter registration auto-creates Company (pending) and notifies Admin
  const validRecruiterRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Neha Verma',
      email: 'neha@acmelogistics.com',
      phone: '+91 98765 43210',
      password: STRONG_PASS,
      role: 'recruiter',
      companyName: 'Acme Logistics Pvt Ltd',
      companySize: '501-1000',
      companyLocation: 'Bengaluru, India',
      companyIndustry: 'Logistics & Supply Chain',
    },
  });
  assert.equal(validRecruiterRes.status, 201);
  const recruiterToken = validRecruiterRes.data.data.token;
  const createdCompany = await Company.findOne({
    recruiterId: validRecruiterRes.data.data.user._id,
  });
  assert.ok(createdCompany, 'Expected Company document to be auto-created');
  assert.equal(createdCompany.verificationStatus, 'pending');
  assert.equal(createdCompany.size, '501-1000');

  const adminNotifs = await Notification.find({ type: 'company' });
  assert.ok(adminNotifs.length >= 1, 'Expected Admin notification on new recruiter company signup');

  // Register valid candidate
  const candRegRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '9876543210',
      password: STRONG_PASS,
      role: 'candidate',
    },
  });
  assert.equal(candRegRes.status, 201);
  let candidateToken = candRegRes.data.data.token;

  // 2. Forgot password returns 404 on unknown email, works via direct reset token
  const missingEmailRes = await apiJson('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'nonexistent@example.com' },
  });
  assert.equal(missingEmailRes.status, 404);
  assert.equal(missingEmailRes.data.message, 'No account found with this email address.');

  const forgotRes = await apiJson('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'aarav@example.com' },
  });
  assert.equal(forgotRes.status, 200);
  const resetToken = forgotRes.data.resetToken || forgotRes.data.data?.resetToken;
  assert.ok(resetToken);

  const NEW_PASS = 'NewHireSphere@2027';
  const resetRes = await apiJson(`/api/auth/reset-password/${resetToken}`, {
    method: 'POST',
    body: { password: NEW_PASS },
  });
  assert.equal(resetRes.status, 200);

  const loginAfterReset = await apiJson('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav@example.com', password: NEW_PASS },
  });
  assert.equal(loginAfterReset.status, 200);
  candidateToken = loginAfterReset.data.data.token;

  // 3. Strict 2MB .pdf upload validation & structured PDF parsing
  const txtForm = new FormData();
  txtForm.append('resume', new Blob(['Not a pdf'], { type: 'text/plain' }), 'resume.txt');
  const txtUploadRes = await fetch(`${baseUrl}/api/profiles/me/resume`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${candidateToken}` },
    body: txtForm,
  });
  assert.equal(txtUploadRes.status, 400);

  const bigPdfForm = new FormData();
  const over2Mb = Buffer.alloc(2 * 1024 * 1024 + 4096, 'a');
  bigPdfForm.append('resume', new Blob([over2Mb], { type: 'application/pdf' }), 'huge.pdf');
  const bigUploadRes = await fetch(`${baseUrl}/api/profiles/me/resume`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${candidateToken}` },
    body: bigPdfForm,
  });
  assert.equal(bigUploadRes.status, 400);

  const samplePdfBuffer = await createSampleResumePdfBuffer();
  const validPdfForm = new FormData();
  validPdfForm.append(
    'resume',
    new Blob([samplePdfBuffer], { type: 'application/pdf' }),
    'aarav-resume.pdf'
  );
  const pdfUploadRes = await fetch(`${baseUrl}/api/profiles/me/resume`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${candidateToken}` },
    body: validPdfForm,
  });
  assert.equal(pdfUploadRes.status, 200);
  const pdfUploadJson = await pdfUploadRes.json();
  if (pdfUploadJson.data?.profile?.resumeUrl) {
    createdUploadFiles.push(pdfUploadJson.data.profile.resumeUrl);
  }
  const parsed = pdfUploadJson.data.parsedPreview;
  assert.ok(parsed);
  assert.ok(parsed.skills.some((s) => /React/i.test(s)));
  assert.ok(parsed.education.length >= 1);
  assert.ok(parsed.experience.length >= 1);
  assert.ok(parsed.projects.length >= 1);
  assert.ok(parsed.certifications.length >= 1);
  assert.ok(parsed.location && /Bengaluru/i.test(parsed.location));

  // 4. Admin verifies Company, Recruiter posts INR job + expired job auto-closure
  const verifyRes = await apiJson(`/api/admin/companies/${createdCompany._id}/verify`, {
    method: 'PATCH',
    token: adminToken,
    body: { verificationStatus: 'verified' },
  });
  assert.equal(verifyRes.status, 200);

  const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const activeJobRes = await apiJson('/api/jobs', {
    method: 'POST',
    token: recruiterToken,
    body: {
      title: 'Backend Node.js Engineer',
      description: 'Build distributed APIs in MongoDB and Node.js.',
      location: 'Bengaluru, India',
      salaryMin: 1200000,
      salaryMax: 1800000,
      requiredSkills: ['Node.js', 'MongoDB', 'React'],
      applicationDeadline: futureDate,
    },
  });
  assert.equal(activeJobRes.status, 201);
  const activeJob = activeJobRes.data.data.job;
  assert.equal(activeJob.salaryCurrency, 'INR');
  assert.ok(!/USD|\$/.test(activeJob.salaryDisplay));

  // Expired job created & checked via listJobs auto-close
  const expiredDeadline = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const expiredJobDoc = await Job.create({
    title: 'Expired Operations Role',
    description: 'Past deadline role',
    location: 'Mumbai, India',
    salaryMin: 600000,
    salaryMax: 900000,
    salaryCurrency: 'INR',
    salaryDisplay: '₹6L – ₹9L',
    requiredSkills: ['Operations'],
    applicationDeadline: expiredDeadline,
    status: 'Active',
    companyId: createdCompany._id,
    recruiterId: validRecruiterRes.data.data.user._id,
  });

  await apiJson('/api/saved-jobs', {
    method: 'POST',
    token: candidateToken,
    body: { jobId: expiredJobDoc._id },
  });

  const browseRes = await apiJson('/api/jobs');
  assert.equal(browseRes.status, 200);
  const refreshedExpired = await Job.findById(expiredJobDoc._id);
  assert.equal(refreshedExpired.status, 'Closed');

  const savedRes = await apiJson('/api/saved-jobs', { token: candidateToken });
  assert.equal(savedRes.status, 200);
  assert.equal(savedRes.data.data.savedJobs.length, 0);

  const reopenWithoutDeadline = await apiJson(`/api/jobs/${expiredJobDoc._id}`, {
    method: 'PUT',
    token: recruiterToken,
    body: { status: 'Active' },
  });
  assert.equal(reopenWithoutDeadline.status, 400);

  const reopenWithDeadline = await apiJson(`/api/jobs/${expiredJobDoc._id}`, {
    method: 'PUT',
    token: recruiterToken,
    body: { status: 'Active', applicationDeadline: futureDate },
  });
  assert.equal(reopenWithDeadline.status, 200);
  assert.equal(reopenWithDeadline.data.data.job.status, 'Active');

  // 5. 7-Stage Pipeline, Candidate Withdrawal, Real Google Meet Integration & Scorecards
  const applyRes = await apiJson('/api/applications', {
    method: 'POST',
    token: candidateToken,
    body: { jobId: activeJob._id, coverLetter: 'Excited to contribute to Acme Logistics!' },
  });
  assert.equal(applyRes.status, 201);
  const applicationId = applyRes.data.data.application._id;

  // Test discrete explicit progression across 7 active stages including Aptitude Round & Technical Round
  for (const stageName of ['Under Review', 'Shortlisted', 'Aptitude Round', 'Technical Round']) {
    const moveRes = await apiJson(`/api/applications/${applicationId}/status`, {
      method: 'PATCH',
      token: recruiterToken,
      body: { status: stageName },
    });
    assert.equal(moveRes.status, 200);
    assert.equal(moveRes.data.data.application.status, stageName);
  }

  // Verify Google Calendar & Meet safety when credentials are not configured
  const origClientId = process.env.GOOGLE_CLIENT_ID;
  const origClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;

  const unconfiguredVideoRes = await apiJson('/api/interviews', {
    method: 'POST',
    token: recruiterToken,
    body: {
      applicationId,
      stage: 'Aptitude Evaluation',
      date: futureDate,
      time: '10:00',
      interviewType: 'Video',
    },
  });
  assert.equal(unconfiguredVideoRes.status, 503);

  // Enable test OAuth config and intercept Google HTTP endpoints only
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
  process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';
  const originalFetch = globalThis.fetch;
  let forceRevokedRefresh = false;
  let meetEventSeq = 1;

  const sampleMeetCodes = [
    'abc-defg-hij',
    'klm-nopq-rst',
    'uvw-xyza-bcd',
    'efg-hijk-lmn',
    'opq-rstu-vwx',
  ];
  const eventCodeMap = new Map();
  let simulateAsyncPendingFirst = true;

  globalThis.fetch = async (url, options) => {
    const targetUrl = String(url);
    const method = (options?.method || 'GET').toUpperCase();

    if (targetUrl.startsWith('https://oauth2.googleapis.com/token')) {
      if (forceRevokedRefresh) {
        return new Response(
          JSON.stringify({ error: 'invalid_grant', error_description: 'Token has been revoked' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          access_token: 'refreshed-google-access-token',
          expires_in: 3600,
          token_type: 'Bearer',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (targetUrl.startsWith('https://www.googleapis.com/calendar/v3/calendars/primary/events')) {
      const eventMatch = targetUrl.match(/\/events\/([^/?]+)/);
      if (eventMatch && method === 'GET') {
        const evtId = decodeURIComponent(eventMatch[1]);
        const code = eventCodeMap.get(evtId) || 'zyx-wvut-srq';
        return new Response(
          JSON.stringify({
            id: evtId,
            htmlLink: `https://calendar.google.com/calendar/event?eid=${evtId}`,
            hangoutLink: `https://meet.google.com/${code}`,
            conferenceData: {
              createRequest: { status: { statusCode: 'success' } },
              entryPoints: [{ entryPointType: 'video', uri: `https://meet.google.com/${code}` }],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (eventMatch && method === 'PATCH') {
        const evtId = decodeURIComponent(eventMatch[1]);
        const code = eventCodeMap.get(evtId) || sampleMeetCodes[(meetEventSeq++) % sampleMeetCodes.length];
        eventCodeMap.set(evtId, code);
        return new Response(
          JSON.stringify({
            id: evtId,
            htmlLink: `https://calendar.google.com/calendar/event?eid=${evtId}`,
            conferenceData: {
              createRequest: { status: { statusCode: 'success' } },
              entryPoints: [{ entryPointType: 'video', uri: `https://meet.google.com/${code}` }],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const evtNum = meetEventSeq++;
      const evtId = `gcal-evt-${evtNum}`;
      const code = sampleMeetCodes[(evtNum - 1) % sampleMeetCodes.length];
      eventCodeMap.set(evtId, code);

      // Test asynchronous conference generation polling on the first POST
      if (simulateAsyncPendingFirst && method === 'POST') {
        simulateAsyncPendingFirst = false;
        return new Response(
          JSON.stringify({
            id: evtId,
            htmlLink: `https://calendar.google.com/calendar/event?eid=${evtId}`,
            conferenceData: {
              createRequest: { status: { statusCode: 'pending' } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          id: evtId,
          htmlLink: `https://calendar.google.com/calendar/event?eid=${evtId}`,
          conferenceData: {
            createRequest: { status: { statusCode: 'success' } },
            entryPoints: [{ entryPointType: 'video', uri: `https://meet.google.com/${code}` }],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return originalFetch(url, options);
  };

  try {
    // Disconnected recruiter cannot schedule Video interview without connecting Google Calendar
    const gStatusRes = await apiJson('/api/calendar/google/status', { token: recruiterToken });
    assert.equal(gStatusRes.status, 200);
    assert.equal(gStatusRes.data.data.configured, true);
    assert.equal(gStatusRes.data.data.connected, false);

    const disconnectedVideoRes = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId,
        stage: 'Aptitude Evaluation',
        date: futureDate,
        time: '10:00',
        interviewType: 'Video',
      },
    });
    assert.equal(disconnectedVideoRes.status, 400);

    const authUrlRes = await apiJson(
      '/api/calendar/google/auth-url?returnTo=/recruiter/interviews',
      { token: recruiterToken }
    );
    assert.equal(authUrlRes.status, 200);
    assert.ok(authUrlRes.data.data.authUrl.includes('calendar.events'));
    assert.ok(authUrlRes.data.data.authUrl.includes('access_type=offline'));

    // Token missing calendar.events scope is flagged and blocked (403)
    await GoogleOAuthToken.create({
      userId: validRecruiterRes.data.data.user._id,
      googleEmail: 'neha@acmelogistics.com',
      encryptedAccessToken: GoogleOAuthToken.encryptToken('partial-scope-token'),
      encryptedRefreshToken: GoogleOAuthToken.encryptToken('valid-refresh-token'),
      scope: 'https://www.googleapis.com/auth/userinfo.email openid',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      status: 'connected',
    });

    const partialStatusRes = await apiJson('/api/calendar/google/status', { token: recruiterToken });
    assert.equal(partialStatusRes.data.data.connected, false);
    assert.equal(partialStatusRes.data.data.status, 'missing_scope');

    // Update token with full calendar.events scope + expired accessToken to test automatic refresh_token renewal
    await GoogleOAuthToken.updateOne(
      { userId: validRecruiterRes.data.data.user._id },
      {
        encryptedAccessToken: GoogleOAuthToken.encryptToken('stale-access-token'),
        scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email',
        expiresAt: new Date(Date.now() - 5 * 60 * 1000),
        status: 'connected',
      }
    );

    // Scheduling Technical before Aptitude is blocked
    const outOfOrderRes = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId,
        stage: 'Technical Interview',
        date: futureDate,
        time: '11:00',
        interviewType: 'Video',
      },
    });
    assert.equal(outOfOrderRes.status, 400);

    // Stage 1: Aptitude Evaluation (creates real Calendar event & refreshes token)
    const stage1Sched = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId,
        stage: 'Aptitude Evaluation',
        date: futureDate,
        time: '10:00',
        interviewType: 'Video',
      },
    });
    assert.equal(stage1Sched.status, 201);
    assert.equal(stage1Sched.data.data.interview.meetingStatus, 'Meet Link Ready');
    assert.ok(stage1Sched.data.data.interview.googleEventId);
    assert.ok(stage1Sched.data.data.interview.conferenceRequestId);
    assert.match(
      stage1Sched.data.data.interview.meetingLink,
      /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/
    );
    const stage1Id = stage1Sched.data.data.interview._id;

    // Reschedule updates the same Google Calendar event without creating a duplicate
    const seqBeforeResched = meetEventSeq;
    const reschedRes = await apiJson(`/api/interviews/${stage1Id}/reschedule`, {
      method: 'PATCH',
      token: recruiterToken,
      body: { date: futureDate, time: '10:30' },
    });
    assert.equal(reschedRes.status, 200);
    assert.equal(reschedRes.data.data.interview.googleEventId, stage1Sched.data.data.interview.googleEventId);
    assert.equal(reschedRes.data.data.interview.meetingLink, stage1Sched.data.data.interview.meetingLink);
    assert.equal(meetEventSeq, seqBeforeResched);

    // Inspect historical/malformed Meet URL sanitization + safe regeneration without duplicate event creation
    const legacyInterview = await Interview.create({
      applicationId,
      jobId: activeJob._id,
      candidateId: candRegRes.data.data.user._id,
      recruiterId: validRecruiterRes.data.data.user._id,
      stage: 'Technical Interview',
      round: 'Technical Interview',
      date: futureDate,
      time: '15:00',
      interviewType: 'Video',
      meetingLink: 'https://meet.google.com/_meet/whoops',
      status: 'Scheduled',
    });

    const listCheckRes = await apiJson('/api/interviews/my', { token: recruiterToken });
    const returnedLegacy = listCheckRes.data.data.interviews.find(
      (i) => String(i._id) === String(legacyInterview._id)
    );
    assert.equal(returnedLegacy.meetingLink, '');
    assert.equal(returnedLegacy.hasValidMeetLink, false);
    assert.equal(returnedLegacy.meetingStatus, 'Invalid Link');

    const regenRes = await apiJson(`/api/interviews/${legacyInterview._id}/regenerate-meet`, {
      method: 'POST',
      token: recruiterToken,
    });
    assert.equal(regenRes.status, 200);
    assert.equal(regenRes.data.data.interview.meetingStatus, 'Meet Link Ready');
    assert.match(
      regenRes.data.data.interview.meetingLink,
      /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/
    );
    assert.ok(regenRes.data.data.interview.googleEventId);

    // Calling regenerate again preserves existing event/link with zero duplicates
    const seqBeforeRepeat = meetEventSeq;
    const repeatRegenRes = await apiJson(`/api/interviews/${legacyInterview._id}/regenerate-meet`, {
      method: 'POST',
      token: recruiterToken,
    });
    assert.equal(repeatRegenRes.status, 200);
    assert.equal(
      repeatRegenRes.data.data.interview.googleEventId,
      regenRes.data.data.interview.googleEventId
    );
    assert.equal(meetEventSeq, seqBeforeRepeat);

    await Interview.deleteOne({ _id: legacyInterview._id });

    // Withdrawal blocked once status advances to Interview Scheduled
    const blockedWithdrawRes = await apiJson(`/api/applications/${applicationId}/withdraw`, {
      method: 'PATCH',
      token: candidateToken,
      body: { reason: 'Too late' },
    });
    assert.equal(blockedWithdrawRes.status, 400);

    // Non-HR stage rejects recommendation
    const badStage1Eval = await apiJson('/api/feedback', {
      method: 'POST',
      token: recruiterToken,
      body: {
        interviewId: stage1Id,
        ratings: {
          quantitativeReasoning: 25,
          logicalReasoning: 26,
          verbalComprehension: 17,
          dataInterpretation: 16,
        },
        recommendation: 'Hire',
        comments: 'Strong analytical accuracy.',
      },
    });
    assert.equal(badStage1Eval.status, 400);

    const stage1Eval = await apiJson('/api/feedback', {
      method: 'POST',
      token: recruiterToken,
      body: {
        interviewId: stage1Id,
        ratings: {
          quantitativeReasoning: 25,
          logicalReasoning: 26,
          verbalComprehension: 17,
          dataInterpretation: 16,
        },
        comments: 'Cleared quantitative and logical reasoning with 84/100.',
      },
    });
    assert.equal(stage1Eval.status, 201);
    assert.equal(stage1Eval.data.data.feedback.totalScore, 84);
    assert.equal(stage1Eval.data.data.feedback.recommendation, null);

    // Stage 2: Technical Interview
    const stage2Sched = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId,
        stage: 'Technical Interview',
        date: futureDate,
        time: '14:00',
        interviewType: 'Video',
      },
    });
    assert.equal(stage2Sched.status, 201);
    assert.equal(stage2Sched.data.data.interview.meetingStatus, 'Meet Link Ready');

    const stage2Eval = await apiJson('/api/feedback', {
      method: 'POST',
      token: recruiterToken,
      body: {
        interviewId: stage2Sched.data.data.interview._id,
        ratings: {
          technicalKnowledge: 27,
          problemSolving: 22,
          practicalSkills: 21,
          communication: 18,
        },
        comments: 'Solid architecture and Mongoose schema design.',
      },
    });
    assert.equal(stage2Eval.status, 201);
    assert.equal(stage2Eval.data.data.feedback.totalScore, 88);

    // Stage 3: HR Interview requires Recommendation
    const stage3Sched = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId,
        stage: 'HR Interview',
        date: futureDate,
        time: '16:00',
        interviewType: 'Video',
      },
    });
    assert.equal(stage3Sched.status, 201);

    const missingRecEval = await apiJson('/api/feedback', {
      method: 'POST',
      token: recruiterToken,
      body: {
        interviewId: stage3Sched.data.data.interview._id,
        ratings: {
          culturalAlignment: 27,
          ownershipAccountability: 22,
          careerMotivation: 22,
          communicationPresence: 19,
        },
        comments: 'Great leadership ownership.',
        finalDecision: 'Selected',
      },
    });
    assert.equal(missingRecEval.status, 400);

    const stage3Eval = await apiJson('/api/feedback', {
      method: 'POST',
      token: recruiterToken,
      body: {
        interviewId: stage3Sched.data.data.interview._id,
        ratings: {
          culturalAlignment: 27,
          ownershipAccountability: 22,
          careerMotivation: 22,
          communicationPresence: 19,
        },
        recommendation: 'Strong Hire',
        finalDecision: 'Selected',
        comments: 'Strong cultural alignment and clarity.',
      },
    });
    assert.equal(stage3Eval.status, 201);
    assert.equal(stage3Eval.data.data.feedback.totalScore, 90);
    assert.equal(stage3Eval.data.data.feedback.recommendation, 'Strong Hire');

    // Test candidate application withdrawal in eligible Technical Round stage (preserves record)
    const withdrawableAppRes = await apiJson('/api/applications', {
      method: 'POST',
      token: candidateToken,
      body: { jobId: expiredJobDoc._id, coverLetter: 'Second role check' },
    });
    assert.equal(withdrawableAppRes.status, 201);
    const withdrawAppId = withdrawableAppRes.data.data.application._id;

    await apiJson(`/api/applications/${withdrawAppId}/status`, {
      method: 'PATCH',
      token: recruiterToken,
      body: { status: 'Technical Round' },
    });

    const withdrawSuccessRes = await apiJson(`/api/applications/${withdrawAppId}/withdraw`, {
      method: 'PATCH',
      token: candidateToken,
      body: { reason: 'Accepted another offer' },
    });
    assert.equal(withdrawSuccessRes.status, 200);
    assert.equal(withdrawSuccessRes.data.data.application.status, 'Withdrawn');
    assert.ok(withdrawSuccessRes.data.data.application.withdrawnAt);

    // Recruiter cannot advance a withdrawn application
    const moveWithdrawnRes = await apiJson(`/api/applications/${withdrawAppId}/status`, {
      method: 'PATCH',
      token: recruiterToken,
      body: { status: 'Selected' },
    });
    assert.equal(moveWithdrawnRes.status, 400);

    // Revoked refresh token fails explicitly with 401 and persists revoked state
    forceRevokedRefresh = true;
    await GoogleOAuthToken.updateOne(
      { userId: validRecruiterRes.data.data.user._id },
      { expiresAt: new Date(Date.now() - 1000) }
    );
    const revokedTestJob = await Job.create({
      title: 'Revoked Token Check Role',
      description: 'Test role for token revocation check',
      location: 'Bengaluru, India',
      salaryMin: 700000,
      salaryMax: 1100000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹7L – ₹11L',
      requiredSkills: ['Node.js'],
      applicationDeadline: futureDate,
      status: 'Active',
      companyId: createdCompany._id,
      recruiterId: validRecruiterRes.data.data.user._id,
    });
    const secondCandidateApp = await Application.create({
      jobId: revokedTestJob._id,
      candidateId: candRegRes.data.data.user._id,
      companyId: createdCompany._id,
      resume: { url: '/uploads/resumes/dummy.pdf', originalName: 'dummy.pdf' },
      status: 'Shortlisted',
    });
    const revokedSchedRes = await apiJson('/api/interviews', {
      method: 'POST',
      token: recruiterToken,
      body: {
        applicationId: secondCandidateApp._id,
        stage: 'Aptitude Evaluation',
        date: futureDate,
        time: '12:00',
        interviewType: 'Video',
      },
    });
    assert.equal(revokedSchedRes.status, 401);

    // Verify Company jobs match active /jobs postings while excluding closed/expired roles
    const closedCompanyJob = await Job.create({
      title: 'Closed Archive Role',
      description: 'Should not appear on active company Jobs tab',
      location: 'Bengaluru, India',
      salaryMin: 500000,
      salaryMax: 800000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹5L – ₹8L',
      requiredSkills: ['Node.js'],
      applicationDeadline: futureDate,
      status: 'Closed',
      companyId: createdCompany._id,
      recruiterId: validRecruiterRes.data.data.user._id,
    });
    const companyDetailRes = await apiJson(`/api/companies/${createdCompany._id}`);
    assert.equal(companyDetailRes.status, 200);
    const openJobIds = companyDetailRes.data.data.openJobs.map((j) => String(j._id));
    assert.ok(openJobIds.includes(String(activeJob._id)));
    assert.ok(!openJobIds.includes(String(closedCompanyJob._id)));
  } finally {
    globalThis.fetch = originalFetch;
    if (origClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = origClientId;
    if (origClientSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
    else process.env.GOOGLE_CLIENT_SECRET = origClientSecret;
  }

  const historyRes = await apiJson(`/api/feedback/application/${applicationId}`, {
    token: recruiterToken,
  });
  assert.equal(historyRes.status, 200);
  assert.equal(historyRes.data.data.feedback.length, 3);

  // Issue offer & download INR offer letter PDF
  const offerRes = await apiJson(`/api/applications/${applicationId}/offer`, {
    method: 'POST',
    token: recruiterToken,
    body: {
      salary: '₹16,00,000 PA',
      joiningDate: futureDate,
      employmentType: 'Full-time',
    },
  });
  assert.equal(offerRes.status, 200);

  const pdfOfferRes = await fetch(`${baseUrl}/api/applications/${applicationId}/offer-letter`, {
    headers: { Authorization: `Bearer ${candidateToken}` },
  });
  assert.equal(pdfOfferRes.status, 200);
  assert.equal(pdfOfferRes.headers.get('content-type'), 'application/pdf');

  // 6. Account Deactivation & Direct Reactivation Lifecycle
  // Admin cannot deactivate themselves
  const adminDeactivate = await apiJson('/api/auth/deactivate', {
    method: 'PATCH',
    token: adminToken,
  });
  assert.equal(adminDeactivate.status, 403);

  // Candidate deactivates account -> hidden from recruiter pipeline & counts updated to 0
  const candDeactivate = await apiJson('/api/auth/deactivate', {
    method: 'PATCH',
    token: candidateToken,
  });
  assert.equal(candDeactivate.status, 200);

  const jobAppsWhileInactive = await apiJson(`/api/applications/job/${activeJob._id}`, {
    token: recruiterToken,
  });
  assert.equal(jobAppsWhileInactive.status, 200);
  assert.equal(jobAppsWhileInactive.data.data.applications.length, 0);

  const jobWhileCandInactive = await Job.findById(activeJob._id);
  assert.equal(jobWhileCandInactive.applicationsCount, 0);

  // Deactivated login returns 403 ACCOUNT_DEACTIVATED
  const deactivatedLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav@example.com', password: NEW_PASS },
  });
  assert.equal(deactivatedLogin.status, 403);
  assert.equal(deactivatedLogin.data.code, 'ACCOUNT_DEACTIVATED');

  // Direct reactivation restores user, token, and applicationsCount
  const candReactivate = await apiJson('/api/auth/reactivate', {
    method: 'POST',
    body: { email: 'aarav@example.com', password: NEW_PASS },
  });
  assert.equal(candReactivate.status, 200);
  assert.ok(candReactivate.data.data.token);
  assert.equal(candReactivate.data.data.user.status, 'active');

  const jobAppsAfterReactivate = await apiJson(`/api/applications/job/${activeJob._id}`, {
    token: recruiterToken,
  });
  assert.equal(jobAppsAfterReactivate.data.data.applications.length, 1);

  const jobAfterReactivate = await Job.findById(activeJob._id);
  assert.equal(jobAfterReactivate.applicationsCount, 1);

  // Recruiter deactivation closes their active jobs
  const recDeactivate = await apiJson('/api/auth/deactivate', {
    method: 'PATCH',
    token: recruiterToken,
  });
  assert.equal(recDeactivate.status, 200);

  const closedByRecDeactivate = await Job.findById(activeJob._id);
  assert.equal(closedByRecDeactivate.status, 'Closed');

  const recReactivate = await apiJson('/api/auth/reactivate', {
    method: 'POST',
    body: { email: 'neha@acmelogistics.com', password: STRONG_PASS },
  });
  assert.equal(recReactivate.status, 200);
  assert.equal(recReactivate.data.data.user.role, 'recruiter');
});
