# HireSphere — API Documentation

> **Source reviewed:** `BACKEND/server.js`, `BACKEND/routes/*.js`, and their controllers. This reference lists routes actually mounted by the Express server.
>
> **Base URL (local default):** `http://localhost:5001`
>
> **API prefix:** `/api`
>
> **Authentication:** protected endpoints expect a valid JWT using the Authorization Bearer scheme: `Authorization: Bearer <token>`. Role restrictions below reflect the route middleware. Controllers may additionally enforce ownership and resource-level permissions.
>
> **Content types:** JSON for ordinary requests; `multipart/form-data` for file upload routes. The server accepts JSON and URL-encoded request bodies.

## 1. Common response and error conventions

Most controller responses use a JSON envelope similar to:

```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

The exact `data` properties vary by endpoint. Errors are passed through centralized error middleware. Validation, authentication, authorization, missing-resource, conflict, and external-service errors may return non-2xx HTTP statuses with an error message.

## 2. Authentication and account routes

Base path: `/api/auth`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| POST | `/register` | Public | Register candidate or recruiter. Body fields read: `name`, `email`, `password`, optional `role`, `phone`; recruiter fields: `companyName`, `companySize`, `companyLocation`, `companyIndustry`, `companyWebsite`, `companyDescription`. |
| POST | `/login` | Public | Login. Body: `email`, `password`. |
| POST | `/reactivate` | Public | Reactivation flow. Body: `email`, `password`. |
| GET | `/me` | Authenticated | Return current authenticated user and role-specific context. |
| PATCH | `/account` | Authenticated | Update account. Body: `name`, `phone`; optional multipart file field `avatar`. |
| PATCH | `/deactivate` | Authenticated | Deactivate the current account. |
| POST | `/forgot-password` | Public | Start password recovery. Body: `email`. |
| POST | `/reset-password` | Public | Reset password. Body includes `token`, `password`. |
| POST | `/reset-password/:token` | Public | Reset password using token path parameter. Body includes `password`. |

Notes:
- Public registration only assigns `candidate` or `recruiter`; admin role is not granted through the public role field.
- Passwords are stored as hashes, not plaintext.
- `GET /me` requires a valid JWT.

## 3. Candidate profile routes

Base path: `/api/profiles`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/me` | Candidate | Get or create the signed-in candidate profile. |
| PUT | `/me` | Candidate | Update profile. Fields read include `name`, `headline`, `bio`, `phone`, `location`, `totalExperienceYears`, `skills`, `education`, `experience`, `certifications`, `projects`, `achievements`, `profileLinks`. |
| POST | `/me/avatar` | Candidate | Upload profile picture. Multipart field: `avatar`. |
| POST | `/me/resume` | Candidate | Upload PDF resume. Multipart field: `resume`. Returns profile and an optional parsed preview. |
| POST | `/me/parse-resume` | Candidate | Parse uploaded resume or the resume already saved in profile. Optional multipart field: `resume`. |
| POST | `/me/confirm-parsed` | Candidate | Confirm extracted profile values. Fields include candidate profile fields such as `name`, `phone`, `location`, `headline`, `bio`, `totalExperienceYears`, `skills`, `education`, `experience`, `projects`, `certifications`, `achievements`, `profileLinks`. |
| GET | `/:userId` | Recruiter, Admin | Retrieve a candidate profile by User ID. |

## 4. Company routes

