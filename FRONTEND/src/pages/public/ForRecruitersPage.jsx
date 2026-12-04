import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';

const PREVIEW_STAGES = [
  {
    key: 'Applied',
    accent: '#6B7A8F',
    sampleTitle: 'Application Received & Skill Match Calculated',
    sampleDetail:
      'Candidate PDF resume attached automatically with transparent matched & missing skill tags.',
    meta: ['PDF Resume Ready', 'Skill Match %', 'Duplicate Guard'],
  },
  {
    key: 'Under Review',
    accent: '#2D6CDF',
    sampleTitle: 'Screening & Internal Recruiter Notes',
    sampleDetail:
      'Recruiters inspect candidate education, work history, and projects while logging private panel notes.',
    meta: ['Private Team Notes', 'Experience Filter', 'Skill Filter'],
  },
  {
    key: 'Shortlisted',
    accent: '#F7C331',
    sampleTitle: 'Shortlisted for Technical Evaluation',
    sampleDetail:
      'Status updates trigger instant Socket.IO and in-app notifications for the candidate.',
    meta: ['Socket.IO Alert', 'Status History Log', 'Feedback Field'],
  },
  {
    key: 'Interview',
    accent: '#F7882F',
    sampleTitle: 'Multi-Round Scheduling & 100-Point Rubric',
    sampleDetail:
      'Schedule Video, Phone, or In-Person rounds with downloadable .ics files and 100-point interviewer scorecards.',
    meta: ['.ICS & Google Calendar', '100-Pt Rubric', 'Reschedule / Cancel'],
  },
  {
    key: 'Selected',
    accent: '#1F8A58',
    sampleTitle: 'Final Decision & Offer Letter PDF Generation',
    sampleDetail:
      'Record salary, joining date, and offer terms to generate an official downloadable PDF offer letter.',
    meta: ['PDFKit Offer Letter', 'Selection Rate Analytics', 'Audit Trail'],
  },
];

