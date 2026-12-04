import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import heroArchitecture from '../../assets/hero-architecture.png';
import porterCover from '../../assets/companies/covers/porter-official.webp';
import finboxCover from '../../assets/companies/covers/finbox-cover.jpg';
import capillaryCover from '../../assets/companies/covers/capillary-cover.jpg';

const ARTICLES = [
  {
    id: 'resume-ats',
    category: 'Resume Craft',
    readTime: '5 min read',
    featured: true,
    image: heroArchitecture,
    title: 'Structuring Technical Resumes for Accurate PDF Parsing & Autofill',
    summary:
      'Learn how clean typography, standard headings (Summary, Skills, Experience, Education, Projects), and explicit date ranges help HireSphere autofill your entire profile accurately.',
    body: [
      'Modern Applicant Tracking Systems perform best when your PDF resume uses clear single-column typography and recognizable section headers like Summary, Skills, Experience, Education, Projects, and Certifications.',
      'Include your LinkedIn and GitHub URLs near the top contact header alongside city/country and phone number so parsers capture every link without manual retyping.',
      'In HireSphere, every parsed field is displayed inside a Review & Confirm modal so you remain in complete control before saving changes to your live Candidate Profile.',
    ],
  },
  {
    id: 'interview-rubric',
    category: 'Interviews',
    readTime: '6 min read',
    featured: false,
    image: finboxCover,
    title: 'Mastering 100-Point Structured Technical Evaluations',
    summary:
      'Break down how hiring panels evaluate Technical Knowledge (30), Problem Solving (25), Communication (20), Practical Skills (15), and Confidence (10).',
    body: [
      'Structured interviews reduce guesswork by evaluating every candidate against the same transparent 100-point rubric rather than vague gut impressions.',
      'Narrating your trade-offs clearly boosts both your Problem Solving and Communication scores—even before you write your final solution.',
      'Always connect past project architecture decisions to measurable outcomes such as latency, reliability, or user adoption.',
    ],
  },
  {
    id: 'hiring-pipeline',
    category: 'Recruiting',
    readTime: '4 min read',
    featured: false,
    image: porterCover,
    title: 'Designing High-Signal Job Descriptions & Shortlisting Workflows',
    summary:
      'Separate core required skills from bonus familiarity, publish realistic salary ranges, and keep candidates updated across every stage.',
    body: [
      'Clear job descriptions attract stronger-matched applicants and improve transparent skill-match accuracy.',
      'Use HireSphere internal recruiter notes to keep panel observations organized while sharing constructive feedback with candidates at key stage transitions.',
    ],
  },
  {
    id: 'offer-readiness',
    category: 'Career Growth',
    readTime: '4 min read',
    featured: false,
    image: capillaryCover,
    title: 'From Final Round to Signed Offer Letter: What to Verify',
    summary:
      'A practical checklist covering compensation structure, joining dates, role expectations, and calendar onboarding.',
    body: [
      'Once your application status reaches Selected in HireSphere, you can download your official PDF offer letter directly from Application Details.',
      'Review role title, compensation breakdown, work mode, and proposed joining date carefully before confirming acceptance with your recruiter.',
    ],
  },
];

const CATEGORIES = ['All', 'Resume Craft', 'Interviews', 'Recruiting', 'Career Growth'];

