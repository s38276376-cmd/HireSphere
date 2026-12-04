import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Sparkles,
} from 'lucide-react';
import CompanyLogo from './CompanyLogo';

const getRelativePosted = (createdAt) => {
  if (!createdAt) return '';
  const diffDays = Math.max(
    0,
    Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000)
  );
  if (diffDays === 0) return 'Posted today';
  if (diffDays === 1) return 'Posted 1 day ago';
  return `Posted ${diffDays} days ago`;
};

export const JobCard = ({
  job,
  onToggleSave,
  savingId = null,
  onSelectPreview = null,
  isSelected = false,
  compact = false,
  jobDetailBasePath = '/jobs',
  cardLinkTo = null,
}) => {
  const company = job.companyId || {};
  const companyName = company.name || 'HireSphere Employer';
  const expText =
    job.experienceMinYears !== undefined && job.experienceMaxYears !== undefined
      ? `${job.experienceMinYears}–${job.experienceMaxYears} yrs`
      : job.experienceLevel;

  const isWholeCardLink = Boolean(cardLinkTo);
  const isInteractivePreview = !isWholeCardLink && Boolean(onSelectPreview);

  const handleCardClick = () => {
    if (onSelectPreview) {
      onSelectPreview(job);
    }
  };

  const handleCardKeyDown = (e) => {
    if (!onSelectPreview) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectPreview(job);
    }
  };

  const cardClassName = `hs-card hs-card-interactive h-100 d-flex flex-column justify-content-between ${
    compact ? 'p-3' : 'p-3 p-md-4'
  } ${isWholeCardLink ? 'hs-job-card-company-link text-decoration-none' : ''} ${
    isInteractivePreview ? 'hs-job-card-clickable' : ''
  } ${isSelected ? 'hs-job-card-selected' : ''}`;

  const cardBody = (
    <>
      <div>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 pe-1">
            <CompanyLogo company={company} size="sm" />
            <div className="min-w-0">
              {!isWholeCardLink && company._id ? (
                <Link
                  to={`/companies/${company._id}`}
                  className="small fw-semibold hs-text-muted d-block text-truncate"
                  onClick={(e) => e.stopPropagation()}
                >
                  {companyName}
                </Link>
              ) : (
                <span className="small fw-semibold hs-text-muted d-block text-truncate">
                  {companyName}
                </span>
              )}
              {job.createdAt && (
                <span className="small hs-text-muted d-block" style={{ fontSize: '12px' }}>
                  {getRelativePosted(job.createdAt)}
                </span>
              )}
            </div>
          </div>

          {!isWholeCardLink && onToggleSave && (
            <button
              type="button"
              className="btn btn-link p-1 text-decoration-none flex-shrink-0"
              aria-label={job.isSaved ? 'Remove from saved jobs' : 'Save job'}
              disabled={savingId === job._id}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(job);
              }}
              style={{
                color: job.isSaved ? 'var(--hs-apricot)' : 'var(--hs-blueberry)',
              }}
            >
              <Bookmark size={18} fill={job.isSaved ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        {isWholeCardLink ? (
          <h5 className="mb-2" style={{ color: 'var(--hs-ink)' }}>
            {job.title}
          </h5>
        ) : (
          <Link
            to={`${jobDetailBasePath}/${job._id}`}
            className="text-decoration-none d-inline-block mb-2"
            style={{ color: 'var(--hs-ink)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h5 className="mb-0">{job.title}</h5>
          </Link>
        )}

        <div className="d-flex flex-wrap align-items-center gap-1 mb-2">

          {job.hasApplied && (
            <span className="hs-status-badge hs-status-selected">
              <CheckCircle2 size={12} />
              Applied
            </span>
          )}
          {job.skillMatch && (
            <span className="hs-status-badge hs-status-review">
              <Sparkles size={12} />
              {job.skillMatch.matchScore}% Match
            </span>
          )}
        </div>

        <div className="small hs-text-muted mb-3 d-flex align-items-center gap-1 text-truncate">
          <MapPin size={13} className="flex-shrink-0" />
          <span className="text-truncate">{job.location}</span>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span className="hs-meta-chip">
            {job.workMode || 'Hybrid'}
          </span>
          <span className="hs-meta-chip">
            <Clock size={12} /> {expText}
          </span>
          <span className="hs-meta-chip">
            <Briefcase size={12} /> {job.jobType}
          </span>
          <span className="hs-meta-chip">
            <IndianRupee size={12} /> {job.salaryDisplay || 'Competitive'}
          </span>
        </div>
      </div>

      {(job.requiredSkills || []).length > 0 && (
        <div className="d-flex flex-wrap gap-1 pt-2 border-top">
          {job.requiredSkills.slice(0, compact ? 3 : 4).map((skill) => (
            <span key={skill} className="hs-skill-chip">
              {skill}
            </span>
          ))}
        </div>
      )}
    </>
  );

  if (isWholeCardLink) {
    return (
      <Link
        to={cardLinkTo}
        className={cardClassName}
        aria-label={`View ${job.title} at ${companyName}`}
      >
        {cardBody}
      </Link>
    );
  }

  return (
    <article
      className={cardClassName}
      onClick={isInteractivePreview ? handleCardClick : undefined}
      onKeyDown={isInteractivePreview ? handleCardKeyDown : undefined}
      role={isInteractivePreview ? 'button' : undefined}
      tabIndex={isInteractivePreview ? 0 : undefined}
      aria-pressed={isInteractivePreview ? isSelected : undefined}
      aria-label={isInteractivePreview ? `Preview ${job.title} at ${companyName}` : undefined}
    >
      {cardBody}
    </article>
  );
};

export default JobCard;
