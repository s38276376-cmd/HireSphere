import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { logout } from '../redux/authSlice';
import { markNotificationAsRead } from '../redux/notificationSlice';
import { getRoleHomePath } from '../utils/formatters';
import { resolveAssetUrl } from '../services/api';

const NAV_LINKS = [
  { to: '/jobs', label: 'Jobs' },
  { to: '/companies', label: 'Companies' },
  { to: '/for-recruiters', label: 'For Recruiters' },
  { to: '/resources', label: 'Resources' },
  { to: '/about', label: 'About' },
];

const getVisibleNavLinks = (role) => {
  if (role === 'candidate') {
    return NAV_LINKS.filter(
      (item) =>
        !['/for-recruiters', '/resources', '/about'].includes(item.to)
    );
  }

  return NAV_LINKS;
};

export const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const actionsRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setUserMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    dispatch(logout());
    setUserMenuOpen(false);
    setMobileOpen(false);
    navigate('/login');
  };

  const handleNotificationClick = (item) => {
    if (!item.isRead) {
      dispatch(markNotificationAsRead(item._id));
    }
    setNotifOpen(false);
    if (item.link) navigate(item.link);
  };

  const notificationsPath =
    user?.role === 'candidate'
      ? '/candidate/notifications'
      : user?.role === 'recruiter'
      ? '/recruiter/notifications'
      : '/admin/dashboard';

  return (
    <>
      <header className="hs-navbar">
        <div className="container">
          <div className="d-flex align-items-center justify-content-between gap-2 gap-md-3">
            <Link to="/" className="text-decoration-none flex-shrink-0">
              <BrandLogo />
            </Link>

           <nav className="d-none d-lg-flex align-items-center gap-1" aria-label="Main navigation">
  {getVisibleNavLinks(user?.role).map((item) => (
    <NavLink key={item.to} to={item.to} className="hs-nav-link">
      {item.label}
    </NavLink>
  ))}
</nav>

            <div className="d-flex align-items-center gap-2" ref={actionsRef}>
              {user ? (
                <>
                  {/* Notifications Bell */}
                  <div className="position-relative">
                    <button
                      type="button"
                      className="btn btn-link position-relative p-2 text-dark"
                      aria-label="Notifications"
                      aria-expanded={notifOpen}
                      onClick={() => {
                        setNotifOpen((prev) => !prev);
                        setUserMenuOpen(false);
                      }}
                    >
                      <Bell size={20} />
                      {unreadCount > 0 && <span className="hs-notif-dot">{unreadCount}</span>}
                    </button>

                    {notifOpen && (
                      <div
                        className="hs-card hs-notif-popover p-3 shadow-lg"
                      >
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="fw-bold small">Notifications</span>
                          <Link
                            to={notificationsPath}
                            className="small fw-semibold"
                            onClick={() => setNotifOpen(false)}
                          >
                            View all
                          </Link>
                        </div>
                        {notifications.length === 0 ? (
                          <div className="small hs-text-muted py-3 text-center">
                            You are all caught up.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {notifications.slice(0, 5).map((n) => (
                              <button
                                key={n._id}
                                type="button"
                                onClick={() => handleNotificationClick(n)}
                                className={`text-start btn btn-sm p-2 rounded-3 border ${
                                  n.isRead ? 'bg-white' : 'bg-light border-warning'
                                }`}
                              >
                                <div className="fw-semibold small text-dark">{n.title}</div>
                                <div className="small hs-text-muted text-truncate">{n.message}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* User Menu */}
                  <div className="position-relative">
                    <button
                      type="button"
                      className="hs-btn-outline hs-btn-sm"
                      aria-expanded={userMenuOpen}
                      onClick={() => {
                        setUserMenuOpen((prev) => !prev);
                        setNotifOpen(false);
                      }}
                    >
                      {user.avatar ? (
                        <img
                          src={resolveAssetUrl(user.avatar)}
                          alt={user.name}
                          className="rounded-circle"
                          style={{ width: '22px', height: '22px', objectFit: 'cover' }}
                        />
                      ) : (
                        <span
                          className="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold"
                          style={{
                            width: '22px',
                            height: '22px',
                            fontSize: '11px',
                            backgroundColor: 'var(--hs-apricot)',
                          }}
                        >
                          {user.name?.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className="d-none d-sm-inline">{user.name?.split(' ')[0]}</span>
                      <ChevronDown size={14} />
                    </button>

                    {userMenuOpen && (
                      <div
                        className="hs-card position-absolute end-0 mt-2 p-2 shadow-lg"
                        style={{ width: 'min(220px, calc(100vw - 24px))', zIndex: 1060 }}
                      >
                        <div className="px-2 py-1 border-bottom mb-1">
                          <div className="fw-bold small text-truncate">{user.name}</div>
                          <div className="small hs-text-muted text-capitalize">{user.role}</div>
                        </div>
                        <Link
                          to={getRoleHomePath(user.role)}
                          className="d-flex align-items-center gap-2 px-2 py-2 rounded-2 text-dark small fw-semibold"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <LayoutDashboard size={15} />
                          Dashboard
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2 py-2 text-danger fw-semibold"
                        >
                          <LogOut size={15} />
                          Log Out
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="d-none d-lg-flex align-items-center gap-2">
                  <Link to="/login" className="hs-btn-outline hs-btn-sm">
                    Login
                  </Link>
                  <Link to="/register" className="hs-btn-primary hs-btn-sm">
                    Get Started
                  </Link>
                </div>
              )}

              <button
                type="button"
                className="btn btn-link text-dark d-lg-none p-1"
                aria-label="Toggle Menu"
                aria-expanded={mobileOpen}
                onClick={() => {
                  setMobileOpen((prev) => !prev);
                  setNotifOpen(false);
                  setUserMenuOpen(false);
                }}
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Slide-In Navigation Drawer */}
      {mobileOpen && (
        <div
          className="hs-public-drawer-backdrop d-lg-none"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={() => setMobileOpen(false)}
        >
          <aside className="hs-public-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
              <Link to="/" className="text-decoration-none" onClick={() => setMobileOpen(false)}>
                <BrandLogo size="sm" />
              </Link>
              <button
                type="button"
                className="btn btn-link text-dark p-1"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
              >
                <X size={22} />
              </button>
            </div>

            <nav className="d-flex flex-column gap-1 mb-4" aria-label="Mobile links">
             {getVisibleNavLinks(user?.role).map((item) => (
  <NavLink
    key={item.to}
    to={item.to}
    className="hs-nav-link py-2 px-3"
    onClick={() => setMobileOpen(false)}
  >
    {item.label}
  </NavLink>
))}
            </nav>

            {user ? (
              <div className="pt-3 border-top d-flex flex-column gap-2">
                <div className="px-2 py-1 mb-1">
                  <div className="fw-bold small">{user.name}</div>
                  <div className="small hs-text-muted text-capitalize">{user.role}</div>
                </div>
                <Link
                  to={getRoleHomePath(user.role)}
                  className="hs-btn-primary hs-btn-sm w-100"
                  onClick={() => setMobileOpen(false)}
                >
                  <LayoutDashboard size={15} /> Go to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hs-btn-outline hs-btn-sm w-100 text-danger"
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            ) : (
              <div className="pt-3 border-top d-flex flex-column gap-2">
                <Link
                  to="/login"
                  className="hs-btn-outline w-100"
                  onClick={() => setMobileOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hs-btn-primary w-100"
                  onClick={() => setMobileOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
};

export default Navbar;
