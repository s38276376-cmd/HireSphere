import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import JobCard from './JobCard';

const getCardsPerViewForWidth = (width) => {
  if (width >= 992) return 3;
  if (width >= 768) return 2;
  return 1;
};

export const RecommendedJobsCarousel = ({
  jobs = [],
  savingId = null,
  onToggleSave = null,
  jobDetailBasePath = '/candidate/jobs',
  viewAllTo = '/candidate/jobs',
}) => {
  const [cardsPerView, setCardsPerView] = useState(() =>
    typeof window !== 'undefined' ? getCardsPerViewForWidth(window.innerWidth) : 3
  );
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const onResize = () => {
      setCardsPerView(getCardsPerViewForWidth(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const slides = useMemo(() => {
    if (!jobs.length) return [];
    const groups = [];
    for (let i = 0; i < jobs.length; i += cardsPerView) {
      groups.push(jobs.slice(i, i + cardsPerView));
    }
    return groups;
  }, [jobs, cardsPerView]);

  const totalSlides = slides.length;
  const safeSlide = Math.min(activeSlide, Math.max(0, totalSlides - 1));

  return (
    <section className="hs-dash-section">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="mb-1 d-flex align-items-center gap-2">
            <Sparkles size={18} className="hs-text-accent" />
            Recommended For Your Skills
          </h4>
          <p className="small hs-text-muted mb-0">
            Matched against your profile skills and active HireSphere openings.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          {jobs.length > 0 && (
            <div className="d-flex align-items-center gap-2" role="group" aria-label="Recommended jobs navigation">
              <button
                type="button"
                className="hs-carousel-arrow-btn"
                aria-label="Previous recommended jobs"
                disabled={safeSlide <= 0}
                onClick={() => setActiveSlide((prev) => Math.max(0, prev - 1))}
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                className="hs-carousel-arrow-btn"
                aria-label="Next recommended jobs"
                disabled={safeSlide >= totalSlides - 1}
                onClick={() => setActiveSlide((prev) => Math.min(totalSlides - 1, prev + 1))}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          <Link to={viewAllTo} className="hs-btn-outline hs-btn-sm">
            View All →
          </Link>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="hs-card-soft text-center py-4 small hs-text-muted">
          No active skill-matched recommendations available right now.
        </div>
      ) : (
        <div className="hs-carousel-viewport">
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
                      onToggleSave={onToggleSave}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default RecommendedJobsCarousel;
