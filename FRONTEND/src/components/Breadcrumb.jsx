import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export const Breadcrumb = ({ items = [] }) => {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className="dashboard-breadcrumb">
      <ol className="d-flex flex-wrap align-items-center gap-1 list-unstyled mb-0 small">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.label} className="d-inline-flex align-items-center gap-1">
              {idx > 0 && <ChevronRight size={14} className="hs-text-muted" aria-hidden="true" />}
              {item.to && !isLast ? (
                <Link to={item.to} className="fw-semibold hs-text-muted">
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? 'fw-semibold text-dark' : 'hs-text-muted'}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
