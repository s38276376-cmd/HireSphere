import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ page, totalPages, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <nav aria-label="Pagination" className="d-flex justify-content-center align-items-center gap-2 mt-4">
      <button
        type="button"
        className="hs-btn-outline hs-btn-sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft size={16} />
        Prev
      </button>

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          className={`hs-btn-sm ${p === page ? 'hs-btn-primary' : 'hs-btn-outline'}`}
          onClick={() => onPageChange(p)}
        >
          {p}
        </button>
      ))}

      <button
        type="button"
        className="hs-btn-outline hs-btn-sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ChevronRight size={16} />
      </button>
    </nav>
  );
};

export default Pagination;
