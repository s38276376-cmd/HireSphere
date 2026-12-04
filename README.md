# HireSphere — Full-Stack MERN Applicant Tracking System (ATS)

HireSphere is a full-stack Applicant Tracking System built with MongoDB, Express.js, React (Vite), Node.js, Bootstrap 5, Redux Toolkit, and Socket.IO. It connects Candidates, Recruiters, and Administrators across discovery, company showcases, structured multi-stage hiring, real Google Calendar / Google Meet interview scheduling, and INR offer letter generation.

Live production application: [https://hiresphere.duckdns.org](https://hiresphere.duckdns.org)

## Key Features

- Role-Based Authentication & Account Security:
  - JWT authentication, `bcryptjs` password hashing, and role-based access control (`candidate`, `recruiter`, `admin`).
  - Employer registration with corporate work-email domain matching and automatic company profile creation in `pending` admin verification state.
  - Password reset flow (`POST /api/auth/forgot-password` and `POST /api/auth/reset-password/:token`) using the URL token parameter directly on the reset screen without an exposed token field.
  - Self-service account deactivation (`PATCH /api/auth/deactivate`) and direct reactivation (`POST /api/auth/reactivate`).
- Public Discovery & Featured Company Showcases:
  - Editorial homepage with verified employer trust banner and interactive job cards.
  - Server-side `/jobs` marketplace (and authenticated `/candidate/jobs` view) with multi-filters, facet counts, sorting, pagination, arrow-only horizontal job carousel, and interactive preview pane.
  - Uniform 3-column `/companies` directory featuring 7 curated technology companies (Porter, FinBox, Capillary Technologies, Pine Labs, Persistent Systems, ASM Technologies, Newgen Software Technologies) alongside verified employer profiles.
  - Rich `/companies/featured/:slug` and `/companies/:id` profile pages featuring Overview (legal entity, founding year, HQ, operating locations, business areas), Products & Services (structured cards detailing purpose, functionality, applications, and use cases), and Jobs (live active non-expired company openings rendered in `JobCard` tiles).
- Candidate Workspace:
  - Unified dashboard with welcome header, 4 KPI metrics, itemized Profile & Resume Readiness breakdown with missing-field actions, arrow-only Recommended For Your Skills carousel (`3/2/1` responsive cards across desktop/tablet/mobile), application progress bars, upcoming interviews with verified `Join Interview` links, saved jobs, and notifications.
  - Strict PDF resume upload (`<= 2 MB`) with automated structured extraction (`pdf-parse`) and review-before-save autofill.
  - 7-Stage Hiring Progress Tracker (`Applied` → `Under Review` → `Shortlisted` → `Aptitude Round` → `Technical Round` → `Interview Scheduled` → `Selected`, plus terminal outcomes `Rejected` and `Withdrawn`).
  - Candidate Application Withdrawal (`PATCH /api/applications/:id/withdraw`) permitted during `Applied`, `Under Review`, `Shortlisted`, `Aptitude Round`, and `Technical Round` with confirmation modal, optional reason, preserved history, recruiter notification, and automatic lock once `Interview Scheduled` or later is reached.
  - Transparent INR compensation display (`₹`) and downloadable PDF offer letters (`PDFKit`) for `Selected` candidates.
- Recruiter Workspace:
  - Full-width dashboard featuring a 7-stage hiring funnel, Google Calendar & Meet status bar, upcoming interviews, job performance table, and activity feed.
  - 7-Stage Kanban Board & Table View (`/recruiter/pipeline`) with job/status/skill/experience filters, resume preview, private internal recruiter notes, stage transitions, and INR offer issuance.
  - Sequential 3-Stage Interview Workflow (`Aptitude Evaluation` → `Technical Interview` → `HR Interview`) with 100-point stage-specific evaluation rubrics.
  - Real Google Calendar & Google Meet Integration:
    - Recruiter-owned OAuth 2.0 flow (`/api/calendar/google/auth-url`, `/api/calendar/google/callback`) requiring `https://www.googleapis.com/auth/calendar.events` permission and storing AES-256-GCM encrypted access/refresh tokens in `GoogleOAuthToken`.
    - Creates real Google Calendar events (`conferenceDataVersion=1`, unique `conferenceRequestId`), handles asynchronous `conferenceData` polling until `entryPoints` (`entryPointType === "video"`) resolves, validates real `https://meet.google.com/xxx-xxxx-xxx` URLs, updates existing events on reschedule without duplicates, and provides `POST /api/interviews/:id/regenerate-meet` for repairing missing/invalid conference links safely.
    - No manual or placeholder Meet URLs are constructed or displayed as joinable links.
- Admin Control Center:
  - Unified platform analytics across all 7 active stages + `Rejected`/`Withdrawn`, user governance (`active`/`suspended`/`deactivated`), company verification approvals, job moderation, report handling, and live activity logs.
- Real-Time Notifications: Socket.IO alerts scoped per authenticated user room.

---

## Project Structure

```text
skillstone/
├── BACKEND/
│   ├── config/         # db.js, storage.js, applicationStages.js, interviewStages.js, featuredCompanies.js
│   ├── controllers/    # Auth, CandidateProfile, Company, Job, SavedJob, Application, Interview,
│   │                   # GoogleCalendar, Feedback, Notification, Report, Admin, Analytics
│   ├── middleware/     # JWT authMiddleware, Multer uploadMiddleware, errorMiddleware
│   ├── models/         # User, CandidateProfile, Company, Job, SavedJob, Application,
│   │                   # Interview, InterviewFeedback, GoogleOAuthToken, Notification, Report, ActivityLog
│   ├── routes/         # Express REST routers including /api/calendar & /api/applications/:id/withdraw
│   ├── services/       # googleCalendarService, resumeParserService, matchingService,
│   │                   # offerLetterService, jobExpiryService, accountLifecycleService,
│   │                   # calendarService (.ics), notificationService, activityService
│   ├── tests/          # api.integration.test.js (Node test runner end-to-end suite)
│   ├── utils/          # seedData.js & validators
│   ├── .env.example
│   └── server.js
├── FRONTEND/
│   ├── src/
│   │   ├── assets/     # Logos, brand marks, company covers, hero illustrations
│   │   ├── components/ # RecommendedJobsCarousel, GoogleCalendarConnectionCard, JobCard,
│   │   │               # CompanyCover, CompanyLogo, StatusBadge, ConfirmModal, Navbar, Footer, etc.
│   │   ├── config/     # applicationStages.js, interviewStages.js, companyCatalogue.js
│   │   ├── context/    # SocketContext
│   │   ├── hooks/      # useDebounce
│   │   ├── layouts/    # PublicLayout, DashboardLayout
│   │   ├── pages/      # public/, auth/, candidate/, recruiter/, admin/
│   │   ├── redux/      # authSlice, notificationSlice, store
│   │   ├── routes/     # ProtectedRoute
│   │   ├── services/   # api, auth, profile, company, job, application, interview, calendar, feedback, admin
│   │   ├── styles/     # tokens.css, theme.css, layout.css, components.css (Bootstrap 5 + custom CSS)
│   │   └── utils/      # validators.js, formatters.js, meetingUtils.js
│   ├── .env.example
│   └── vite.config.js
├── docs/           # apiDocumentation.md & applicationDataFlow.md
├── .gitignore
└── README.md
```

---

## Setup & Installation

### 1. Configure Environment Variables

Backend (`BACKEND/.env`) — copy `BACKEND/.env.example`.

Development example:
```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<DB_USERNAME>:<DB_PASSWORD>@cluster0.bi7ndqk.mongodb.net/hireSphere?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
STORAGE_PROVIDER=local
MAX_FILE_SIZE_MB=5
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/calendar/google/callback
```

Frontend (`FRONTEND/.env`) — copy `FRONTEND/.env.example`.

Development example:
```env
VITE_API_BASE_URL=/api
VITE_SOCKET_URL=http://localhost:5001
VITE_FILE_BASE_URL=
```

Do not commit `.env` files or put secrets in frontend variables. Vite variables prefixed with `VITE_` are embedded into the browser build and are public.

### Production environment values

For the deployed application at [https://hiresphere.duckdns.org](https://hiresphere.duckdns.org), configure the production environment separately from the local development values.

Backend (`BACKEND/.env`):
```env
PORT=5001
NODE_ENV=production
CLIENT_URL=https://hiresphere.duckdns.org
GOOGLE_REDIRECT_URI=https://hiresphere.duckdns.org/api/calendar/google/callback
```

Keep the existing production values for `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `STORAGE_PROVIDER`, `MAX_FILE_SIZE_MB`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`; do not replace real credentials with placeholders. Confirm the backend CORS configuration accepts the production frontend origin.

Frontend (`FRONTEND/.env.production` or the environment used for the production build):
```env
VITE_API_BASE_URL=/api
VITE_SOCKET_URL=
VITE_FILE_BASE_URL=
```

The empty Socket.IO and file base URLs intentionally make the frontend use the current site origin and relative `/uploads/...` paths. The API remains same-origin at `/api`. Rebuild the frontend after changing any `VITE_` value:
```bash
cd FRONTEND
npm run build
```

The deployed Nginx configuration serves `FRONTEND/dist` and reverse-proxies `/api/`, `/uploads/`, and `/socket.io/` to the backend on `127.0.0.1:5001`.

### 2. Install Dependencies

```bash
cd BACKEND && npm install
cd ../FRONTEND && npm install
```

### 3. Google Cloud OAuth Setup (Required for Real Google Meet Links)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Under APIs & Services → Library, enable Google Calendar API.
3. Configure APIs & Services → OAuth consent screen:
   - Add scopes `https://www.googleapis.com/auth/calendar.events` and `https://www.googleapis.com/auth/userinfo.email`.
   - Add recruiter test email accounts under Test users while in Testing mode.
4. Under APIs & Services → Credentials, create an OAuth client ID (Web application) with Authorized redirect URI matching `GOOGLE_REDIRECT_URI` (e.g., `http://localhost:5001/api/calendar/google/callback`).
5. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` to `BACKEND/.env` and restart the backend server.
6. In Recruiter → Interviews & Reviews, click Connect Google Calendar and ensure the Google Calendar events permission checkbox is ticked during sign-in.

### 4. Seed Initial Demo Data (Optional)

```bash
cd BACKEND
npm run seed
```

Seeded sample credentials (default password: `Password@123`):
- Admin: `admin@hiresphere.com`
- Recruiter: `recruiter@demo.hiresphere.com`
- Candidate: `simran@hiresphere.com`

### 5. Run Development Servers

```bash
# Terminal 1 — Backend
cd BACKEND
npm run dev

# Terminal 2 — Frontend
cd FRONTEND
npm run dev
```

Open `http://localhost:5173` in your browser.

### 6. Run Tests & Production Build

```bash
# Backend integration tests (uses isolated hiresphere_integration_test database)
npm --prefix BACKEND test

# Frontend Vite production build
npm --prefix FRONTEND run build
```

---

## Production Deployment

### Live application

Production URL: [https://hiresphere.duckdns.org](https://hiresphere.duckdns.org)

HireSphere is deployed on an Ubuntu AWS EC2 instance. DuckDNS maps `hiresphere.duckdns.org` to the EC2 public IPv4 address. Nginx serves the Vite production build and reverse-proxies backend traffic to the Node.js/Express application on port `5001`.

### Production request routing

| Public path | Destination |
|---|---|
| `/` and frontend routes | `/var/www/hiresphere/FRONTEND/dist` |
| `/api/` | `http://127.0.0.1:5001/api/` |
| `/uploads/` | `http://127.0.0.1:5001/uploads/` |
| `/socket.io/` | `http://127.0.0.1:5001/socket.io/` |

The Nginx frontend route uses `try_files` with `/index.html` fallback so React client-side routes can load directly. Socket.IO is proxied with WebSocket upgrade headers and extended read/send timeouts.

### Deployment prerequisites and network access

- An Ubuntu EC2 instance with the backend running on port `5001`.
- A production frontend build generated with `npm run build` in `FRONTEND`.
- DuckDNS A record `hiresphere.duckdns.org` pointing to the instance's current public IPv4 address.
- EC2 security group inbound rules:
  - TCP `22` (SSH), restricted to the administrator's IP address.
  - TCP `80` (HTTP), open to the internet for HTTP access and certificate validation.
  - TCP `443` (HTTPS), open to the internet for secure application access.
- Keep the Node.js backend port `5001` private; it should be reached through Nginx on the instance rather than exposed publicly.

### Nginx and HTTPS

Nginx is configured with the site file `/etc/nginx/sites-available/hiresphere`, enabled through `/etc/nginx/sites-enabled/hiresphere`. Its document root is `/var/www/hiresphere/FRONTEND/dist`.

The site uses a Let's Encrypt TLS certificate managed by Certbot. Certificate files are maintained under:
- Full chain: `/etc/letsencrypt/live/hiresphere.duckdns.org/fullchain.pem`
- Private key: `/etc/letsencrypt/live/hiresphere.duckdns.org/privkey.pem`

Certbot configures scheduled automatic renewal. Useful maintenance commands:
```bash
# Validate Nginx configuration
sudo nginx -t

# Reload Nginx after a valid configuration change
sudo systemctl reload nginx

# Check certificate renewal configuration
sudo certbot renew --dry-run
```

### Production Google OAuth configuration

In the Google Cloud OAuth 2.0 Web client, configure:
- Authorized JavaScript origin: `https://hiresphere.duckdns.org`
- Authorized redirect URI: `https://hiresphere.duckdns.org/api/calendar/google/callback`

The `GOOGLE_REDIRECT_URI` value in the backend production environment must exactly match the authorized redirect URI in Google Cloud Console. After changing backend environment variables, restart the backend process. If the Google OAuth consent screen remains in Testing mode, only configured test users can authorize the application, and refresh-token availability may be subject to Google's testing-mode limits.

### Deployment verification checklist

After deployment or configuration changes, verify:
```bash
# Frontend / HTTPS response
curl -I https://hiresphere.duckdns.org

# HTTP should redirect to HTTPS
curl -I http://hiresphere.duckdns.org

# Socket.IO polling handshake (should return a Socket.IO response)
curl -i "https://hiresphere.duckdns.org/socket.io/?EIO=4&transport=polling"

# Nginx configuration
sudo nginx -t
```

Do not publish `.env` files, database credentials, JWT secrets, OAuth client secrets, private keys, or access tokens in the repository or documentation.

---

## Core REST API Endpoints

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token`, `PATCH /api/auth/deactivate`, `POST /api/auth/reactivate`
- Profiles: `GET /api/profiles/me`, `PUT /api/profiles/me`, `POST /api/profiles/me/resume`, `POST /api/profiles/me/parse-resume`, `POST /api/profiles/me/confirm-parsed`, `POST /api/profiles/me/avatar`
- Companies: `GET /api/companies`, `GET /api/companies/featured`, `GET /api/companies/featured/:slug`, `GET /api/companies/my`, `POST /api/companies`, `PUT /api/companies/my`, `GET /api/companies/:id`, `POST /api/companies/:id/follow`
- Jobs & Saved Jobs: `GET /api/jobs`, `GET /api/jobs/recommended`, `GET /api/jobs/:id`, `POST /api/jobs`, `PUT /api/jobs/:id`, `PATCH /api/jobs/:id/close`, `DELETE /api/jobs/:id`, `GET /api/saved-jobs`, `POST /api/saved-jobs`, `DELETE /api/saved-jobs/:jobId`
- Applications: `POST /api/applications`, `GET /api/applications/my`, `GET /api/applications/recruiter/pipeline`, `GET /api/applications/job/:jobId`, `GET /api/applications/:id`, `PATCH /api/applications/:id/status`, `PATCH /api/applications/:id/withdraw`, `POST /api/applications/:id/notes`, `POST /api/applications/:id/offer`, `GET /api/applications/:id/offer-letter`
- Google Calendar OAuth & Meet: `GET /api/calendar/google/status`, `GET /api/calendar/google/auth-url`, `GET /api/calendar/google/callback`, `DELETE /api/calendar/google/disconnect`
- Interviews & Scorecards: `POST /api/interviews`, `GET /api/interviews/my`, `GET /api/interviews/application/:applicationId`, `PATCH /api/interviews/:id/reschedule`, `POST /api/interviews/:id/regenerate-meet`, `PATCH /api/interviews/:id/cancel`, `GET /api/interviews/:id/ics`, `POST /api/feedback`, `GET /api/feedback/interview/:interviewId`, `GET /api/feedback/application/:applicationId`
- Notifications & Admin: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `GET /api/admin/analytics`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/companies`, `PATCH /api/admin/companies/:id/verify`, `GET /api/admin/jobs`, `PATCH /api/admin/jobs/:id/moderate`, `GET /api/admin/reports`, `PATCH /api/admin/reports/:id`, `GET /api/admin/logs`