Base path: `/api/companies`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/` | Public | List/search companies. Query fields read: `search`, `industry`, `verifiedOnly` (default `true`), `includeFeatured` (default `false`). |
| GET | `/featured` | Public | List featured companies. |
| GET | `/featured/:slug` | Public | Get featured company by slug. |
| GET | `/my` | Recruiter | Get the signed-in recruiter's company. |
| POST | `/` | Recruiter | Register company. Multipart optional field: `logo`. Body fields: `name`, `description`, `website`, `careersUrl`, `coverImage`, `industry`, `location`, `size`, `foundedYear`. Required: `name`, `description`, `industry`, `location`. |
| PUT | `/my` | Recruiter | Update recruiter's company. Same company fields as registration; optional multipart `logo`. |
| GET | `/:id` | Public / optional authentication | Get company by MongoDB ID. Optional auth can provide follow-state context. |
| POST | `/:id/follow` | Authenticated | Toggle following a company. |

## 5. Job routes

Base path: `/api/jobs`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/` | Public / optional authentication | Search and list jobs. Supports pagination and job filters; authenticated candidates may receive saved/applied and skill-match context. |
| GET | `/recommended` | Candidate | Get recommended jobs based on candidate profile/skills. |
| GET | `/recruiter/my` | Recruiter | List jobs owned by recruiter. Query: `status`. |
| GET | `/:id` | Public / optional authentication | Get job details; authenticated candidate context may include saved/applied/match information. |
| POST | `/` | Recruiter | Create job. Body fields: `title`, `description`, `responsibilities`, `qualifications`, `jobType`, `workMode`, `location`, `experienceLevel`, `experienceMinYears`, `experienceMaxYears`, `salaryMin`, `salaryMax`, `salaryCurrency`, `requiredSkills`, `applicationDeadline`, `vacancyCount`, `status`. Required: `title`, `description`, `location`, `applicationDeadline`. |
| PUT | `/:id` | Recruiter, Admin | Update job fields. Controller updates supported job properties when supplied; recruiter ownership is checked unless admin. |
| PATCH | `/:id/close` | Recruiter, Admin | Close a job. Ownership is checked unless admin. |
| DELETE | `/:id` | Recruiter, Admin | Delete a job. Ownership is checked unless admin. |

Job enum values visible in the schema:
- `jobType`: `Full-time`, `Part-time`, `Internship`, `Contract`.
- `workMode`: `Remote`, `On-site`, `Hybrid`.
- `experienceLevel`: `Entry Level`, `Mid Level`, `Senior Level`, `Lead / Manager`.
- `status`: `Draft`, `Pending Approval`, `Active`, `Closed`, `Rejected`.

## 6. Saved job routes

