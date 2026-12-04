import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Globe, MapPin, Search } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import CompanyLogo from '../../components/CompanyLogo';
import CompanyCover from '../../components/CompanyCover';
import { COMPANY_CATALOGUE } from '../../config/companyCatalogue';
import { companyService } from '../../services/companyService';
import { useDebounce } from '../../hooks/useDebounce';

export const CompaniesPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [registeredCompanies, setRegisteredCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await companyService.listCompanies({
          search: debouncedSearch,
          industry: selectedIndustry,
          verifiedOnly: 'true',
        });
        setRegisteredCompanies(res.data?.companies || []);
      } catch (_err) {
        setRegisteredCompanies([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [debouncedSearch, selectedIndustry]);

  const filteredCurated = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return COMPANY_CATALOGUE.filter((c) => {
      const matchesInd =
        !selectedIndustry ||
        c.industry.toLowerCase().includes(selectedIndustry.toLowerCase());
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchesInd && matchesSearch;
    });
  }, [debouncedSearch, selectedIndustry]);

  const industries = useMemo(() => {
    const set = new Set([
      ...COMPANY_CATALOGUE.map((c) => c.industry),
      ...registeredCompanies.map((c) => c.industry).filter(Boolean),
    ]);
    return Array.from(set);
  }, [registeredCompanies]);

  return (
    <PublicLayout>
      {/* Editorial Directory Introduction */}
      <section className="hs-discovery-editorial">
        <div className="container">
          <div className="row g-4 align-items-end">
            <div className="col-lg-7">
              <span className="hs-kicker mb-3">COMPANY DIRECTORY</span>
              <h1 className="mb-2">
                Explore Leading <span className="hs-text-accent">Companies</span> &amp; Verified
                Employers
              </h1>
              <p className="mb-0" style={{ maxWidth: '580px' }}>
                Discover researched technology company profiles alongside verified employer
                workspaces actively recruiting on HireSphere.
              </p>
            </div>
            <div className="col-lg-5">
              <div className="hs-search-shell">
                <Search size={18} className="ms-2 hs-text-muted flex-shrink-0" />
                <input
                  type="text"
                  className="hs-search-input"
                  placeholder="Search by company name, industry, or city..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          {industries.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mt-4">
              <button
                type="button"
                className={`hs-filter-pill ${selectedIndustry === '' ? 'active' : ''}`}
                onClick={() => setSelectedIndustry('')}
              >
                All Industries
              </button>
              {industries.map((ind) => (
                <button
                  key={ind}
                  type="button"
                  className={`hs-filter-pill ${selectedIndustry === ind ? 'active' : ''}`}
                  onClick={() => setSelectedIndustry(ind)}
                >
                  {ind}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Curated Real-World Company Profiles (Uniform 3-Column Grid) */}
      <section className="hs-section-pad-sm">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <span className="hs-kicker mb-2">FEATURED COMPANY PROFILES</span>
              <h2 className="mb-0">Industry Leaders</h2>
            </div>
            <span className="small hs-text-muted">
              Public company profiles &amp; official career portals
            </span>
          </div>

          {filteredCurated.length === 0 ? (
            <div className="hs-card text-center py-4 mb-5">
              <p className="mb-2">No featured company profiles match your current search.</p>
              <button
                type="button"
                className="hs-btn-outline hs-btn-sm"
                onClick={() => {
                  setSearch('');
                  setSelectedIndustry('');
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="row g-4 mb-5">
              {filteredCurated.map((comp) => (
                <div key={comp.slug} className="col-12 col-md-6 col-lg-4">
                  <article
                    className="hs-card hs-directory-card p-0 overflow-hidden h-100 d-flex flex-column"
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

                    <div className="p-4 d-flex flex-column flex-grow-1">
                      <div className="mb-3">
                        <CompanyLogo company={comp} size="md" />
                      </div>

                      <h4 className="mb-1">{comp.name}</h4>
                      <div className="small hs-text-muted fw-semibold mb-2">
                        {comp.industry}
                      </div>
                      <p className="hs-directory-card-desc small mb-3">{comp.description}</p>

                      <div className="small hs-text-muted d-inline-flex align-items-center gap-1 mt-auto mb-3">
                        <MapPin size={13} className="flex-shrink-0" />
                        <span>{comp.location}</span>
                      </div>

                      <div className="hs-directory-card-footer">
                        <a
                          href={comp.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hs-directory-website-link"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Globe size={14} aria-hidden="true" />
                          <span>Website</span>
                        </a>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          )}

          {/* Registered & Admin-Verified HireSphere Employers */}
          <div className="hs-editorial-rule hs-directory-registered-section">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
              <div>
                <span className="hs-kicker mb-2">HIRESPHERE EMPLOYER ACCOUNTS</span>
                <h2 className="mb-0">Registered Employers Hiring on HireSphere</h2>
              </div>
              <Link to="/register?role=recruiter" className="hs-btn-outline hs-btn-sm">
                Register Your Company
              </Link>
            </div>

            {loading ? (
              <LoadingSpinner message="Loading registered employers..." />
            ) : registeredCompanies.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No registered HireSphere employers match your filter"
                description="Reset filters or register a recruiter workspace to publish verified openings."
                action={
                  <button
                    type="button"
                    className="hs-btn-primary hs-btn-sm"
                    onClick={() => {
                      setSearch('');
                      setSelectedIndustry('');
                    }}
                  >
                    Reset Filters
                  </button>
                }
              />
            ) : (
              <div className="row g-3">
                {registeredCompanies.map((company) => (
                  <div key={company._id} className="col-md-6 col-lg-4">
                    <Link
                      to={`/companies/${company._id}`}
                      className="hs-card hs-card-interactive d-flex flex-column justify-content-between text-decoration-none h-100"
                    >
                      <div>
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                          <CompanyLogo company={company} size="sm" />
                          {company.verificationStatus === 'verified' && (
                            <span className="hs-status-badge hs-status-verified">
                              <CheckCircle2 size={13} /> Verified
                            </span>
                          )}
                        </div>
                        <h5 className="mb-1">{company.name}</h5>
                        <div className="small hs-text-muted fw-semibold mb-2">
                          {company.industry}
                        </div>
                        <p className="small mb-3">{company.description?.slice(0, 125)}...</p>
                      </div>
                      <div className="d-flex justify-content-between align-items-center small fw-semibold pt-2 border-top">
                        <span className="hs-text-muted d-inline-flex align-items-center gap-1">
                          <MapPin size={14} /> {company.location}
                        </span>
                        <span className="hs-text-accent">
                          {company.openJobsCount || 0} open jobs →
                        </span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default CompaniesPage;
