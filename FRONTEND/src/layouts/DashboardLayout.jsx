import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Activity,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import BrandLogo from '../components/BrandLogo';
import { logout } from '../redux/authSlice';
import { resolveAssetUrl } from '../services/api';

const ROLE_GROUPS = {
  candidate: [
    {
      label: 'Overview',
      items: [
        { to: '/candidate/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/candidate/jobs', label: 'Find Jobs', icon: Search },
        { to: '/candidate/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
      ],
    },
    {
      label: 'Hiring Journey',
      items: [
        { to: '/candidate/applications', label: 'Applications', icon: Briefcase },
        { to: '/candidate/interviews', label: 'Interviews', icon: Calendar },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/candidate/profile', label: 'Profile & Resume', icon: User },
        { to: '/candidate/notifications', label: 'Notifications', icon: Bell, badge: true },
        { to: '/account', label: 'Account Settings', icon: ShieldCheck },
      ],
    },
  ],
  recruiter: [
    {
      label: 'Overview',
      items: [
        { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
      ],
    },
    {
      label: 'Hiring Operations',
      items: [
        { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase, end: true },
        { to: '/recruiter/jobs/new', label: 'Post a Job', icon: PlusCircle },
        { to: '/recruiter/pipeline', label: 'Candidate Pipeline', icon: Users },
        { to: '/recruiter/interviews', label: 'Interviews & Reviews', icon: Calendar },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/recruiter/notifications', label: 'Notifications', icon: Bell, badge: true },
        { to: '/account', label: 'Account Settings', icon: ShieldCheck },
      ],
    },
  ],
  admin: [
    {
      label: 'Overview',
      items: [
        { to: '/admin/dashboard', label: 'Platform Overview', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Governance',
      items: [
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/companies', label: 'Companies', icon: Building2 },
        { to: '/admin/jobs', label: 'Job Moderation', icon: ShieldCheck },
      ],
    },
    {
      label: 'Trust & Audit',
      items: [
        { to: '/admin/reports', label: 'Reports', icon: FileWarning },
        { to: '/admin/logs', label: 'Activity Logs', icon: Activity },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/account', label: 'Account Settings', icon: ShieldCheck },
      ],
    },
  ],
};

export const DashboardLayout = ({ children }) => {
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const groups = ROLE_GROUPS[user?.role] || ROLE_GROUPS.candidate;

  useEffect(() => {
    if (!drawerOpen) {
      document.body.style.overflow = '';
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    setDrawerOpen(false);
    dispatch(logout());
    navigate('/login');
  };

  const SidebarInner = ({ onNavigate, showClose = false }) => (
    <aside className="hs-sidebar">
      <div className="hs-sidebar-brand">
        <div>
          <BrandLogo light size="sm" />
          <div className="mt-2">
            <span className="hs-sidebar-role-tag">{user?.role} workspace</span>
          </div>
        </div>
        {showClose && (
          <button
            type="button"
            className="btn btn-link text-white p-1"
            aria-label="Close workspace navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="hs-sidebar-groups">
        {groups.map((group) => (
          <div key={group.label} className="hs-sidebar-group">
            <div className="hs-sidebar-group-label">{group.label}</div>
            <nav className="hs-sidebar-nav" aria-label={group.label}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={Boolean(item.end)}
                    onClick={onNavigate}
                    className={({ isActive }) => `hs-sidebar-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span className="flex-grow-1 text-truncate">{item.label}</span>
                    {item.badge && unreadCount > 0 && (
                      <span className="hs-sidebar-badge">{unreadCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="hs-sidebar-account">
        <div className="d-flex align-items-center gap-2 mb-3 px-1">
          <div className="hs-sidebar-avatar">
            {user?.avatar ? (
              <img src={resolveAssetUrl(user.avatar)} alt={user.name} />
            ) : (
              user?.name?.charAt(0).toUpperCase() || 'U'
            )}
          </div>
          <div className="min-w-0">
            <div className="fw-semibold small text-white text-truncate">{user?.name}</div>
            <div className="text-truncate" style={{ fontSize: '11px', color: '#DCC7AA' }}>
              {user?.email}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="hs-sidebar-link w-100 border-0 bg-transparent text-start"
        >
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <Navbar />
      <div className="hs-dashboard-wrapper">
        <div className="container">
          {/* Mobile Workspace Trigger */}
          <div className="dashboard-mobile-bar d-lg-none">
            <button
              type="button"
              className="hs-btn-secondary hs-btn-sm"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={16} />
              <span>Workspace Menu</span>
            </button>
            <span className="hs-brand-badge text-capitalize">{user?.role} Workspace</span>
          </div>

          <div className="hs-dashboard-frame">
            <div className="hs-sidebar-desktop">
              <SidebarInner />
            </div>
            <main className="hs-dashboard-main">{children}</main>
          </div>
        </div>
      </div>

      {/* Mobile Slide-In Sidebar Drawer */}
      {drawerOpen && (
        <div
          className="hs-mobile-sidebar-backdrop d-lg-none"
          role="dialog"
          aria-modal="true"
          onClick={() => setDrawerOpen(false)}
        >
          <div className="hs-mobile-sidebar-drawer" onClick={(e) => e.stopPropagation()}>
            <SidebarInner onNavigate={() => setDrawerOpen(false)} showClose />
          </div>
        </div>
      )}
    </>
  );
};

export default DashboardLayout;
