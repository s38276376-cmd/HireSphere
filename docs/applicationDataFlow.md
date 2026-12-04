# HireSphere — Application Data Flow

> **Source reviewed:** `BACKEND/server.js`, Express route files, controllers, services, Mongoose models, and `FRONTEND/src/App.jsx`.
>
> **Scope note:** this is a code-derived architecture/data-flow document, not a claim that every external integration has been live-tested. Runtime configuration values and credentials are intentionally not reproduced.

## 1. System overview

HireSphere is a MERN Applicant Tracking System (ATS):

- **Frontend:** React 18, Vite, React Router, Redux Toolkit, Axios, Bootstrap 5, Socket.IO client.
- **Backend:** Node.js, Express, Mongoose, JWT authentication, Multer uploads, Socket.IO.
- **Database:** MongoDB.
- **File handling:** configurable storage layer; uploaded files are served by Express under `/uploads`.
- **External integration:** Google OAuth 2.0 and Google Calendar API for recruiter-owned calendar events and Google Meet conferences.

```mermaid
flowchart LR
    U[Candidate / Recruiter / Admin] --> FE[React + Vite frontend]
    FE -->|Axios REST requests| API[Express API]
    FE <-->|Socket.IO notifications| WS[Socket.IO server]
    API --> AUTH[JWT auth + role middleware]
    AUTH --> C[Controllers]
    C --> S[Domain services]
    C --> DB[(MongoDB via Mongoose)]
    S --> DB
    S --> FILES[Resume / avatar / logo storage]
    API --> STATIC[/uploads static files]
    S <-->|OAuth + Calendar API| GOOGLE[Google services]
```

## 2. Application startup and request lifecycle

1. `FRONTEND/src/main.jsx` mounts the React application and Redux provider; `FRONTEND/src/App.jsx` configures browser routes.
2. On application startup, `App.jsx` checks the Redux auth token. If a token exists, it dispatches `fetchCurrentUser()` to restore the signed-in user.
3. `ProtectedRoute` guards candidate, recruiter, admin, and shared account routes by role.
4. Frontend service modules call the backend through the shared Axios API client in `FRONTEND/src/services/api.js`.
5. `BACKEND/server.js` loads environment variables, configures Express, CORS, JSON/urlencoded parsing, upload directories, static `/uploads`, REST routers, not-found handling, and centralized error handling.
6. The backend connects to MongoDB before listening on the configured port (default in the code: `5001`).
7. For protected HTTP requests, `authMiddleware` validates the JWT and role middleware checks permissions before the controller executes.
8. Controllers validate input, read/write Mongoose models, call services where needed, and return JSON responses. Most controller responses use a `{ success, message?, data? }` envelope.
9. The frontend updates local page state and/or Redux state from the API response.
10. Socket.IO authenticates using the JWT supplied in the socket handshake and places the socket in the `user:<userId>` room.

## 3. Authentication and account lifecycle

### Registration

- `POST /api/auth/register` accepts name, email, password, role and phone; recruiter registration additionally accepts company details.
- Public self-registration is restricted by the controller to `candidate` or `recruiter`; an unsupported role is assigned as `candidate`. Admin accounts are not created through public role selection.
- Passwords are hashed with `bcryptjs` before saving.
- Candidate registration creates/associates a candidate profile. Recruiter registration validates the email/company domain and creates the recruiter's company profile according to the controller flow.
- The backend returns an authentication result/token for subsequent protected requests.

### Login and session restoration

- `POST /api/auth/login` validates credentials and account status, then issues a JWT.
- The frontend stores/uses the returned token through its Redux/auth service flow and sends it on protected API requests.
- `GET /api/auth/me` validates the token and returns the current user plus role-specific context (recruiter company or candidate profile where applicable).
- On refresh, `App.jsx` dispatches `fetchCurrentUser()` when a token is present.

### Account recovery and lifecycle

- Forgot-password requests use `POST /api/auth/forgot-password`.
- Password reset is handled by `POST /api/auth/reset-password` or `POST /api/auth/reset-password/:token`.
- `POST /api/auth/reactivate` handles reactivation flow.
- Signed-in users can update account details, deactivate their own account, and upload an avatar through the account routes.
- Admins can change eligible user statuses. Deactivation/reactivation invokes account lifecycle side effects.

```mermaid
flowchart TD
    A[Register or Login] --> B[Auth controller validates input]
    B --> C[Hash / compare password]
    C --> D[(User document)]
    D --> E[JWT returned]
    E --> F[Frontend auth state]
    F --> G[Protected REST calls with JWT]
    G --> H[JWT protect middleware]
    H --> I[Current user + role authorization]
```

## 4. Candidate profile and resume data flow

