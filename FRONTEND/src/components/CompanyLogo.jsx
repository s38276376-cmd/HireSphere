import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { getCuratedCompanyByName } from '../config/companyCatalogue';
import { resolveAssetUrl } from '../services/api';

/**
 * Reusable company logo component.
 * Prioritizes official curated SVG/PNG assets or employer-uploaded logos
 * and preserves natural proportions without distorting or falling back
 * to arbitrary coloured letter avatars.
 */
export const CompanyLogo = ({
  company,
  name,
  logoUrl,
  variant = 'wordmark',
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const displayName = company?.name || name || 'Employer';
  const curated = getCuratedCompanyByName(displayName);
  const uploadedUrl = logoUrl || company?.logo;

  const resolvedSrc = uploadedUrl
    ? resolveAssetUrl(uploadedUrl)
    : curated
    ? variant === 'mark' && curated.mark
      ? curated.mark
      : curated.logo
    : '';

  const sizeClass =
    size === 'lg'
      ? 'hs-company-logo-frame-lg'
      : size === 'sm'
      ? 'hs-company-logo-frame-sm'
      : 'hs-company-logo-frame-md';

  const hasImage = Boolean(resolvedSrc && !imgFailed);

  return (
    <div
      className={`hs-company-logo-frame ${sizeClass} ${
        hasImage ? '' : 'hs-company-logo-frame-fallback'
      } ${className}`}
    >
      {resolvedSrc && !imgFailed ? (
        <img
          src={resolvedSrc}
          alt={`${displayName} logo`}
          className="hs-company-logo-img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <Building2
          size={size === 'lg' ? 28 : size === 'sm' ? 18 : 22}
          className="hs-text-muted"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export default CompanyLogo;
