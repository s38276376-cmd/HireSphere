import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Globe,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import CompanyLogo from '../../components/CompanyLogo';
import CompanyCover from '../../components/CompanyCover';
import JobCard from '../../components/JobCard';
import { getCuratedCompanyByName, getCuratedCompanyBySlug } from '../../config/companyCatalogue';
import { companyService } from '../../services/companyService';
import StatusBadge from '../../components/StatusBadge';

export const CompanyProfilePage = () => {
  const { id, slug } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const curatedCompany = slug ? getCuratedCompanyBySlug(slug) : null;

  const [rawCompany, setCompany] = useState(curatedCompany);
  const [openJobs, setOpenJobs] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const loadCompany = async () => {
    setLoading(true);

    try {
      if (slug) {
        // Featured company: fetch database profile and HireSphere jobs
        const res = await companyService.getFeaturedCompanyBySlug(slug);

        setCompany(res.data.company);
        setOpenJobs(res.data.openJobs || []);
        setFollowersCount(res.data.followersCount || 0);
        setIsFollowing(false);
      } else {
        // Regular employer company
        const res = await companyService.getCompanyById(id);

        setCompany(res.data.company);
        setOpenJobs(res.data.openJobs || []);
        setIsFollowing(Boolean(res.data.isFollowing));
        setFollowersCount(res.data.followersCount || 0);
      }
    } catch (error) {
      console.error('Failed to load company profile:', error);
      setCompany(null);
      setOpenJobs([]);
    } finally {
      setLoading(false);
    }
  };

  loadCompany();
}, [id, slug]);

  const handleFollow = async () => {
    if (curatedCompany || company?.isCuratedProfile) return;
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await companyService.toggleFollow(id);
    setIsFollowing(res.data.isFollowing);
    setFollowersCount(res.data.followersCount);
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="container py-5">
          <LoadingSpinner message="Loading company profile..." />
        </div>
      </PublicLayout>
    );
  }

  const curatedMatch = rawCompany ? getCuratedCompanyByName(rawCompany.name) : null;
  const company = rawCompany
    ? {
        ...(curatedMatch || {}),
        ...rawCompany,
        products: rawCompany.products?.length ? rawCompany.products : curatedMatch?.products || [],
        sources: rawCompany.sources?.length ? rawCompany.sources : curatedMatch?.sources || [],
        legalName: rawCompany.legalName || curatedMatch?.legalName,
      }
    : null;

  if (!company) {
    return (
      <PublicLayout>
        <div className="container py-5">
          <div className="hs-card text-center py-5">
            <h4>Company profile not found</h4>
            <Link to="/companies" className="hs-btn-primary mt-3">
              Browse Companies
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const isCurated = Boolean(company.isCuratedShowcase || company.isCuratedProfile);
  const isVerifiedEmployer = !isCurated && company.verificationStatus === 'verified';

  return (
    <PublicLayout>
      <section className="hs-section-pad-sm">
        <div className="container">
          <Link to="/companies" className="d-inline-flex align-items-center gap-2 fw-semibold small mb-3">
            <ArrowLeft size={15} /> Back to Companies
          </Link>

          {/* Branded Header Card with Company-Specific Cover & Official Logo */}
          <div className="hs-card p-0 overflow-hidden mb-4">
            <CompanyCover company={company} aspect="banner" />

            <div className="p-4 pb-0">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                <div className="d-flex flex-wrap align-items-center gap-3">
                  <CompanyLogo company={company} size="lg" />
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <h2 className="mb-0">{company.name}</h2>
                      {isVerifiedEmployer ? (
                        <span className="hs-status-badge hs-status-verified">
                          <CheckCircle2 size={14} /> Verified on HireSphere
                        </span>
                      ) : isCurated ? (
                        <span className="hs-brand-badge">Featured Company Profile</span>
                      ) : (
                        <StatusBadge status={company.verificationStatus} />
                      )}
                    </div>
                    <div className="small hs-text-muted mt-1">
                      {company.industry}
                      {company.size ? ` • ${company.size} employees` : ''} • {company.location}
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="hs-btn-outline hs-btn-sm"
                    >
                      <Globe size={14} /> Official Website
                    </a>
                  )}
                  {company.careersUrl && (
                    <a
                      href={company.careersUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hs-btn-primary hs-btn-sm"
                    >
                      Official Careers <ArrowUpRight size={14} />
                    </a>
                  )}
                  {!isCurated && (
                    <button
                      type="button"
                      className={
                        isFollowing ? 'hs-btn-primary hs-btn-sm' : 'hs-btn-outline hs-btn-sm'
                      }
                      onClick={handleFollow}
                    >
                      <Plus size={15} />
                      {isFollowing
                        ? `Following (${followersCount})`
                        : `Follow (${followersCount})`}
                    </button>
                  )}
                </div>
              </div>

              <div className="hs-tab-bar">
                <button
                  type="button"
                  className={`hs-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                  onClick={() => setActiveTab('overview')}
                >
                  Overview
                </button>
                <button
                  type="button"
                  className={`hs-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
                  onClick={() => setActiveTab('products')}
                >
                  {isCurated ? 'Products & Services' : 'Employer Workspace'}
                </button>
                <button
                  type="button"
                  className={`hs-tab-btn ${activeTab === 'jobs' ? 'active' : ''}`}
                  onClick={() => setActiveTab('jobs')}
                >
                  Jobs ({openJobs.length})
                </button>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-8">
              {activeTab === 'overview' && (
                <div className="d-flex flex-column gap-4">
                  <div className="hs-card">
                    <h4 className="mb-3">About {company.name}</h4>
                    {company.legalName && company.legalName !== company.name && (
                      <div className="small hs-text-muted fw-semibold mb-2">
                        Legal Entity: {company.legalName}
                      </div>
                    )}
                    <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>
                      {company.description}
                    </p>
                    {company.history && (
                      <p className="small hs-text-muted mb-4">{company.history}</p>
                    )}

                    <div className="row g-3 small pt-3 border-top">
                      <div className="col-sm-6">
                        <div className="hs-text-muted">Industry</div>
                        <div className="fw-semibold">{company.industry}</div>
                      </div>
                      {company.foundedYear && (
                        <div className="col-sm-6">
                          <div className="hs-text-muted">Founded</div>
                          <div className="fw-semibold">{company.foundedYear}</div>
                        </div>
                      )}
                      <div className="col-sm-6">
                        <div className="hs-text-muted">Headquarters</div>
                        <div className="fw-semibold">{company.headquarters || company.location}</div>
                      </div>
                      {company.size && (
                        <div className="col-sm-6">
                          <div className="hs-text-muted">Organisation Size</div>
                          <div className="fw-semibold">{company.size} employees</div>
                        </div>
                      )}
                      {company.operatingLocations && (
                        <div className="col-12">
                          <div className="hs-text-muted">Operating Locations</div>
                          <div className="fw-semibold">{company.operatingLocations}</div>
                        </div>
                      )}
                      {company.website && (
                        <div className="col-12">
                          <div className="hs-text-muted">Website</div>
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noreferrer"
                            className="fw-semibold d-inline-flex align-items-center gap-1"
                          >
                            <Globe size={14} /> {company.website}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {company.businessAreas?.length > 0 && (
                    <div className="hs-card">
                      <h5 className="mb-3">Key Business Areas &amp; Focus</h5>
                      <div className="row g-2">
                        {company.businessAreas.map((area) => (
                          <div key={area} className="col-sm-6">
                            <div className="hs-card-soft small fw-semibold py-2 px-3">{area}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'products' && (
                <div className="hs-card">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h4 className="mb-0">
                      {isCurated ? 'Products & Services' : 'Hiring via HireSphere'}
                    </h4>
                    {company.productShowcase?.length > 0 && (
                      <span className="small hs-text-muted fw-semibold">
                        {company.productShowcase.length} flagship offerings
                      </span>
                    )}
                  </div>

                  {company.productShowcase?.length > 0 ? (
                    <div className="row g-3">
                      {company.productShowcase.map((item) => (
                        <div key={item.name} className="col-md-6">
                          <div className="hs-product-card h-100">
                            <div className="hs-product-media">
                              <div>
                                <div className="hs-section-label mb-1">{item.category}</div>
                                <h6 className="mb-0 fw-bold">{item.name}</h6>
                              </div>
                              <CompanyLogo company={company} size="sm" />
                            </div>
                            <div className="p-3 small d-flex flex-column gap-2 flex-grow-1">
                              <p className="mb-1 text-dark">{item.description}</p>
                              <div>
                                <strong>Purpose:</strong>{' '}
                                <span className="hs-text-muted">{item.purpose}</span>
                              </div>
                              <div>
                                <strong>Functionality:</strong>{' '}
                                <span className="hs-text-muted">{item.functionality}</span>
                              </div>
                              <div>
                                <strong>Applications:</strong>{' '}
                                <span className="hs-text-muted">{item.applications}</span>
                              </div>
                              <div>
                                <strong>Use Case:</strong>{' '}
                                <span className="hs-text-muted">{item.useCases}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : isCurated && company.products?.length > 0 ? (
                    <div className="d-flex flex-wrap gap-2">
                      {company.products.map((p) => (
                        <span key={p} className="hs-skill-chip">
                          {p}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-0">
                      {company.name} manages its openings, candidate screening, structured
                      evaluations, and offer workflow directly on HireSphere.
                    </p>
                  )}

                  {company.sources?.length > 0 && (
                    <div className="pt-3 mt-4 border-top small hs-text-muted">
                      <strong>Reference Sources:</strong>{' '}
                      {company.sources.map((src, idx) => (
                        <span key={src}>
                          {idx > 0 ? ' • ' : ''}
                          <a href={src} target="_blank" rel="noreferrer">
                            {src}
                          </a>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'jobs' && (
                <div className="hs-card">
                  <h4 className="mb-3">Open Positions ({openJobs.length})</h4>
                  {openJobs.length === 0 ? (
                    <div className="hs-card-soft text-center py-4">
                      <p className="mb-2 fw-semibold">
                        No active jobs published on HireSphere right now.
                      </p>
                      <p className="small hs-text-muted mb-3">
                        {isCurated
                          ? 'Check their official careers portal for external corporate openings, or explore all active roles listed across HireSphere.'
                          : 'Check back soon or explore other active roles across HireSphere.'}
                      </p>
                      <div className="d-flex flex-wrap justify-content-center gap-2">
                        {company.careersUrl && (
                          <a
                            href={company.careersUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="hs-btn-primary hs-btn-sm"
                          >
                            Official Careers Portal <ArrowUpRight size={14} />
                          </a>
                        )}
                        <Link to="/jobs" className="hs-btn-outline hs-btn-sm">
                          Browse All Jobs
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="row g-3">
                      {openJobs.map((job) => (
                        <div key={job._id} className="col-md-6">
                          <JobCard
                            job={{
                              ...job,
                              companyId: job.companyId?._id ? job.companyId : company,
                            }}
                            compact
                            cardLinkTo={`/jobs/${job._id}`}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="col-lg-4">
              <div className="hs-card">
                <h5 className="mb-3">
                  {isCurated ? 'Official Links' : `Open Positions (${openJobs.length})`}
                </h5>
                {openJobs.length > 0 ? (
                  <>
                    <div className="d-flex flex-column gap-2">
                      {openJobs.slice(0, 4).map((job) => (
                        <Link
                          key={job._id}
                          to={`/jobs/${job._id}`}
                          className="d-flex justify-content-between align-items-center p-2 rounded-3 border text-decoration-none"
                        >
                          <div>
                            <div className="fw-bold small text-dark">{job.title}</div>
                            <div className="small hs-text-muted">
                              {job.workMode} • {job.experienceLevel}
                            </div>
                          </div>
                          <ChevronRight size={16} className="hs-text-muted" />
                        </Link>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-link p-0 mt-3 fw-semibold small text-decoration-none"
                      style={{ color: 'var(--hs-apricot)' }}
                      onClick={() => setActiveTab('jobs')}
                    >
                      View All Jobs →
                    </button>
                  </>
                ) : (
                  <div className="small">
                    <p className="hs-text-muted mb-3">
                      {isCurated
                        ? 'External company openings are managed directly on the company’s official careers website.'
                        : 'No active positions listed on HireSphere at the moment.'}
                    </p>
                    {company.careersUrl && (
                      <a
                        href={company.careersUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hs-btn-primary hs-btn-sm w-100"
                      >
                        Official Careers Portal <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default CompanyProfilePage;
