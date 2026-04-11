import React, { useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import AvatarCharacter from '../components/AvatarCharacter';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { getUserExperience } from '../services/experienceService';
import './DashboardLayout.css';

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { store } = useExperience();
  const navigate = useNavigate();

  const profile = useMemo(() => getUserExperience(store, user, {}), [store, user]);

  const navItems = useMemo(() => {
    const items = [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/report-lost', label: 'Report' },
      { to: '/claim', label: 'Claims' },
      { to: '/history', label: 'History' },
      { to: '/contributors', label: 'Contributors' },
      { to: '/profile', label: 'Profile' },
    ];

    if (user?.role === 'admin') {
      items.push({ to: '/admin', label: 'Admin' });
    }

    return items;
  }, [user?.role]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="dash-layout">
      <header className="dash-shell">
        <div className="dash-shell__inner">
          <Link to="/dashboard" className="dash-shell__brand">
            UniLost
          </Link>

          <nav className="dash-shell__nav" aria-label="Primary">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `dash-shell__link ${isActive ? 'dash-shell__link--active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="dash-shell__actions">
            <Link to="/profile" className="dash-shell__profile">
              <AvatarCharacter profile={profile} size="sm" />
              <div className="dash-shell__profile-copy">
                <strong>{user?.name || 'Campus Member'}</strong>
                <span>{user?.role === 'admin' ? 'Admin' : 'User'}</span>
              </div>
            </Link>

            <button type="button" className="dash-shell__logout" onClick={handleLogout}>
              Sign out
            </button>

            <button
              type="button"
              className="dash-shell__menu"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="dash-shell__mobile">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `dash-shell__mobile-link ${isActive ? 'dash-shell__mobile-link--active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </NavLink>
            ))}
            <button type="button" className="dash-shell__mobile-logout" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="dash-layout__main">
        <Outlet />
      </main>
    </div>
  );
}
