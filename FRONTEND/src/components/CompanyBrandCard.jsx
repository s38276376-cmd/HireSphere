import { ArrowUpRight, CheckCircle2, Globe, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import CompanyCover from './CompanyCover';
import CompanyLogo from './CompanyLogo';

/**
 * Reusable brand card supporting both:
 * 1) Curated external company profiles (official public info & links)
 * 2) Registered HireSphere employer accounts (with explicit verification badge)
 */
export const CompanyBrandCard = ({ company, featured = false }) => {
  const isVerifiedEmployer =
    !company.isCuratedShowcase && company.verificationStatus === 'verified';
  const detailLink = company._id ? `/companies/${company._id}` : null;

  return (
    <article
      className={`hs-card hs-card-interactive p-0 overflow-hidden h-100 d-flex flex-column ${
        featured ? 'hs-company-brand-featured' : ''
      }`}
    >
      <CompanyCover company={company} aspect={featured ? 'wide' : 'card'} />

      <div className="p-4 d-flex flex-column justify-content-between flex-grow-1">
        <div>
          <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
            <CompanyLogo company={company} size={featured ? 'lg' : 'md'} />
            {isVerifiedEmployer ? (
              <span className="hs-status-badge hs-status-verified">
                <CheckCircle2 size={13} /> Verified on HireSphere
              </span>
            ) : (
              <span className="hs-brand-badge">Featured Profile</span>
            )}
          </div>

          <h4 className="mb-1">{company.name}</h4>
          <div className="small hs-text-muted fw-semibold mb-2">{company.industry}</div>
          <p className="small mb-3">{company.description}</p>
        </div>

        <div className="pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2 small">
          <span className="hs-text-muted d-inline-flex align-items-center gap-1">
            <MapPin size={14} /> {company.location}
          </span>

          <div className="d-flex align-items-center gap-3">
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                className="fw-semibold d-inline-flex align-items-center gap-1"
              >
                <Globe size={13} /> Website
              </a>
            )}
            {company.careersUrl && (
              <a
                href={company.careersUrl}
                target="_blank"
                rel="noreferrer"
                className="fw-semibold d-inline-flex align-items-center gap-1"
              >
                Careers <ArrowUpRight size={13} />
              </a>
            )}
            {detailLink && (
              <Link to={detailLink} className="fw-bold">
                View Profile →
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default CompanyBrandCard;
