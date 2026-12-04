import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import EmptyState from '../../components/EmptyState';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../redux/notificationSlice';
import { formatDate } from '../../utils/formatters';

export const NotificationsPage = () => {
  const dispatch = useDispatch();
  const { items, unreadCount } = useSelector((state) => state.notifications);

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[{ label: 'Notifications' }]}
        title="Notifications"
        subtitle="Real-time alerts for application statuses, interviews, and approvals."
        actions={
          unreadCount > 0 && (
            <button
              type="button"
              className="hs-btn-outline hs-btn-sm"
              onClick={() => dispatch(markAllNotificationsAsRead())}
            >
              <CheckCheck size={15} />
              Mark All Read
            </button>
          )
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive real-time alerts here when recruitment events happen."
        />
      ) : (
        <div className="d-flex flex-column gap-2">
          {items.map((n) => (
            <div
              key={n._id}
              className={`hs-card p-3 ${n.isRead ? '' : 'border-warning'}`}
            >
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-bold">{n.title}</span>
                    {!n.isRead && (
                      <span className="hs-status-badge hs-status-review">Unread</span>
                    )}
                  </div>
                  <p className="small mb-1 mt-1">{n.message}</p>
                  <div className="small hs-text-muted">{formatDate(n.createdAt)}</div>
                </div>
                <div className="d-flex gap-2">
                  {n.link && (
                    <Link
                      to={n.link}
                      className="hs-btn-outline hs-btn-sm"
                      onClick={() => !n.isRead && dispatch(markNotificationAsRead(n._id))}
                    >
                      Open
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      className="hs-btn-primary hs-btn-sm"
                      onClick={() => dispatch(markNotificationAsRead(n._id))}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default NotificationsPage;
