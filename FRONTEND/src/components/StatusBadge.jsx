const STATUS_CLASS_MAP = {
  Applied: 'hs-status-applied',
  'Under Review': 'hs-status-review',
  Shortlisted: 'hs-status-shortlisted',
  'Aptitude Round': 'hs-status-aptitude',
  'Technical Round': 'hs-status-technical',
  'Interview Scheduled': 'hs-status-scheduled',
  Selected: 'hs-status-selected',
  Rejected: 'hs-status-rejected',
  Withdrawn: 'hs-status-withdrawn',
  Active: 'hs-status-active',
  Closed: 'hs-status-closed',
  Draft: 'hs-status-applied',
  'Pending Approval': 'hs-status-pending',
  Scheduled: 'hs-status-scheduled',
  Rescheduled: 'hs-status-rescheduled',
  Completed: 'hs-status-completed',
  Cancelled: 'hs-status-cancelled',
  'Meet Link Ready': 'hs-status-active',
  'Conference Pending': 'hs-status-pending',
  'Pending Connection': 'hs-status-pending',
  'Invalid Link': 'hs-status-rejected',
  missing_scope: 'hs-status-rejected',
  'In-Person': 'hs-status-applied',
  Phone: 'hs-status-review',
  verified: 'hs-status-verified',
  pending: 'hs-status-pending',
  Pending: 'hs-status-pending',
  'Aptitude Evaluation Pending': 'hs-status-applied',
  'Technical Interview Pending': 'hs-status-review',
  'HR Interview Pending': 'hs-status-scheduled',
  rejected: 'hs-status-rejected',
  active: 'hs-status-active',
  suspended: 'hs-status-suspended',
  deactivated: 'hs-status-closed',
  Open: 'hs-status-review',
  Reviewed: 'hs-status-scheduled',
  Resolved: 'hs-status-selected',
  Dismissed: 'hs-status-applied',
};

const STATUS_LABEL_MAP = {
  verified: 'Verified',
  pending: 'Pending',
  rejected: 'Rejected',
  active: 'Active',
  suspended: 'Suspended',
  deactivated: 'Deactivated',
};

export const StatusBadge = ({ status }) => {
  const cls = STATUS_CLASS_MAP[status] || 'hs-status-applied';
  const label = STATUS_LABEL_MAP[status] || status;
  return <span className={`hs-status-badge ${cls}`}>{label}</span>;
};

export default StatusBadge;
