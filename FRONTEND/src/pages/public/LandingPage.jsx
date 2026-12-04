import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Globe,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import FeatureMarquee from '../../components/FeatureMarquee';
import AnimatedNumber from '../../components/AnimatedNumber';
import JobCard from '../../components/JobCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import CompanyLogo from '../../components/CompanyLogo';
import CompanyCover from '../../components/CompanyCover';
import heroArchitecture from '../../assets/hero-architecture.png';
import portraitCandidate from '../../assets/portrait-candidate.jpg';
import portraitRecruiter from '../../assets/portrait-recruiter.jpg';
import { COMPANY_CATALOGUE } from '../../config/companyCatalogue';
import { jobService } from '../../services/jobService';
import { companyService } from '../../services/companyService';
import { adminService } from '../../services/adminService';
import { useScrollReveal } from '../../hooks/useScrollReveal';

const RevealBlock = ({ children, className = '' }) => {
  const { ref, visible } = useScrollReveal(0.1);
  return (
    <div ref={ref} className={`hs-reveal ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

export const LandingPage = () => {
  const navigate = useNavigate();
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [registeredCompanies, setRegisteredCompanies] = useState([]);
  const [stats, setStats] = useState({
    activeJobs: 0,
    verifiedCompanies: 0,
    totalCandidates: 0,
    totalApplications: 0,
    totalInterviews: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [jobsRes, companiesRes, statsRes] = await Promise.all([
          jobService.listJobs({ limit: 4, sort: 'recent' }),
          companyService.listCompanies({ verifiedOnly: 'true' }),
          adminService.getPublicStats().catch(() => ({ data: null })),
        ]);
        setFeaturedJobs(jobsRes.data?.jobs || []);
        setRegisteredCompanies((companiesRes.data?.companies || []).slice(0, 3));
        if (statsRes?.data) {
          setStats(statsRes.data);
        } else {
          setStats((prev) => ({
            ...prev,
            activeJobs: jobsRes.data?.pagination?.total || 0,
            verifiedCompanies: (companiesRes.data?.companies || []).length,
          }));
        }
      } catch (_err) {
        // Gracefully handle offline/empty state
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const leadCompany = COMPANY_CATALOGUE[0];
  const secondaryCompanies = COMPANY_CATALOGUE.slice(1);

  return (
    <PublicLayout>
      {/* Full-Bleed Editorial Hero */}
      <section className="hs-hero-editorial">
        <div className="hs-hero-orb-apricot" aria-hidden="true" />
        <div className="hs-hero-orb-citrus" aria-hidden="true" />

        <div className="container hs-hero-content">
          <div className="row align-items-center">
            <div className="col-lg-6 col-xl-6">
              <span className="hs-kicker mb-3">MODERN APPLICANT TRACKING SYSTEM</span>
              <h1 className="mb-3">
                Hiring Built Around <span className="hs-text-accent">Clarity</span> &amp; Real
                Talent.
              </h1>
              <p className="fs-6 mb-4" style={{ maxWidth: '520px', lineHeight: '25px' }}>
                HireSphere connects ambitious professionals with verified employers through
                transparent skill matching, structured interview scorecards, and real-time
                application tracking.
              </p>

              <div className="d-flex flex-wrap gap-3 mb-4 pb-2">
                <Link to="/jobs" className="hs-btn-primary">
                  Find Jobs
                  <ArrowRight size={17} />
                </Link>
                <Link to="/register?role=recruiter" className="hs-btn-outline">
                  Hire Talent
                </Link>
              </div>

              {/* Live Backend Trust Statistics */}
              <div className="row g-3 pt-2">
                <div className="col-6 col-sm-5">
                  <div className="hs-hero-stat-block">
                    <div className="hs-hero-stat-icon">
                      <Briefcase size={20} />
                    </div>
                    <div>
                      <div className="hs-hero-stat-value">
                        <AnimatedNumber value={stats.activeJobs} />
                      </div>
                      <div className="hs-hero-stat-label">Active Open Roles</div>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-sm-5">
                  <div className="hs-hero-stat-block">
                    <div className="hs-hero-stat-icon">
                      <Building2 size={20} />
                    </div>
                    <div>
                      <div className="hs-hero-stat-value">
                        <AnimatedNumber value={COMPANY_CATALOGUE.length} />
                      </div>
                      <div className="hs-hero-stat-label">Featured Companies</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Bleed Architectural Background */}
        <div className="hs-hero-bg-layer" aria-hidden="true">
          <img
            src={heroArchitecture}
            alt="Modern curved office architecture"
            className="hs-hero-bg-img"
          />
        </div>
      </section>

      {/* Seamless Infinite Feature Marquee */}
      <FeatureMarquee />

      {/* Dual-Persona Asymmetrical Journey Section */}
      <section className="hs-section-pad">
        <div className="container">
          <RevealBlock>
            <div className="row g-4 align-items-end mb-5">
              <div className="col-lg-6">
                <span className="hs-kicker mb-2">YOUR JOURNEY ON HIRESPHERE</span>
                <h2 className="mb-0">A Streamlined Hiring Experience for Everyone</h2>
              </div>
              <div className="col-lg-5 offset-lg-1">
                <p className="mb-0">
                  Purpose-built workspaces uniting candidates, hiring teams, and platform
                  administrators — from discovery to signed offer PDF.
                </p>
              </div>
            </div>

            <div className="row g-4">
              <div className="col-lg-6">
                <div className="hs-persona-card p-4 p-md-5 h-100">
                  <div className="row g-4 align-items-center h-100">
                    <div className="col-sm-7 d-flex flex-column justify-content-between h-100">
                      <div>
                        <div className="hs-stat-icon mb-3">
                          <Users size={20} />
                        </div>
                        <h3 className="mb-2">For Candidates</h3>
                        <p className="small mb-4">
                          Autofill your entire profile from a PDF resume, inspect transparent skill
                          matches, save roles, and follow a live 5-stage progress tracker.
                        </p>
                      </div>
                      <Link to="/register?role=candidate" className="fw-bold small">
                        Start as Candidate <ArrowRight size={14} />
                      </Link>
                    </div>
                    <div className="col-sm-5">
                      <img
                        src={portraitCandidate}
                        alt="Candidate exploring career opportunities"
                        className="hs-persona-portrait"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="hs-persona-card p-4 p-md-5 h-100">
                  <div className="row g-4 align-items-center h-100">
                    <div className="col-sm-7 d-flex flex-column justify-content-between h-100">
                      <div>
                        <div className="hs-stat-icon mb-3">
                          <Briefcase size={20} />
                        </div>
                        <h3 className="mb-2">For Recruiters</h3>
                        <p className="small mb-4">
                          Publish roles, filter candidates by skills and experience, run 100-point
                          structured interviews, and issue official PDF offer letters.
                        </p>
                      </div>
                      <Link to="/register?role=recruiter" className="fw-bold small">
                        Start Hiring <ArrowRight size={14} />
                      </Link>
                    </div>
                    <div className="col-sm-5">
                      <img
                        src={portraitRecruiter}
                        alt="Recruiter reviewing candidate pipeline"
                        className="hs-persona-portrait"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Verified Companies Trust Announcement */}
            <div
              className="hs-trust-banner mt-4"
              role="region"
              aria-label="Verified companies assurance"
            >
              <div className="hs-trust-banner-lead">
                <div className="hs-trust-banner-icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </div>

                <div className="hs-trust-banner-copy">
                  <h5 className="hs-trust-banner-title">
                    Verified Companies. More Confident Applications.
                  </h5>
                  <p className="hs-trust-banner-desc mb-0">
                    Every employer is reviewed and verified before their job listings go live on
                    HireSphere, helping candidates discover authentic opportunities and apply with
                    confidence.
                  </p>
                </div>
              </div>

              <div className="hs-trust-banner-action">
                <Link to="/companies" className="hs-btn-outline hs-btn-sm hs-trust-banner-cta">
                  Explore Verified Companies <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Featured Opportunities (Live MongoDB Job Postings) */}
      <section className="hs-section-pad hs-band-alt">
        <div className="container">
          <RevealBlock>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
              <div>
                <span className="hs-kicker mb-2">FEATURED OPPORTUNITIES</span>
                <h2 className="mb-0">Latest Open Positions</h2>
              </div>
              <Link to="/jobs" className="fw-bold small d-inline-flex align-items-center gap-1">
                Explore All Jobs <ArrowRight size={15} />
              </Link>
            </div>

            {loading ? (
              <LoadingSpinner message="Loading live roles..." />
            ) : featuredJobs.length === 0 ? (
              <div className="hs-card text-center py-5">
                <h4 className="mb-2">No active job postings yet</h4>
                <p className="hs-text-muted mb-3">
                  Recruiters can register their company and publish openings in minutes.
                </p>
                <Link to="/register?role=recruiter" className="hs-btn-primary hs-btn-sm">
                  Post the First Job
                </Link>
              </div>
            ) : (
              <div className="row g-3">
                {featuredJobs.map((job) => (
                  <div key={job._id} className="col-lg-6">
                    <JobCard job={job} cardLinkTo={`/jobs/${job._id}`} />
                  </div>
                ))}
              </div>
            )}
          </RevealBlock>
        </div>
      </section>

      {/* Curated Featured Company Profiles Showcase (Asymmetric Editorial Layout) */}
      <section className="hs-section-pad">
        <div className="container">
          <RevealBlock>
            <div className="row g-4 align-items-end mb-4">
              <div className="col-lg-7">
                <span className="hs-kicker mb-2">INDUSTRY SPOTLIGHT</span>
                <h2 className="mb-1">Featured Company Profiles</h2>
                <p className="mb-0">
                  Researched public profiles of seven Indian technology leaders across logistics,
                  embedded finance, loyalty SaaS, payments, digital engineering, R&amp;D, and workflow automation.
                </p>
              </div>
              <div className="col-lg-5 text-lg-end">
                <Link to="/companies" className="hs-btn-outline hs-btn-sm">
                  View Full Directory <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Asymmetric Showcase: 1 Lead Spotlight + 3 Complementary Cards */}
            <div className="hs-card p-0 overflow-hidden mb-4">
              <div className="row g-0 align-items-stretch">
                <div className="col-lg-6">
                  <CompanyCover company={leadCompany} aspect="card" className="h-100 border-0" />
                </div>
                <div className="col-lg-6 p-4 p-md-5 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                      <CompanyLogo company={leadCompany} size="lg" />
                      <span className="hs-brand-badge">Featured Profile</span>
                    </div>
                    <h3 className="mb-1">{leadCompany.name}</h3>
                    <div className="small hs-text-muted fw-semibold mb-3">
                      {leadCompany.industry} • {leadCompany.location}
                    </div>
                    <p className="mb-3">{leadCompany.description}</p>
                    <div className="d-flex flex-wrap gap-2 mb-4">
                      {leadCompany.products.map((prod) => (
                        <span key={prod} className="hs-skill-chip">
                          {prod}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <Link
                      to={`/companies/featured/${leadCompany.slug}`}
                      className="hs-btn-primary hs-btn-sm"
                    >
                      Explore Profile <ArrowRight size={14} />
                    </Link>
                    <a
                      href={leadCompany.careersUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hs-btn-outline hs-btn-sm"
                    >
                      Official Careers <ArrowUpRight size={14} />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="row g-3 mb-5">
              {secondaryCompanies.map((comp) => (
                <div key={comp.slug} className="col-md-6 col-lg-4">
                  <article
                    className="hs-card hs-card-interactive hs-job-card-company-link p-0 overflow-hidden h-100 d-flex flex-column"
                    role="link"
                    tabIndex={0}
                    aria-label={`View ${comp.name} company profile`}
                    onClick={() => navigate(`/companies/featured/${comp.slug}`)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/companies/featured/${comp.slug}`);
                      }
                    }}
                  >
                    <CompanyCover company={comp} aspect="card" />
                    <div className="p-4 d-flex flex-column justify-content-between flex-grow-1">
                      <div>
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                          <CompanyLogo company={comp} size="md" />
                          <span className="hs-brand-badge">Featured</span>
                        </div>
                        <h4 className="mb-1">{comp.name}</h4>
                        <div className="small hs-text-muted fw-semibold mb-2">
                          {comp.industry}
                        </div>
                        <p className="small mb-3">{comp.description}</p>
                      </div>
                      <div className="pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                        <span className="hs-text-muted d-inline-flex align-items-center gap-1">
                          <MapPin size={13} /> {comp.location}
                        </span>
                        <a
                          href={comp.website}
                          target="_blank"
                          rel="noreferrer"
                          className="fw-semibold d-inline-flex align-items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Globe size={13} /> Website
                        </a>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>

            {/* Live Platform Numbers + Registered HireSphere Employers Strip */}
            <div className="row g-4 align-items-center pt-3 hs-editorial-rule">
              <div className="col-lg-5">
                <span className="hs-kicker mb-2">LIVE PLATFORM ACTIVITY</span>
                <h3 className="mb-2">Backed by Real Database Metrics</h3>
                <p className="small mb-0">
                  Every number reflects live records in MongoDB alongside{' '}
                  {registeredCompanies.length > 0
                    ? `${registeredCompanies.length} registered demonstration/employer workspaces.`
                    : 'registered employer workspaces.'}
                </p>
              </div>
              <div className="col-lg-7">
                <div className="row g-3">
                  <div className="col-6 col-sm-3">
                    <div className="hs-stat-card text-center">
                      <div className="hs-stat-value">
                        <AnimatedNumber value={stats.activeJobs} />
                      </div>
                      <div className="hs-stat-label">Open Roles</div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div className="hs-stat-card text-center">
                      <div className="hs-stat-value">
                        <AnimatedNumber value={stats.verifiedCompanies} />
                      </div>
                      <div className="hs-stat-label">Employers</div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div className="hs-stat-card text-center">
                      <div className="hs-stat-value">
                        <AnimatedNumber value={stats.totalCandidates} />
                      </div>
                      <div className="hs-stat-label">Candidates</div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div className="hs-stat-card text-center">
                      <div className="hs-stat-value">
                        <AnimatedNumber value={stats.totalApplications} />
                      </div>
                      <div className="hs-stat-label">Applications</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Full-Width Dark Navy CTA Section */}
      <section className="hs-cta-band hs-cta-band-slate">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <div className="d-inline-flex align-items-center gap-2 text-warning small fw-bold mb-2">
                <Sparkles size={15} /> START YOUR NEXT CHAPTER
              </div>
              <h2 className="text-white mb-2">
                Ready for Transparent Hiring Without the Guesswork?
              </h2>
              <p className="mb-0" style={{ color: '#DCC7AA' }}>
                Create a candidate profile with PDF resume autofill or register your employer
                workspace today.
              </p>
            </div>
            <div className="col-lg-4 text-lg-end">
              <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                <Link to="/register" className="hs-btn-primary">
                  Get Started Free
                </Link>
                <Link to="/jobs" className="hs-btn-outline-light">
                  Browse Jobs
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default LandingPage;