Base path: `/api/saved-jobs`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/` | Candidate | List saved jobs for current candidate. |
| POST | `/` | Candidate | Save a job. Body: `jobId`. |
| DELETE | `/:jobId` | Candidate | Remove saved job by Job ID. |

## 7. Application routes

Base path: `/api/applications`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| POST | `/` | Candidate | Apply for job. Body: `jobId`, optional `coverLetter`; optional multipart file field `resume`. |
| GET | `/my` | Candidate | List current candidate's applications. Query: `status`. |
| GET | `/recruiter/pipeline` | Recruiter | List applications for recruiter's jobs. Query fields: `jobId`, `status`, `skill`, `minExperience`. |
| GET | `/job/:jobId` | Recruiter, Admin | List applications for a specific job. Query: `status`, `skill`, `minExperience`. |
| GET | `/:id` | Authenticated; owner/recruiter/admin checked in controller | Get application details. |
| PATCH | `/:id/status` | Recruiter, Admin | Update application status. Body: `status`, optional `feedback`, optional `note`. |
| PATCH | `/:id/withdraw` | Candidate | Withdraw own application. Body may include `reason`. Backend restricts withdrawal to configured withdrawable stages. |
| POST | `/:id/notes` | Recruiter, Admin | Add recruiter note. Body: `note`. |
| POST | `/:id/offer` | Recruiter, Admin | Issue offer details. Body: `salary`, `joiningDate`, optional `employmentType` (default `Full-time`), optional `notes`. |
| GET | `/:id/offer-letter` | Authenticated; candidate/recruiter/admin ownership checked | Download generated offer-letter PDF. |

Application statuses defined by `BACKEND/config/applicationStages.js`:

Active stages:
1. `Applied`
2. `Under Review`
3. `Shortlisted`
4. `Aptitude Round`
5. `Technical Round`
6. `Interview Scheduled`
7. `Selected`

Terminal statuses: `Rejected`, `Withdrawn`.

Withdrawable stages: `Applied`, `Under Review`, `Shortlisted`, `Aptitude Round`, `Technical Round`.

## 8. Interview routes

Base path: `/api/interviews`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| POST | `/` | Recruiter, Admin | Schedule interview. Body: `applicationId`, `stage` or `round`, `date`, `time`, optional `durationMinutes` (default 45), `interviewType` (default `Video`), `meetingLink`, `location`, `interviewerName`, `interviewerEmail`, `notes`. |
| GET | `/my` | Authenticated | List interviews for current user according to role (candidate/recruiter/admin behavior in controller). |
| GET | `/application/:applicationId` | Authenticated; application access checked in controller | List interviews for an application. |
| PATCH | `/:id/reschedule` | Recruiter, Admin | Reschedule interview. Body fields read: `date`, `time`, `meetingLink`, `location`, `notes`, `interviewType`. |
| POST | `/:id/regenerate-meet` | Recruiter, Admin | Regenerate/attach a verified Google Meet link for an online interview. |
| PATCH | `/:id/cancel` | Recruiter, Admin | Cancel interview. Body may include `reason`. |
| GET | `/:id/ics` | Authenticated; interview participant/admin access checked | Download interview calendar `.ics` file. |

Interview stage values from `BACKEND/config/interviewStages.js`:
- `Aptitude Evaluation`
- `Technical Interview`
- `HR Interview`

Interview types from the Interview schema:
- `Video`
- `Phone`
- `In-Person`
- `Technical Panel`

## 9. Google Calendar / OAuth routes

Base path: `/api/calendar`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/google/status` | Recruiter, Admin | Get current user's Google Calendar connection status. |
| GET | `/google/auth-url` | Recruiter, Admin | Get Google OAuth authorization URL. Optional query: `returnTo` (safe frontend return path). |
| GET | `/google/callback` | Public OAuth callback | Google redirects here with OAuth query parameters such as `code`, `state`, or `error`. |
| DELETE | `/google/disconnect` | Recruiter, Admin | Disconnect current user's Google account. |

The callback URI must match the URI configured in Google Cloud and `GOOGLE_REDIRECT_URI` in the backend environment. Google OAuth tokens are stored per user and encrypted by the backend model.

## 10. Interview feedback routes

Base path: `/api/feedback`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| POST | `/` | Recruiter, Admin | Submit interview evaluation. Body: `interviewId`, `ratings`, `comments`, optional `recommendation`, optional `finalDecision` (default `Pending`). |
| GET | `/interview/:interviewId` | Authenticated; access checked in controller | Get feedback for an interview. |
| GET | `/application/:applicationId` | Authenticated; access checked in controller | Get feedback for an application. |

Feedback requirements:
- `ratings` and non-empty `comments` are required.
- Rating keys and maxima depend on the interview stage.
- HR Interview requires recommendation: `Strong Hire`, `Hire`, `Hold`, or `No Hire`.
- Final Selected/Rejected decision is finalized only at HR Interview stage.

Rubric keys:
- Aptitude Evaluation: `quantitativeReasoning` (30), `logicalReasoning` (30), `verbalComprehension` (20), `dataInterpretation` (20).
- Technical Interview: `technicalKnowledge` (30), `problemSolving` (25), `practicalSkills` (25), `communication` (20).
- HR Interview: `culturalAlignment` (30), `ownershipAccountability` (25), `careerMotivation` (25), `communicationPresence` (20).

## 11. Notification routes

Base path: `/api/notifications`

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/` | Authenticated | List current user's notifications. |
| PATCH | `/read-all` | Authenticated | Mark all current user's notifications as read. |
| PATCH | `/:id/read` | Authenticated | Mark one current user's notification as read. |

Real-time event:
- Socket.IO event emitted by backend: `notification:new`.
- Socket connection authenticates with the JWT supplied in `socket.handshake.auth.token`.
- Authenticated socket joins room `user:<userId>`.

## 12. Analytics and reports routes

These routes are mounted at `/api` by `server.js`.

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/public/stats` | Public | Get public platform statistics. |
| POST | `/reports` | Authenticated | Create a platform report. |
| GET | `/analytics/recruiter` | Recruiter | Get recruiter dashboard analytics. |
| GET | `/analytics/candidate` | Candidate | Get candidate dashboard statistics. |

