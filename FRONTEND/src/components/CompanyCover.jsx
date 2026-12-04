import { useState } from 'react';
import heroArchitecture from '../assets/hero-architecture.png';
import { getCuratedCompanyByName } from '../config/companyCatalogue';
import { resolveAssetUrl } from '../services/api';

/**
 * Reusable company cover photograph component.
 * Resolves company-specific cover imagery from the centralised catalogue or
 * uploaded employer banner, with a clean fallback when unavailable.
 */
export const CompanyCover = ({
  company,
  src,
  alt,
  aspect = 'wide',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const displayName = company?.name || 'Employer';
  const curated = getCuratedCompanyByName(displayName);

  const rawSrc = src || company?.coverImage || curated?.coverImage || '';
  const finalSrc = rawSrc ? resolveAssetUrl(rawSrc) : heroArchitecture;
  const aspectClass =
    aspect === 'banner'
      ? 'hs-company-cover-banner'
      : aspect === 'card'
      ? 'hs-company-cover-card'
      : 'hs-company-cover-wide';

  return (
    <div className={`hs-company-cover-frame ${aspectClass} ${className}`}>
      <img
        src={failed ? heroArchitecture : finalSrc}
        alt={alt || curated?.coverAlt || `${displayName} operations`}
        className="hs-company-cover-img"
        onError={() => setFailed(true)}
      />
    </div>
  );
};

export default CompanyCover;