export const ForRecruitersPage = () => {
  const [activePreviewStage, setActivePreviewStage] = useState('Interview');
  const selectedStageObj =
    PREVIEW_STAGES.find((s) => s.key === activePreviewStage) || PREVIEW_STAGES[3];

  return (
    <PublicLayout>
      {/* Editorial Hero + Interactive Product Preview */}
      <section className="hs-hero-editorial">
        <div className="hs-hero-orb-apricot" aria-hidden="true" />
        <div className="container position-relative hs-hero-content">
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-5">
              <span className="hs-kicker mb-3">FOR RECRUITERS &amp; HIRING TEAMS</span>
              <h1 className="mb-3">
                Structured Hiring From <span className="hs-text-accent">Intake</span> to Offer
              </h1>
              <p className="mb-4">
                Replace scattered spreadsheets with a dedicated ATS: publish roles, screen
                skill-matched resumes, run 100-point structured interviews, and generate signed
                offer PDFs.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/register?role=recruiter" className="hs-btn-primary">
                  Create Recruiter Account <ArrowRight size={17} />
                </Link>
                <Link to="/login" className="hs-btn-outline">
                  Sign In
                </Link>
              </div>
            </div>

            {/* Realistic HireSphere Recruiter Interface Preview */}
            <div className="col-lg-7">
              <div className="hs-card p-3 p-md-4 shadow-sm">
                <div className="row g-3">
                  <div className="col-md-4">
                    <div
                      className="rounded-4 p-3 h-100 text-white"
                      style={{ backgroundColor: 'var(--hs-blueberry-dark)' }}
                    >
                      <div className="fw-bold small mb-3 pb-2 border-bottom border-white border-opacity-10">
                        HireSphere Recruiter
                      </div>
                      <div className="d-flex flex-column gap-1 small">
                        <div className="px-2 py-1 rounded-2 opacity-75">Dashboard</div>
                        <div className="px-2 py-1 rounded-2 opacity-75">Company Profile</div>
                        <div className="px-2 py-1 rounded-2 opacity-75">Manage Jobs</div>
                        <div
                          className="px-2 py-1 rounded-2 fw-semibold"
                          style={{ backgroundColor: 'var(--hs-apricot)' }}
                        >
                          Candidate Pipeline
                        </div>
                        <div className="px-2 py-1 rounded-2 opacity-75">Interviews &amp; Reviews</div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-8">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold small">Interactive Pipeline Preview</span>
                      <span className="hs-status-badge hs-status-review">5 Stages</span>
                    </div>
                    <p className="small hs-text-muted mb-3">
                      Select any stage below to inspect the live HireSphere workflow:
                    </p>

                    <div className="d-flex flex-wrap gap-2 mb-3">
                      {PREVIEW_STAGES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setActivePreviewStage(st.key)}
                          className={`hs-filter-pill ${
                            activePreviewStage === st.key ? 'active' : ''
                          }`}
                        >
                          {st.key}
                        </button>
                      ))}
                    </div>

                    <div
                      className="hs-card-soft"
                      style={{ borderLeft: `4px solid ${selectedStageObj.accent}` }}
                    >
                      <div className="fw-bold small mb-1">{selectedStageObj.sampleTitle}</div>
                      <div className="small mb-3">{selectedStageObj.sampleDetail}</div>
                      <div className="d-flex flex-wrap gap-2 small">
                        {selectedStageObj.meta.map((tag) => (
                          <span key={tag} className="hs-meta-chip">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 100-Point Structured Rubric + Scoring Breakdown */}
      <section className="hs-section-pad hs-band-alt">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-center mb-5">
            <div className="col-lg-6">
              <span className="hs-kicker mb-2">EVALUATION &amp; SCORECARDS</span>
              <h2 className="mb-3">100-Point Structured Interview Rubrics</h2>
              <p className="mb-3">
                Standardize interviewer feedback across every round with weighted scoring criteria
                and clear hire/no-hire recommendations synced directly to application status.
              </p>
              <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
                <li className="d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} className="hs-text-accent" />
                  Technical Knowledge (30 pts) &amp; Problem Solving (25 pts)
                </li>
                <li className="d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} className="hs-text-accent" />
                  Communication (20 pts), Practical Skills (15 pts) &amp; Confidence (10 pts)
                </li>
                <li className="d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} className="hs-text-accent" />
                  Multi-interviewer feedback history &amp; final hiring decision sync
                </li>
              </ul>
            </div>
            <div className="col-lg-6">
              <div className="hs-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0 d-flex align-items-center gap-2">
                    <ClipboardCheck size={18} className="hs-text-accent" />
                    Rubric Weighting Preview
                  </h5>
                  <span className="hs-status-badge hs-status-selected">Total / 100</span>
                </div>
                {[
                  { label: 'Technical Knowledge', max: 30, pct: 30 },
                  { label: 'Problem Solving', max: 25, pct: 25 },
                  { label: 'Communication', max: 20, pct: 20 },
                  { label: 'Practical Skills', max: 15, pct: 15 },
                  { label: 'Confidence & Approach', max: 10, pct: 10 },
                ].map((row) => (
                  <div key={row.label} className="mb-2">
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{row.label}</span>
                      <span className="hs-text-muted">{row.max} marks</span>
                    </div>
                    <div className="hs-progress-track">
                      <div className="hs-progress-fill" style={{ width: `${row.pct * 3}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Core Supported Product Capabilities */}
          <div className="row g-4 pt-2">
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <Sparkles size={20} />
                </div>
                <h5>Skill Match &amp; Filtering</h5>
                <p className="small mb-0">
                  Filter applicants by required skills, experience years, and pipeline stage with
                  transparent matched vs. missing skill tags.
                </p>
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <CalendarClock size={20} />
                </div>
                <h5>Calendar &amp; Scheduling</h5>
                <p className="small mb-0">
                  Schedule, reschedule, or cancel rounds with .ics exports and Google Calendar
                  event links.
                </p>
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <BarChart3 size={20} />
                </div>
                <h5>MongoDB Funnel Analytics</h5>
                <p className="small mb-0">
                  Track stage conversion, job performance, and selection rates directly from MongoDB
                  aggregation pipelines.
                </p>
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <Award size={20} />
                </div>
                <h5>PDF Offer Letters</h5>
                <p className="small mb-0">
                  Issue compensation and joining details for selected candidates to generate
                  downloadable PDF offer letters.
                </p>
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <BellRing size={20} />
                </div>
                <h5>Real-Time Socket Updates</h5>
                <p className="small mb-0">
                  Candidates and recruiters receive live Socket.IO alerts whenever applications,
                  statuses, or interviews update.
                </p>
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <div className="hs-card h-100">
                <div className="hs-stat-icon mb-3">
                  <ShieldCheck size={20} />
                </div>
                <h5>Company Verification</h5>
                <p className="small mb-0">
                  Submit your employer profile and logo for admin verification so candidates trust
                  your active openings.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Slate #3A4859 CTA Band seamlessly transitioning into Footer */}
      <section className="hs-cta-band-recruiter">
        <div className="container">
          <div className="row g-4 align-items-center justify-content-between">
            <div className="col-lg-7">
              <span className="hs-kicker mb-3">START HIRING ON HIRESPHERE</span>
              <h2 className="text-white mb-2">Launch Your Verified Recruiter Workspace</h2>
              <p className="mb-0 hs-cta-recruiter-copy">
                Register your company, post roles, and manage structured interviews in one unified
                MERN Applicant Tracking System.
              </p>
            </div>
            <div className="col-lg-5">
              <div className="hs-cta-btn-pair">
                <Link
                  to="/register?role=recruiter"
                  className="hs-btn-primary hs-cta-btn-uniform"
                >
                  Create Recruiter Account
                </Link>
                <Link
                  to="/companies"
                  className="hs-btn-outline-light hs-cta-btn-uniform"
                >
                  <FileText size={16} /> Explore Companies
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default ForRecruitersPage;
