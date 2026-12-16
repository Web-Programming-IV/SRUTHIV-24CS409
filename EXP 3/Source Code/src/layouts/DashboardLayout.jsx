import { useState } from 'react';
import { FaBusAlt, FaBars, FaSignOutAlt, FaBell, FaTimes } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function DashboardLayout({ title, subtitle, navItems, activeTab, onTabChange, unreadCount = 0, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <FaBusAlt />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem', letterSpacing: '-0.02em' }}>CampusRide QR</div>
            <div style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.68)', textTransform: 'uppercase' }}>
              {user?.role} Portal
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn btn-sm"
            onClick={() => setSidebarOpen(false)}
            style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: '#fff' }}
          >
            <FaTimes />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => {
                onTabChange(item.id);
                setSidebarOpen(false);
              }}
            >
              <span style={{ fontSize: '1rem', display: 'flex' }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge > 0 && (
                <span className="badge badge-danger" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div style={{ paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 2 }}>{user?.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)', marginBottom: 10 }}>
            {user?.email}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="nav-item"
            style={{ background: 'rgba(220, 38, 38, 0.18)', color: '#fecaca' }}
          >
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
            >
              <FaBars />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700, color: 'var(--navy-800)' }}>
                {title}
              </h1>
              {subtitle && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{subtitle}</div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onTabChange('notifications')}
              title="Notifications"
            >
              <FaBell />
              {unreadCount > 0 && <span className="badge badge-danger">{unreadCount}</span>}
            </button>
            <span className="badge badge-teal" style={{ textTransform: 'capitalize' }}>
              {user?.role}
            </span>
          </div>
        </header>

        <main className="content-body">{children}</main>
      </div>
    </div>
  );
}