export const ResourcesPage = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);

  const filtered = useMemo(() => {
    return ARTICLES.filter((a) => {
      const matchesCat = category === 'All' || a.category === category;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q || a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [search, category]);

  const featured = filtered.find((a) => a.featured) || filtered[0] || null;
  const remaining = featured ? filtered.filter((a) => a.id !== featured.id) : [];

  return (
    <PublicLayout>
      {/* Editorial Resource Header */}
      <section className="hs-discovery-editorial">
        <div className="container">
          <div className="row g-4 align-items-end">
            <div className="col-lg-7">
              <span className="hs-kicker mb-3">EDITORIAL RESOURCE CENTRE</span>
              <h1 className="mb-2">
                Playbooks for <span className="hs-text-accent">Candidates</span> &amp; Hiring Teams
              </h1>
              <p className="mb-0" style={{ maxWidth: '560px' }}>
                Practical guides on resume parsing, structured technical interviews, and modern ATS
                workflows.
              </p>
            </div>
            <div className="col-lg-5">
              <div className="hs-search-shell">
                <Search size={18} className="ms-2 hs-text-muted flex-shrink-0" />
                <input
                  type="text"
                  className="hs-search-input"
                  placeholder="Search guides & articles..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 mt-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`hs-filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="hs-section-pad-sm">
        <div className="container">
          {!featured ? (
            <div className="hs-card text-center py-5">
              <h4>No guides match your search</h4>
              <button
                type="button"
                className="hs-btn-primary hs-btn-sm mt-2"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
              >
                Show All Guides
              </button>
            </div>
          ) : (
            <>
              {/* Featured Lead Editorial Article */}
              <div className="hs-card p-0 overflow-hidden mb-4">
                <div className="row g-0 align-items-stretch">
                  <div className="col-lg-6">
                    <img
                      src={featured.image}
                      alt={featured.title}
                      className="w-100 h-100"
                      style={{ objectFit: 'cover', minHeight: '260px' }}
                    />
                  </div>
                  <div className="col-lg-6 p-4 p-md-5 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <span className="hs-kicker">{featured.category}</span>
                        <span className="small hs-text-muted d-inline-flex align-items-center gap-1">
                          <Clock size={14} /> {featured.readTime}
                        </span>
                      </div>
                      <h2 className="mb-3">{featured.title}</h2>
                      <p className="mb-4">{featured.summary}</p>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="hs-btn-primary hs-btn-sm"
                        onClick={() => setActiveArticle(featured)}
                      >
                        <BookOpen size={15} /> Read Full Guide
                      </button>
                      <Link to="/jobs" className="hs-btn-outline hs-btn-sm">
                        Browse Jobs <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Supporting Editorial Grid */}
              <div className="row g-4">
                {remaining.map((article) => (
                  <div key={article.id} className="col-md-4">
                    <article className="hs-card hs-card-interactive p-0 overflow-hidden h-100 d-flex flex-column justify-content-between">
                      <div>
                        <img
                          src={article.image}
                          alt={article.title}
                          className="w-100"
                          style={{ objectFit: 'cover', aspectRatio: '16 / 9' }}
                        />
                        <div className="p-4 pb-2">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="hs-kicker">{article.category}</span>
                            <span className="small hs-text-muted">{article.readTime}</span>
                          </div>
                          <h4 className="mb-2">{article.title}</h4>
                          <p className="small mb-0">{article.summary}</p>
                        </div>
                      </div>
                      <div className="p-4 pt-2">
                        <button
                          type="button"
                          className="btn btn-link p-0 fw-bold small text-decoration-none"
                          style={{ color: 'var(--hs-apricot)' }}
                          onClick={() => setActiveArticle(article)}
                        >
                          Read Guide <ArrowRight size={14} />
                        </button>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Full-Width Dark Navy CTA Section */}
      <section className="hs-cta-band hs-cta-band-slate">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <h2 className="text-white mb-2">Put These Playbooks Into Practice</h2>
              <p className="mb-0" style={{ color: '#DCC7AA' }}>
                Upload your PDF resume for smart autofill or browse open roles across HireSphere.
              </p>
            </div>
            <div className="col-lg-4 text-lg-end">
              <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                <Link to="/jobs" className="hs-btn-primary">
                  Browse Open Jobs
                </Link>
                <Link to="/register" className="hs-btn-outline-light">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full Guide Reader Modal */}
      {activeArticle && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
              <div>
                <span className="hs-kicker mb-2">{activeArticle.category}</span>
                <h3 className="mb-1">{activeArticle.title}</h3>
                <div className="small hs-text-muted d-inline-flex align-items-center gap-1">
                  <Clock size={13} /> {activeArticle.readTime}
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setActiveArticle(null)}
              />
            </div>
            <div className="d-flex flex-column gap-3 mb-4 pt-2 border-top">
              {activeArticle.body.map((para, i) => (
                <p key={i} className="mb-0" style={{ lineHeight: '24px' }}>
                  {para}
                </p>
              ))}
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="hs-btn-outline hs-btn-sm"
                onClick={() => setActiveArticle(null)}
              >
                Close
              </button>
              <Link to="/jobs" className="hs-btn-primary hs-btn-sm">
                Explore Open Jobs
              </Link>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};

export default ResourcesPage;