1. Candidate opens profile pages protected by the `candidate` role.
2. `GET /api/profiles/me` loads or creates the candidate's `CandidateProfile`.
3. `PUT /api/profiles/me` updates profile fields such as headline, bio, phone, location, experience, skills, education, projects, certifications, achievements, and profile links.
4. Avatar upload uses multipart form data with field name `avatar` at `POST /api/profiles/me/avatar`.
5. Resume upload uses multipart form data with field name `resume` at `POST /api/profiles/me/resume`.
6. The uploaded resume is stored through the configured storage layer and its metadata is saved in `CandidateProfile.resume`.
7. Resume parsing uses `POST /api/profiles/me/parse-resume`. The parser extracts structured information from a PDF and returns a preview; it does not silently confirm extracted fields.
8. Candidate reviews and submits accepted extracted values to `POST /api/profiles/me/confirm-parsed`.
9. Recruiters/admins can retrieve an individual candidate profile through `GET /api/profiles/:userId`, subject to role authorization.

```mermaid
flowchart TD
    C[Candidate] --> P[Profile form]
    P -->|GET / PUT| PC[Profile controller]
    PC --> CP[(CandidateProfile)]
    C -->|avatar multipart| AV[Upload middleware]
    C -->|resume multipart| RU[Upload middleware]
    AV --> ST[Storage provider]
    RU --> ST
    RU --> RP[Resume parser]
    RP --> PREVIEW[Extracted preview]
    PREVIEW --> REVIEW[Candidate reviews fields]
    REVIEW -->|confirm-parsed| CP
```

## 5. Company registration, verification, and public profiles

- Recruiters register or update their company using `/api/companies` and `/api/companies/my`.
- A newly registered company is assigned `verificationStatus: pending`.
- Company registration notifies active administrators and writes an activity log.
- Admins review companies through `/api/admin/companies` and update verification through `/api/admin/companies/:id/verify`.
- Public company discovery uses `/api/companies`, `/api/companies/featured`, `/api/companies/featured/:slug`, and `/api/companies/:id`.
- Signed-in users can toggle following a company through `POST /api/companies/:id/follow`.
- Featured/curated company records and recruiter-owned registered companies are represented in the same Company model, with fields distinguishing curated/demo records and recruiter ownership.

## 6. Job discovery and posting

### Recruiter job creation

1. Recruiter must have a company record.
2. `POST /api/jobs` validates required job fields and creates a Job linked to both `Company` and recruiter `User`.
3. If the company is pending verification, a job intended to be active is set to `Pending Approval`; a Draft remains a Draft.
4. Admin job moderation is handled through `/api/admin/jobs` and `/api/admin/jobs/:id/moderate`.
5. Recruiters can list their jobs, edit, close, or delete them subject to ownership checks.

### Candidate/public job discovery

- `GET /api/jobs` supports search/filter/sort/pagination and optional authentication.
- When a candidate is authenticated, job results can include candidate-specific saved/applied state and skill-match information.
- `GET /api/jobs/recommended` is candidate-only and uses the candidate profile/skills to produce recommendations.
- `GET /api/jobs/:id` returns job detail and candidate-specific state when the requester is an authenticated candidate.

```mermaid
flowchart TD
    R[Recruiter] --> POST[POST /api/jobs]
    POST --> J[(Job)]
    CO[(Company)] --> CHECK{Company verification}
    CHECK -->|verified| ACTIVE[Active / Draft as requested]
    CHECK -->|pending| PENDING[Pending Approval]
    A[Admin] --> MOD[Moderate job]
    MOD --> J
    C[Candidate / visitor] --> SEARCH[GET /api/jobs]
    SEARCH --> J
    C --> REC[GET /api/jobs/recommended]
    REC --> PROFILE[(CandidateProfile skills)]
    REC --> J
```

## 7. Saved jobs and applications

### Saved jobs

- Candidate saves a job with `POST /api/saved-jobs` using `jobId`.
- `GET /api/saved-jobs` lists the candidate's saved jobs.
- `DELETE /api/saved-jobs/:jobId` removes a saved job.

### Application submission

1. Candidate submits `POST /api/applications` with `jobId`, optional `coverLetter`, and optionally a multipart resume file named `resume`.
2. Backend checks the job and prevents duplicate applications using the unique `(jobId, candidateId)` database index.
3. Resume data is taken from the uploaded file or the candidate's saved resume, according to the controller logic.
4. Backend calculates a transparent skill match using candidate skills and job required skills.
5. An Application is created with candidate, job, company, resume, initial status, match score, matched/missing skills, and status history.
6. Recruiter notification and activity logging are triggered.

### Application review and progression