## 13. Admin routes

Base path: `/api/admin`

All routes below require authentication and the `admin` role at router level.

| Method | Endpoint | Access | Purpose / request data |
|---|---|---|---|
| GET | `/analytics` | Admin | Platform-wide analytics. |
| GET | `/users` | Admin | List/search users. Query: `page`, `limit`, `role`, `status`, `search`. |
| PATCH | `/users/:id/status` | Admin | Change user status. Body: `status` (`active`, `suspended`, or `deactivated`). Admin cannot modify own status; admin accounts are protected. |
| GET | `/companies` | Admin | List companies. Query: `verificationStatus`, `search`. |
| PATCH | `/companies/:id/verify` | Admin | Verify/reject company. Body: `verificationStatus`, optional `verificationNotes`. |
| GET | `/jobs` | Admin | List jobs. Query: `status`, `search`. |
| PATCH | `/jobs/:id/moderate` | Admin | Moderate job. Body: `status`, optional `moderationNotes`, optional `isFeatured`. |
| GET | `/reports` | Admin | List platform reports. |
| PATCH | `/reports/:id` | Admin | Update report status (see report controller for accepted status values and fields). |
| GET | `/logs` | Admin | Get activity logs. Query supports pagination (`page`, `limit`). |

## 14. Health endpoint and static uploads

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Backend health check; returns success, message, and timestamp. |
| GET | `/uploads/...` | Public static serving | Uploaded resumes, logos, and avatars are served from the configured upload root. Exact paths depend on storage configuration and generated file URLs. |

## 15. Route inventory by backend router

The following router modules are mounted in `BACKEND/server.js`:

| Router file | Mounted prefix |
|---|---|
| `routes/authRoutes.js` | `/api/auth` |
| `routes/profileRoutes.js` | `/api/profiles` |
| `routes/companyRoutes.js` | `/api/companies` |
| `routes/jobRoutes.js` | `/api/jobs` |
| `routes/savedJobRoutes.js` | `/api/saved-jobs` |
| `routes/applicationRoutes.js` | `/api/applications` |
| `routes/interviewRoutes.js` | `/api/interviews` |
| `routes/feedbackRoutes.js` | `/api/feedback` |
| `routes/notificationRoutes.js` | `/api/notifications` |
| `routes/adminRoutes.js` | `/api/admin` |
| `routes/calendarRoutes.js` | `/api/calendar` |
| `routes/analyticsRoutes.js` | `/api` |

## 16. Frontend API integration locations

Frontend service modules are located in `FRONTEND/src/services/`:

- `api.js` — shared Axios client/base configuration.
- `authService.js` — authentication/account requests.
- `profileService.js` — candidate profile/resume requests.
- `companyService.js` — company requests.
- `jobService.js` — job discovery, saved jobs, and recruiter job requests.
- `applicationService.js` — application requests.
- `interviewService.js` — interview requests.
- `calendarService.js` — Google Calendar connection requests.
- `feedbackService.js` — interview evaluation requests.
- `notificationService.js` — notification requests.
- `adminService.js` — admin requests.

## 17. Notes and verification boundaries

- This documentation reflects route declarations and controller fields in the repository. It does not invent undocumented endpoints.
- Where a controller accepts a broad object or where validation is delegated to a service/model, the request fields are described at the level visible in source rather than claiming a stricter schema.
- The browser routes in `FRONTEND/src/App.jsx` are not API endpoints and are intentionally not repeated as API routes.
- Exact response shapes may differ by endpoint; inspect the relevant controller for field-level response details.
- For production use, update the base URL, configure CORS and OAuth redirect URIs for the deployed domains, and keep secrets out of source control.
