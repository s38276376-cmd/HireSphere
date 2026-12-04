import Breadcrumb from './Breadcrumb';

export const DashboardPageHeader = ({
  breadcrumbs = [],
  title,
  subtitle = '',
  leading = null,
  actions = null,
}) => {
  return (
    <div className="dashboard-page-header">
      <Breadcrumb items={breadcrumbs} />
      <div className="dashboard-page-header-row">
        <div className="dashboard-page-header-main">
          {leading && <div className="flex-shrink-0">{leading}</div>}
          <div className="min-w-0">
            <h2 className="hs-page-title mb-1">{title}</h2>
            {subtitle && <p className="hs-page-subtitle mb-0">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="dashboard-page-actions">{actions}</div>}
      </div>
    </div>
  );
};

export default DashboardPageHeader;