- Candidates list their own applications through `GET /api/applications/my` and view details through `GET /api/applications/:id`.
- Recruiters see pipeline data through `GET /api/applications/recruiter/pipeline` or a job-specific list through `GET /api/applications/job/:jobId`.
- Recruiter/admin status changes use `PATCH /api/applications/:id/status`.
- Recruiters/admins can add private notes and issue offer details.
- Candidate withdrawal uses `PATCH /api/applications/:id/withdraw`. The configured withdrawable statuses are Applied, Under Review, Shortlisted, Aptitude Round, and Technical Round.
- Offer-letter PDF download is available through `GET /api/applications/:id/offer-letter`, subject to ownership/authorization.

### Application stages in this codebase

The authoritative backend stage list is in `BACKEND/config/applicationStages.js`:

1. Applied
2. Under Review
3. Shortlisted
4. Aptitude Round
5. Technical Round
6. Interview Scheduled
7. Selected

Terminal states: `Rejected`, `Withdrawn`.

The backend does not automatically advance applications between stages. Recruiter-settable statuses include the seven active stages plus Rejected. Withdrawal is limited to the five configured withdrawable stages.

```mermaid
flowchart TD
    C[Candidate] --> APPLY[Submit application]
    APPLY --> MATCH[Calculate skill match]
    MATCH --> APP[(Application + status history)]
    APP --> NOTIFY[Notify recruiter]
    APP --> PIPE[Recruiter pipeline]
    PIPE --> STATUS[Recruiter updates status]
    STATUS --> APP
    C --> WITHDRAW[Candidate withdrawal if stage allows]
    WITHDRAW --> APP
    STATUS --> OFFER[Offer details / PDF]
```

## 8. Interviews, evaluations, Google Calendar, and Google Meet

### Interview scheduling

- Recruiter/admin schedules an interview with `POST /api/interviews`.
- Required association is an Application; the controller populates the related job, company, and candidate and checks authorization/eligibility.
- The request supports stage/round, date, time, duration, interview type, location, interviewer details, notes, and an optional meetingLink field.
- Interview stages are defined in `BACKEND/config/interviewStages.js`: Aptitude Evaluation, Technical Interview, and HR Interview.
- The Interview document references Application, Job, Candidate User, Recruiter User, and optionally Interviewer User.

### Google OAuth connection

1. Recruiter/admin requests `GET /api/calendar/google/auth-url`.
2. Backend builds an OAuth URL with Calendar Events and user email scopes, offline access, consent prompt, and a signed state token containing the user ID and safe return path.
3. Google redirects to `GET /api/calendar/google/callback`.
4. Backend validates OAuth state, exchanges the authorization code, retrieves the Google account email, and stores encrypted access/refresh tokens in `GoogleOAuthToken`.
5. Token encryption uses AES-256-GCM. The key is derived from `GOOGLE_TOKEN_SECRET` (with fallback behavior present in the source).
6. `GET /api/calendar/google/status` reports the current user's connection state; `DELETE /api/calendar/google/disconnect` disconnects the account.
7. Calendar service refreshes access tokens when they are near expiry.

### Meet generation and interview lifecycle

- Google Calendar integration is implemented in `BACKEND/services/googleCalendarService.js`.
- Online interview types are Video and Technical Panel.
- The service creates or updates calendar events and requests conference data; the interview controller stores the Google event ID, conference request ID, calendar event URL, meeting URL, and meeting status.
- The controller validates Meet URLs against the `meet.google.com` hostname and expected meeting-code path; placeholder-like URLs are rejected.
- A recruiter/admin can regenerate a Meet link through `POST /api/interviews/:id/regenerate-meet`.
- Reschedule and cancel actions update interview state and associated calendar behavior according to controller/service logic.
- Candidate/recruiter interview lists are retrieved through `GET /api/interviews/my`; application-specific interview history is available through `GET /api/interviews/application/:applicationId`.
- Interview calendar export is available as an `.ics` file through `GET /api/interviews/:id/ics`.

### Evaluation and feedback

- Recruiter/admin submits feedback through `POST /api/feedback`.
- Each of the three interview stages has its own score rubric, with criteria validated against maximum scores.
- HR Interview feedback requires a recommendation (`Strong Hire`, `Hire`, `Hold`, or `No Hire`).
- Final Selected/Rejected application decisions are applied only on HR Interview feedback; earlier-stage decisions are normalized to Next Round by the controller.
- Feedback can be retrieved by interview or application, subject to access checks.

