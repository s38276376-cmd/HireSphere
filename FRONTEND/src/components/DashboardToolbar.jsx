export const DashboardToolbar = ({ children, className = '' }) => {
  return (
    <div className={`dashboard-toolbar ${className}`.trim()}>
      {children}
    </div>
  );
};

export default DashboardToolbar;
