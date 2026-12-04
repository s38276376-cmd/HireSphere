import { CheckCircle2, ShieldCheck } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import BrandLogo from './BrandLogo';

/**
 * Editorial two-column authentication container inside PublicLayout.
 * Supports a standard split layout for login/recovery and a 35:65 asymmetric
 * layout (with stacked mobile branding) for longer registration workflows.
 */
export const AuthSplitShell = ({
  kicker,
  headline,
  description,
  highlights = [],
  footnote = 'Verified companies · Structured 100-point rubrics · Transparent status tracking',
  asymmetric = false,
  children,
}) => {
  const brandContent = (
    <div className={asymmetric ? 'hs-auth-brand-inner' : 'd-flex flex-column justify-content-between h-100'}>
      <div>
        <div className={asymmetric ? 'mb-3' : 'mb-4'}>
          <BrandLogo light />
        </div>

        {kicker && <span className="hs-kicker hs-auth-kicker mb-2">{kicker}</span>}
        <h2 className={`hs-auth-brand-title ${asymmetric ? 'mb-2' : 'mb-3'}`}>{headline}</h2>
        <p className={`hs-auth-brand-copy ${asymmetric ? 'mb-3' : 'mb-4'}`}>{description}</p>

        {highlights.length > 0 && (
          <ul className={`list-unstyled d-flex flex-column ${asymmetric ? 'gap-2' : 'gap-3'} mb-0`}>
            {highlights.map((item) => (
              <li key={item} className="d-flex align-items-start gap-2 hs-auth-highlight">
                <CheckCircle2
                  size={16}
                  className="flex-shrink-0 mt-1"
                  style={{ color: 'var(--hs-apricot)' }}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

     <div
  className={`hs-auth-brand-footer ${
    asymmetric ? 'pt-3 mt-2' : 'pt-4 mt-4'
  } d-flex align-items-center gap-2`}
>
        <ShieldCheck size={16} style={{ color: 'var(--hs-citrus)' }} className="flex-shrink-0" />
        <span>{footnote}</span>
      </div>
    </div>
  );

  return (
    <PublicLayout>
      <section className="hs-auth-section">
        <div className="container">
          {asymmetric ? (
            <div className="hs-auth-shell hs-auth-shell-asymmetric">
              <div className="hs-auth-brand-panel hs-auth-brand-asymmetric">
                {brandContent}
              </div>
              <div className="hs-auth-form-panel hs-auth-form-asymmetric">{children}</div>
            </div>
          ) : (
            <div className="hs-auth-shell row g-0 overflow-hidden">
              <div className="col-lg-5 d-none d-lg-flex flex-column justify-content-between hs-auth-brand-panel">
                {brandContent}
              </div>
              <div className="col-12 col-lg-7 hs-auth-form-panel">{children}</div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};

export default AuthSplitShell;