```mermaid
sequenceDiagram
    participant Recruiter
    participant Frontend
    participant API as Express API
    participant DB as MongoDB
    participant Google
    Recruiter->>Frontend: Connect Google Calendar
    Frontend->>API: GET auth-url
    API-->>Frontend: Google authorization URL
    Frontend->>Google: OAuth consent
    Google->>API: callback with code + state
    API->>Google: Exchange code / obtain tokens
    API->>DB: Store encrypted OAuth token record
    Recruiter->>Frontend: Schedule online interview
    Frontend->>API: POST /api/interviews
    API->>Google: Create Calendar event + conference request
    Google-->>API: Event / conference details
    API->>DB: Save Interview and meeting metadata
    API-->>Frontend: Interview data
    Frontend-->>Recruiter: Join Interview link
```

## 9. Notifications and real-time events

- Controllers/services create persistent Notification documents for events such as applications, company verification, interview scheduling/rescheduling, Meet-link updates, and application status changes.
- `notificationService.createNotification()` saves the notification and emits `notification:new` to the recipient's Socket.IO room `user:<userId>`.
- Socket.IO verifies the JWT from `socket.handshake.auth.token` and joins only the authenticated user's room.
- REST endpoints support listing notifications, marking one as read, and marking all as read.
- The frontend `SocketContext` is the real-time connection layer.

## 10. Admin data flow

Admin routes are protected at router level by `protect` and `authorizeRoles('admin')`.

Administrators can:
- View platform analytics.
- Search/list users and change eligible user account status.
- Review and verify/reject company registrations.
- List and moderate jobs.
- Review and update reports.
- Inspect activity logs.

Admin actions may update the corresponding User, Company, Job, or Report document, trigger account lifecycle side effects, create notifications, and write ActivityLog entries.

## 11. Main MongoDB entities and relationships

| Model | Purpose | Important relationships |
|---|---|---|
| `User` | Identity, role, account status, login data | Referenced by profiles, company recruiter, jobs, applications, interviews, tokens, notifications |
| `CandidateProfile` | Candidate professional profile and resume metadata | `userId` → User |
| `Company` | Recruiter company profile or curated company profile; verification and followers | `recruiterId` → User; `verifiedBy` → User |
| `Job` | Job listing and moderation/publication state | `companyId` → Company; `recruiterId` → User |
| `SavedJob` | Candidate saved-job relationship | `userId` → User; `jobId` → Job |
| `Application` | Candidate application, status history, match result, notes, offer details | `jobId` → Job; `candidateId` → User; `companyId` → Company |
| `Interview` | Interview schedule, stage, meeting and calendar metadata | Application, Job, Candidate, Recruiter, Interviewer |
| `InterviewFeedback` | Stage rubric results and hiring decision/recommendation | Interview, Application, Interviewer |
| `GoogleOAuthToken` | Encrypted Google OAuth token data | `userId` → User (one record per user) |
| `Notification` | Persistent user notification | `userId` → User |
| `ActivityLog` | Audit trail of platform actions | `userId` → User |
| `Report` | User-submitted platform report and admin resolution | See `Report` model for fields |

Key integrity rules visible in the schemas/controllers:
- One CandidateProfile per user (`userId` unique).
- One GoogleOAuthToken per user (`userId` unique).
- One application per candidate per job (unique compound index).
- Applications and interviews retain explicit references to their related records.
- Application and interview stage values are validated against central configuration files.

## 12. Frontend route groups

`FRONTEND/src/App.jsx` defines these page groups:

- **Public:** `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/featured/:slug`, `/companies/:id`, `/for-recruiters`, `/resources`, `/about`.
- **Authentication:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/reset-password/:token`.
- **Shared protected account:** `/account` for candidate, recruiter, and admin.
- **Candidate:** `/candidate/dashboard`, `/candidate/jobs`, `/candidate/jobs/:id`, `/candidate/profile`, `/candidate/saved-jobs`, `/candidate/applications`, `/candidate/applications/:id`, `/candidate/interviews`, `/candidate/notifications`.
- **Recruiter:** `/recruiter/dashboard`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`, `/recruiter/jobs/:jobId/applicants`, `/recruiter/pipeline`, `/recruiter/interviews`, `/recruiter/notifications`.
- **Admin:** `/admin/dashboard`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/reports`, `/admin/logs`.

These are browser routes, not backend API endpoints. Backend routes are documented separately in `apiDocumentation.md`.

## 13. Important implementation boundaries

- The frontend is not the source of truth for access control; backend `protect` and role authorization middleware enforce protected API access.
- Public job/company routes can be called without authentication where `optionalAuth` or no auth middleware is used.
- File uploads are multipart requests and pass through Multer middleware before controller logic.
- Resume parsing returns a reviewable extraction; candidate confirmation is a separate write operation.
- The seven application stages and three interview evaluation stages are different concepts and are defined separately.
- Google OAuth connection status is user-specific. A recruiter must connect their own Google account for calendar/Meet actions performed on their behalf.
- Real-time notification delivery supplements persisted notification records; REST remains available for retrieval/read state.
