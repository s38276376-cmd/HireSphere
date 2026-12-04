import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import JobCard from '../../components/JobCard';
import CompanyLogo from '../../components/CompanyLogo';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import heroArchitecture from '../../assets/hero-architecture.png';
import { jobService } from '../../services/jobService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';

const getCardsPerViewForWidth = (width) => {
  if (width >= 992) return 3;
  if (width >= 768) return 2;
  return 1;
};

export const JobsPage = ({ inDashboard = false }) => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const jobDetailBasePath = inDashboard ? '/candidate/jobs' : '/jobs';

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [filters, setFilters] = useState({
    workMode: [],
    jobType: [],
    experienceLevel: '',
    location: '',
    salaryMin: '',
    sort: 'recent',
    page: 1,
  });

  const [collapsed, setCollapsed] = useState({
    workMode: false,
    jobType: false,
    experience: false,
    salary: false,
  });

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [facets, setFacets] = useState({ workMode: {}, jobType: {} });
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [cardsPerView, setCardsPerView] = useState(() =>
    typeof window !== 'undefined' ? getCardsPerViewForWidth(window.innerWidth) : 3
  );
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const handleResize = () => {
      setCardsPerView(getCardsPerViewForWidth(window.innerWidth));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileDrawerOpen]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 24,
        sort: filters.sort,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filters.workMode.length > 0) params.workMode = filters.workMode.join(',');
      if (filters.jobType.length > 0) params.jobType = filters.jobType.join(',');
      if (filters.experienceLevel) params.experienceLevel = filters.experienceLevel;
      if (filters.location) params.location = filters.location;
      if (filters.salaryMin) params.salaryMin = filters.salaryMin;

      const res = await jobService.listJobs(params);
      const list = res.data?.jobs || [];
      setJobs(list);
      setActiveSlide(0);
      setSelectedJob((prev) => list.find((j) => j._id === prev?._id) || list[0] || null);
      setPagination(res.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      setFacets(res.data?.facets || { workMode: {}, jobType: {} });
    } catch (_err) {
      setJobs([]);
      setSelectedJob(null);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const slides = useMemo(() => {
    const grouped = [];
    for (let i = 0; i < jobs.length; i += cardsPerView) {
      grouped.push(jobs.slice(i, i + cardsPerView));
    }
    return grouped;
  }, [jobs, cardsPerView]);

  const totalSlides = slides.length;
  const safeSlide = totalSlides > 0 ? Math.min(activeSlide, totalSlides - 1) : 0;

  useEffect(() => {
    if (activeSlide !== safeSlide) {
      setActiveSlide(safeSlide);
    }
  }, [activeSlide, safeSlide]);

  const toggleArrayFilter = (field, value) => {
    setFilters((prev) => {
      const exists = prev[field].includes(value);
      const updated = exists
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value];
      return { ...prev, [field]: updated, page: 1 };
    });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setFilters({
      workMode: [],
      jobType: [],
      experienceLevel: '',
      location: '',
      salaryMin: '',
      sort: 'recent',
      page: 1,
    });
  };

  const activeFilterCount =
    filters.workMode.length +
    filters.jobType.length +
    (filters.experienceLevel ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.salaryMin ? 1 : 0);

  const handleToggleSave = async (job) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'candidate') return;
    setSavingId(job._id);
    try {
      if (job.isSaved) {
        await jobService.removeSavedJob(job._id);
      } else {
        await jobService.saveJob(job._id);
      }
      setJobs((prev) =>
        prev.map((j) => (j._id === job._id ? { ...j, isSaved: !job.isSaved } : j))
      );
      if (selectedJob?._id === job._id) {
        setSelectedJob((prev) => ({ ...prev, isSaved: !prev.isSaved }));
      }
    } finally {
      setSavingId(null);
    }
  };

  const renderFilterBody = () => (
    <div>
      <div className="d-flex justify-content-between align-items-center pb-3 border-bottom">
        <div className="d-flex align-items-center gap-2 fw-bold">
          <SlidersHorizontal size={16} className="hs-text-accent" />
          <span>Refine Search</span>
          {activeFilterCount > 0 && (
            <span className="hs-status-badge hs-status-review">{activeFilterCount}</span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none hs-text-muted"
            onClick={clearAllFilters}
          >
            Clear All
          </button>
        )}
      </div>

      {/* Location Mode */}
      <div className="hs-filter-group">
        <button
          type="button"
          className="hs-filter-group-btn mb-2"
          onClick={() => setCollapsed((p) => ({ ...p, workMode: !p.workMode }))}
        >
          <span>Work Mode</span>
          {collapsed.workMode ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
        {!collapsed.workMode && (
          <div className="d-flex flex-column gap-1">
            {['Remote', 'On-site', 'Hybrid'].map((mode) => {
              const checked = filters.workMode.includes(mode);
              return (
                <label
                  key={mode}
                  className={`hs-filter-option ${checked ? 'is-selected' : ''}`}
                >
                  <span className="d-flex align-items-center gap-2">
                    <input
                      type="checkbox"
                      className="form-check-input mt-0"
                      checked={checked}
                      onChange={() => toggleArrayFilter('workMode', mode)}
                    />
                    <span className="small fw-medium">{mode}</span>
                  </span>
                  <span className="small hs-text-muted">{facets.workMode?.[mode] || 0}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Job Type */}
      <div className="hs-filter-group">
        <button
          type="button"
          className="hs-filter-group-btn mb-2"
          onClick={() => setCollapsed((p) => ({ ...p, jobType: !p.jobType }))}
        >
          <span>Job Type</span>
          {collapsed.jobType ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
        {!collapsed.jobType && (
          <div className="d-flex flex-column gap-1">
            {['Full-time', 'Part-time', 'Internship', 'Contract'].map((type) => {
              const checked = filters.jobType.includes(type);
              return (
                <label
                  key={type}
                  className={`hs-filter-option ${checked ? 'is-selected' : ''}`}
                >
                  <span className="d-flex align-items-center gap-2">
                    <input
                      type="checkbox"
                      className="form-check-input mt-0"
                      checked={checked}
                      onChange={() => toggleArrayFilter('jobType', type)}
                    />
                    <span className="small fw-medium">{type}</span>
                  </span>
                  <span className="small hs-text-muted">{facets.jobType?.[type] || 0}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* City / Region */}
      <div className="hs-filter-group">
        <label className="form-label">City or Region</label>
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder="e.g. Bengaluru, Noida, Remote"
          value={filters.location}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, location: e.target.value, page: 1 }))
          }
        />
      </div>

      {/* Experience Level */}
      <div className="hs-filter-group">
        <button
          type="button"
          className="hs-filter-group-btn mb-2"
          onClick={() => setCollapsed((p) => ({ ...p, experience: !p.experience }))}
        >
          <span>Experience Level</span>
          {collapsed.experience ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
        {!collapsed.experience && (
          <select
            className="form-select form-select-sm"
            value={filters.experienceLevel}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                experienceLevel: e.target.value,
                page: 1,
              }))
            }
          >
            <option value="">Any Experience</option>
            <option value="Entry Level">Entry Level</option>
            <option value="Mid Level">Mid Level</option>
            <option value="Senior Level">Senior Level</option>
            <option value="Lead / Manager">Lead / Manager</option>
          </select>
        )}
      </div>

      {/* Minimum Salary */}
      <div className="hs-filter-group">
        <button
          type="button"
          className="hs-filter-group-btn mb-2"
          onClick={() => setCollapsed((p) => ({ ...p, salary: !p.salary }))}
        >
          <span>Compensation</span>
          {collapsed.salary ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
        {!collapsed.salary && (
          <select
            className="form-select form-select-sm"
            value={filters.salaryMin}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, salaryMin: e.target.value, page: 1 }))
            }
          >
            <option value="">Any Salary</option>
            <option value="500000">₹5L+ / year</option>
            <option value="1000000">₹10L+ / year</option>
            <option value="1500000">₹15L+ / year</option>
            <option value="2000000">₹20L+ / year</option>
          </select>
        )}
      </div>
    </div>
  );

  const visibleStart = jobs.length === 0 ? 0 : safeSlide * cardsPerView + 1;
  const visibleEnd = Math.min(jobs.length, (safeSlide + 1) * cardsPerView);

  const LayoutWrapper = inDashboard ? DashboardLayout : PublicLayout;

  return (
    <LayoutWrapper>
      {inDashboard ? (
        <div className="mb-4">
          <Breadcrumb
            items={[
              { label: 'Dashboard', to: '/candidate/dashboard' },
              { label: 'Find Jobs' },
            ]}
          />
          <h2 className="hs-page-title">Find Jobs</h2>
          <p className="hs-page-subtitle mb-3">
            Explore open roles and preview skill matches directly inside your workspace.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchJobs();
            }}
            className="hs-search-shell"
          >
            <Search size={18} className="ms-2 hs-text-muted flex-shrink-0" />
            <input
              type="text"
              className="hs-search-input"
              placeholder="Search by job title, company, or skills..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setFilters((prev) => ({ ...prev, page: 1 }));
              }}
            />
            <button type="submit" className="hs-btn-primary hs-btn-sm">
              <Search size={16} />
              Search
            </button>
          </form>
        </div>
      ) : (
        <section className="hs-discovery-editorial">
          <div className="container">
            <div className="row g-4 align-items-center">
              <div className="col-lg-8">
                <span className="hs-kicker mb-3">EXPLORE OPPORTUNITIES</span>
                <h1 className="mb-2">
                  Discover Jobs That Fit <span className="hs-text-accent">You</span>
                </h1>
                <p className="mb-4" style={{ maxWidth: '560px' }}>
                  Search real-time openings published on HireSphere with transparent compensation,
                  skill requirements, and direct status tracking.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchJobs();
                  }}
                  className="hs-search-shell"
                >
                  <Search size={18} className="ms-2 hs-text-muted flex-shrink-0" />
                  <input
                    type="text"
                    className="hs-search-input"
                    placeholder="Search by job title, company, or skills..."
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setFilters((prev) => ({ ...prev, page: 1 }));
                    }}
                  />
                  <button type="submit" className="hs-btn-primary hs-btn-sm">
                    <Search size={16} />
                    Search
                  </button>
                </form>
              </div>
              <div className="col-lg-4 d-none d-lg-block">
                <div className="hs-discovery-bg-accent">
                  <img
                    src={heroArchitecture}
                    alt="Modern office architecture"
                    className="hs-discovery-photo-masked"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Marketplace Results, Sticky Filter Sidebar, Horizontal Carousel & Interactive Preview */}
      <section className={inDashboard ? '' : 'hs-section-pad-sm'}>
        <div className={inDashboard ? '' : 'container'}>
          {/* Mobile & Tablet Filter Trigger */}
          <div className="d-flex d-lg-none justify-content-between align-items-center mb-3">
            <button
              type="button"
              className="hs-btn-outline hs-btn-sm"
              onClick={() => setMobileDrawerOpen(true)}
            >
              <SlidersHorizontal size={15} />
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </button>
            <div className="small fw-bold">{pagination.total} jobs found</div>
          </div>

          <div className="row g-4 align-items-start">
            {/* Desktop Sticky Filter Sidebar */}
            <div className="col-lg-3 d-none d-lg-block">
              <div className="hs-filter-panel">{renderFilterBody()}</div>
            </div>

            {/* Horizontal Job Carousel + Interactive Preview */}
            <div className="col-12 col-lg-9">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div className="d-flex align-items-center gap-3">
                  <span className="fw-bold d-none d-lg-inline">
                    {pagination.total} {pagination.total === 1 ? 'job' : 'jobs'} found
                  </span>
                  {jobs.length > 0 && (
                    <span className="small hs-text-muted">
                      Showing {visibleStart}–{visibleEnd} of {jobs.length}
                    </span>
                  )}
                </div>

                <div className="d-flex flex-wrap align-items-center gap-3 ms-auto">
                  {totalSlides > 1 && (
                    <div className="d-flex align-items-center gap-2" role="group" aria-label="Job carousel navigation">
                      <button
                        type="button"
                        className="hs-carousel-arrow-btn"
                        aria-label="Previous jobs"
                        disabled={safeSlide === 0}
                        onClick={() => setActiveSlide((prev) => Math.max(0, prev - 1))}
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        className="hs-carousel-arrow-btn"
                        aria-label="Next jobs"
                        disabled={safeSlide >= totalSlides - 1}
                        onClick={() =>
                          setActiveSlide((prev) => Math.min(totalSlides - 1, prev + 1))
                        }
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )}

                  <div className="d-flex align-items-center gap-2">
                    <span className="small hs-text-muted text-nowrap">Sort by:</span>
                    <select
                      className="form-select form-select-sm"
                      style={{ minWidth: '160px' }}
                      value={filters.sort}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))
                      }
                    >
                      <option value="recent">Recently Posted</option>
                      <option value="salary_high">Highest Salary</option>
                      <option value="deadline">Closing Soon</option>
                    </select>
                  </div>
                </div>
              </div>

              {loading ? (
                <LoadingSpinner message="Searching live job postings..." />
              ) : jobs.length === 0 ? (
                <EmptyState
                  title="No matching jobs found"
                  description="Try clearing a filter or searching with broader keywords."
                  action={
                    <button
                      type="button"
                      className="hs-btn-primary hs-btn-sm"
                      onClick={clearAllFilters}
                    >
                      Clear All Filters
                    </button>
                  }
                />
              ) : (
                <>
                  {/* Horizontal Sliding Carousel */}
                  <div className="hs-carousel-viewport mb-3">
                    <div
                      className="hs-carousel-track"
                      style={{
                        transform: `translate3d(-${safeSlide * 100}%, 0, 0)`,
                      }}
                    >
                      {slides.map((group, slideIdx) => (
                        <div
                          key={slideIdx}
                          className="hs-carousel-slide"
                          style={{ '--hs-cards-per-view': cardsPerView }}
                        >
                          {group.map((job) => (
                            <div key={job._id} className="hs-carousel-cell">
                              <JobCard
                                job={job}
                                compact
                                jobDetailBasePath={jobDetailBasePath}
                                savingId={savingId}
                                isSelected={selectedJob?._id === job._id}
                                onSelectPreview={(chosen) => setSelectedJob(chosen)}
                                onToggleSave={
                                  user?.role === 'candidate' || !user ? handleToggleSave : null
                                }
                              />
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  {pagination.totalPages > 1 && (
                    <Pagination
                      page={pagination.page}
                      totalPages={pagination.totalPages}
                      onPageChange={(nextPage) =>
                        setFilters((prev) => ({ ...prev, page: nextPage }))
                      }
                    />
                  )}

                  {/* Interactive Job Preview Panel */}
                  {selectedJob && (
                    <aside
                      className="hs-job-preview-pane hs-job-preview-panel-wide mt-4"
                      aria-label="Selected job preview"
                    >
                      <div className="row g-4 align-items-start">
                        <div className="col-lg-8">
                          <div className="d-flex flex-wrap align-items-center gap-3 mb-3 pb-3 border-bottom">
                            <CompanyLogo company={selectedJob.companyId} size="md" />
                            <div className="min-w-0">
                              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                <h4 className="mb-0">{selectedJob.title}</h4>
                               
                              </div>
                              <div className="small hs-text-muted">
                                {selectedJob.companyId?._id ? (
                                  <Link
                                    to={`/companies/${selectedJob.companyId._id}`}
                                    className="fw-semibold"
                                  >
                                    {selectedJob.companyId.name}
                                  </Link>
                                ) : (
                                  <span className="fw-semibold">
                                    {selectedJob.companyId?.name}
                                  </span>
                                )}{' '}
                                • {selectedJob.location}
                              </div>
                            </div>
                          </div>

                          <p className="mb-3">{selectedJob.description}</p>

                          {selectedJob.requiredSkills?.length > 0 && (
                            <div>
                              <div className="small fw-bold mb-2">Required Skills</div>
                              <div className="d-flex flex-wrap gap-2">
                                {selectedJob.requiredSkills.map((sk) => (
                                  <span key={sk} className="hs-skill-chip">
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="col-lg-4">
                          <div className="hs-card-soft">
                            <div className="d-flex flex-wrap gap-2 mb-3">
                              <span className="hs-meta-chip">
                                <MapPin size={12} /> {selectedJob.workMode}
                              </span>
                              <span className="hs-meta-chip">
                                <Briefcase size={12} /> {selectedJob.jobType}
                              </span>
                            </div>

                            <div className="small d-flex flex-column gap-2 mb-3">
                              <div className="d-flex justify-content-between">
                                <span className="hs-text-muted">Compensation</span>
                                <span className="fw-bold">{selectedJob.salaryDisplay}</span>
                              </div>
                              <div className="d-flex justify-content-between">
                                <span className="hs-text-muted">Experience</span>
                                <span className="fw-semibold">
                                  {selectedJob.experienceMinYears}–{selectedJob.experienceMaxYears}{' '}
                                  yrs
                                </span>
                              </div>
                              {selectedJob.applicationDeadline && (
                                <div className="d-flex justify-content-between">
                                  <span className="hs-text-muted d-inline-flex align-items-center gap-1">
                                    <Calendar size={13} /> Deadline
                                  </span>
                                  <span className="fw-semibold">
                                    {formatDate(selectedJob.applicationDeadline)}
                                  </span>
                                </div>
                              )}
                            </div>

                            {selectedJob.skillMatch && (
                              <div className="hs-info-callout small mb-3 d-flex align-items-center justify-content-between">
                                <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                                  <Sparkles size={14} className="hs-text-accent" />
                                  Skill Match
                                </span>
                                <strong className="hs-text-accent">
                                  {selectedJob.skillMatch.matchScore}%
                                </strong>
                              </div>
                            )}

                            <div className="d-flex flex-column gap-2">
                              <Link
                                to={`${jobDetailBasePath}/${selectedJob._id}`}
                                className="hs-btn-primary w-100"
                              >
                                View Full Details &amp; Apply <ArrowRight size={16} />
                              </Link>
                              {(user?.role === 'candidate' || !user) && (
                                <button
                                  type="button"
                                  className="hs-btn-outline hs-btn-sm w-100"
                                  disabled={savingId === selectedJob._id}
                                  onClick={() => handleToggleSave(selectedJob)}
                                >
                                  <Bookmark
                                    size={15}
                                    fill={selectedJob.isSaved ? 'currentColor' : 'none'}
                                  />
                                  {selectedJob.isSaved ? 'Saved Job' : 'Save Job'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </aside>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet Slide-In Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          className="hs-filter-drawer-backdrop d-lg-none"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div className="hs-filter-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Job Filters</h5>
              <button
                type="button"
                className="btn btn-link text-dark p-1"
                aria-label="Close filters"
                onClick={() => setMobileDrawerOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            {renderFilterBody()}
            <div className="mt-4 pt-3 border-top">
              <button
                type="button"
                className="hs-btn-primary w-100"
                onClick={() => setMobileDrawerOpen(false)}
              >
                Show {pagination.total} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </LayoutWrapper>
  );
};

export default JobsPage;
