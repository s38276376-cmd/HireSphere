export const LoadingSpinner = ({ message = 'Loading...' }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center">
      <div
        className="spinner-border mb-3"
        role="status"
        style={{ color: 'var(--hs-apricot)', width: '2.2rem', height: '2.2rem' }}
      >
        <span className="visually-hidden">{message}</span>
      </div>
      <div className="hs-text-muted fw-semibold">{message}</div>
    </div>
  );
};

export default LoadingSpinner;
