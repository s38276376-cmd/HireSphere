import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'No records match your current view.',
  action = null,
}) => {
  return (
    <div className="hs-card text-center py-5 px-4">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{
          width: '56px',
          height: '56px',
          backgroundColor: 'var(--hs-bg-alt)',
          color: 'var(--hs-apricot)',
        }}
      >
        <Icon size={26} />
      </div>
      <h4 className="mb-2">{title}</h4>
      <p className="hs-text-muted mx-auto mb-3" style={{ maxWidth: '460px' }}>
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
};

export default EmptyState;
