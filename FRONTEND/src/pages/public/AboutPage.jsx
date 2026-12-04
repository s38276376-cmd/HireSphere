import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import AnimatedNumber from '../../components/AnimatedNumber';
import heroArchitecture from '../../assets/hero-architecture.png';
import { adminService } from '../../services/adminService';

const LIFECYCLE_STEPS = [
  {
    num: '01',
    title: 'Verified Job Discovery',
    desc: 'Registered employers undergo admin verification and roles publish clear salary bands, deadlines, and required skills.',
  },
  {
    num: '02',
    title: 'PDF Resume Autofill',
    desc: 'Candidates upload a single PDF resume to extract education, skills, work history, projects, certifications, and links with full edit review.',
  },
  {
    num: '03',
    title: 'Transparent Skill Matching',
    desc: 'HireSphere compares candidate skills against job requirements openly—showing exact matched and missing skills without black-box scoring.',
  },
  {
    num: '04',
    title: '100-Point Structured Interviews',
    desc: 'Recruiters schedule rounds with .ics & Google Calendar exports and score candidates across a consistent 100-point rubric.',
  },
  {
    num: '05',
    title: 'Offer & Real-Time Updates',
    desc: 'Socket.IO alerts notify candidates at every stage transition, culminating in downloadable official PDF offer letters.',
  },
];

export const AboutPage = () => {
  const [stats, setStats] = useState({
    activeJobs: 0,
    verifiedCompanies: 0,
    totalCandidates: 0,
    totalApplications: 0,
    totalInterviews: 0,
  });

  useEffect(() => {
    adminService
      .getPublicStats()
      .then((res) => {
        if (res?.data) setStats(res.data);
      })
      .catch(() => {});
  }, []);

  return (
    <PublicLayout>
      {/* Editorial Brand Manifesto Hero — matches Index hero composition */}
      <section className="hs-hero-editorial hs-hero-editorial-about">
        <div className="hs-hero-orb-apricot" aria-hidden="true" />
        <div className="hs-hero-orb-citrus" aria-hidden="true" />

        <div className="container hs-hero-content">
          <div className="row align-items-center">
            <div className="col-md-7 col-lg-6">
              <span className="hs-kicker mb-3">ABOUT HIRESPHERE</span>
              <h1 className="mb-3">
                Built to Replace <span className="hs-text-accent">Black-Box</span> Hiring With
                Clarity
              </h1>
              <p className="fs-6 mb-0" style={{ maxWidth: '540px', lineHeight: '25px' }}>
                HireSphere is a full-stack MERN Applicant Tracking System designed around one belief:
                both candidates and hiring teams deserve transparent status tracking, objective
                evaluation rubrics, and verified company profiles.
              </p>
            </div>
          </div>
        </div>

        {/* Integrated Full-Bleed Architectural Background */}
        <div className="hs-hero-bg-layer hs-hero-bg-layer-about" aria-hidden="true">
          <img
            src={heroArchitecture}
            alt="HireSphere architectural inspiration"
            className="hs-hero-bg-img hs-hero-bg-img-about"
          />
        </div>
      </section>

      {/* Asymmetrical Purpose + Live Platform Numbers */}
      <section className="hs-section-pad hs-band-alt">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-6">
              <span className="hs-kicker mb-2">PURPOSE &amp; MISSION</span>
              <h2 className="mb-3">Why We Designed HireSphere Differently</h2>
              <p className="mb-3">
                Traditional job boards stop at the submit button, leaving candidates guessing for
                weeks while recruiters juggle fragmented resumes and email threads.
              </p>
              <p className="mb-4">
                HireSphere unifies discovery, PDF resume parsing, skill matching, Kanban pipeline
                review, interview scheduling, and offer letter generation on a single MongoDB,
                Express, React, and Node.js architecture.
              </p>
              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} className="hs-text-accent" />
                  Live MongoDB queries across every public listing and dashboard metric
                </div>
                <div className="d-flex align-items-center gap-2">
                  <CheckCircle2 size={16} className="hs-text-accent" />
                  Role-enforced API security for Candidates, Recruiters, and Admins
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="row g-3">
                <div className="col-6">
                  <div className="hs-stat-card">
                    <div className="hs-stat-value">
                      <AnimatedNumber value={stats.activeJobs} />
                    </div>
                    <div className="hs-stat-label">Active Job Postings</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hs-stat-card">
                    <div className="hs-stat-value">
                      <AnimatedNumber value={stats.verifiedCompanies} />
                    </div>
                    <div className="hs-stat-label">Verified Employers</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hs-stat-card">
                    <div className="hs-stat-value">
                      <AnimatedNumber value={stats.totalCandidates} />
                    </div>
                    <div className="hs-stat-label">Registered Candidates</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hs-stat-card">
                    <div className="hs-stat-value">
                      <AnimatedNumber value={stats.totalApplications} />
                    </div>
                    <div className="hs-stat-label">Applications Tracked</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Structured Hiring Lifecycle */}
      <section className="hs-section-pad">
        <div className="container">
          <div className="mb-5">
            <span className="hs-kicker mb-2">STRUCTURED LIFECYCLE</span>
            <h2>Five Connected Stages From Discovery to Offer</h2>
          </div>

          <div className="row g-4">
            {LIFECYCLE_STEPS.map((step) => (
              <div key={step.num} className="col-md-6 col-lg-4">
                <div className="hs-card h-100">
                  <div className="fs-3 fw-bold hs-text-accent mb-2">{step.num}</div>
                  <h4 className="mb-2">{step.title}</h4>
                  <p className="small mb-0">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full-Width Dark Navy CTA Section (NOT a floating card) */}
      <section className="hs-cta-band hs-cta-band-slate">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <h2 className="text-white mb-2">Experience HireSphere End-to-End</h2>
              <p className="mb-0" style={{ color: '#DCC7AA' }}>
                Explore open roles, test PDF resume autofill, or register your company today.
              </p>
            </div>
            <div className="col-lg-4 text-lg-end">
              <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                <Link to="/jobs" className="hs-btn-primary">
                  Browse Jobs <ArrowRight size={16} />
                </Link>
                <Link to="/register" className="hs-btn-outline-light">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AboutPage;
