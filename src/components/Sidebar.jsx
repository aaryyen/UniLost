import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart2,
  FileCheck,
  History,
  LayoutDashboard,
  Medal,
  LogOut,
  MapPin,
  PackageSearch,
  Shield,
  UserCircle,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { getUserExperience } from '../services/experienceService';
import AvatarCharacter from './AvatarCharacter';
import './Sidebar.css';

export default function Sidebar({ mobileOpen = false, onClose = () => {} }) {
  const { user, logout } = useAuth();
  const { store } = useExperience();
  const navigate = useNavigate();
  const profile = getUserExperience(store, user, {});

  const items = useMemo(() => {
    const baseItems = [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/report-lost', icon: AlertCircle, label: 'Report Lost' },
      { to: '/report-found', icon: PackageSearch, label: 'Report Found' },
      { to: '/claim', icon: FileCheck, label: 'Claims' },
      { to: '/history', icon: History, label: 'History' },
      { to: '/leaderboard', icon: Medal, label: 'Leaderboard' },
      { to: '/analytics', icon: BarChart2, label: 'Analytics' },
      { to: '/profile', icon: UserCircle, label: 'Profile' },
    ];

    if (user?.role === 'admin') {
      baseItems.push({ to: '/admin', icon: Shield, label: 'Admin' });
    }

    return baseItems;
  }, [user?.role]);

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate('/');
  };

  return (
    <aside className={`sidebar ${mobileOpen ? 'sidebar--mobile-open' : ''}`}>
      <div className="sidebar__header">
        <Link to="/" className="sidebar__logo" onClick={onClose}>
          <span className="sidebar__logo-icon"><MapPin size={18} /></span>
          <span className="sidebar__logo-text">Uni<strong>Lost</strong></span>
        </Link>

        <button type="button" className="sidebar__close" onClick={onClose} aria-label="Close sidebar">
          <X size={18} />
        </button>
      </div>

      <div className="sidebar__intro">
        <span className="sidebar__eyebrow">Workspace</span>
        <p>Track reports, claims, and recovery activity without the old visual clutter.</p>
      </div>

      <nav className="sidebar__nav" aria-label="Dashboard navigation">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
            onClick={onClose}
          >
            {({ isActive }) => (
              <>
                <span className="sidebar__item-icon"><Icon size={18} /></span>
                <span className="sidebar__item-label">{label}</span>
                {isActive && (
                  <motion.span
                    className="sidebar__item-glow"
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user">
          <div className="sidebar__avatar">
            <AvatarCharacter profile={profile} size="sm" />
          </div>
          <div className="sidebar__user-copy">
            <strong>{user?.name || 'Student'}</strong>
            <span>{user?.role || 'user'}</span>
          </div>
          <button type="button" className="sidebar__logout" onClick={handleLogout} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
