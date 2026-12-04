export const SkeletonDashboard = () => {
  return (
    <div aria-busy="true" aria-label="Loading workspace">
      <div className="mb-4">
        <div className="hs-skeleton mb-2" style={{ width: '240px', height: '28px' }} />
        <div className="hs-skeleton" style={{ width: '360px', height: '18px' }} />
      </div>
      <div className="row g-3 mb-4">
        {[1, 2, 3, 4].map((k) => (
          <div key={k} className="col-6 col-xl-3">
            <div className="hs-stat-card">
              <div className="hs-skeleton mb-2" style={{ width: '60%', height: '16px' }} />
              <div className="hs-skeleton" style={{ width: '40%', height: '30px' }} />
            </div>
          </div>
        ))}
      </div>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="hs-card">
            <div className="hs-skeleton mb-3" style={{ width: '45%', height: '20px' }} />
            <div className="hs-skeleton mb-2" style={{ width: '100%', height: '16px' }} />
            <div className="hs-skeleton mb-2" style={{ width: '92%', height: '16px' }} />
            <div className="hs-skeleton" style={{ width: '78%', height: '16px' }} />
          </div>
        </div>
        <div className="col-lg-4">
          <div className="hs-card">
            <div className="hs-skeleton mb-3" style={{ width: '55%', height: '20px' }} />
            <div className="hs-skeleton mb-2" style={{ width: '100%', height: '48px' }} />
            <div className="hs-skeleton" style={{ width: '100%', height: '48px' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkeletonDashboard;
