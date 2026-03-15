import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, AlertCircle, PackageSearch,
  FileCheck, History, BarChart2, UserCircle, LogOut, MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/report-lost',  icon: AlertCircle,     label: 'Report Lost' },
  { to: '/report-found', icon: PackageSearch,   label: 'Report Found' },
  { to: '/claim',        icon: FileCheck,       label: 'My Claims' },
  { to: '/history',      icon: History,         label: 'History' },
  { to: '/analytics',    icon: BarChart2,       label: 'Analytics' },
  { to: '/profile',      icon: UserCircle,      label: 'Profile' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <Link to="/" className="sidebar__logo">
        <span className="sidebar__logo-icon"><MapPin size={18} /></span>
        <span className="sidebar__logo-text">Uni<strong>Lost</strong></span>
      </Link>

      {/* Nav items */}
      <nav className="sidebar__nav">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <span className="sidebar__item-icon"><Icon size={18} /></span>
                <span className="sidebar__item-label">{label}</span>
                {isActive && (
                  <motion.span
                    className="sidebar__active-bar"
                    layoutId="active-bar"
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="sidebar__footer">
        <div className="sidebar__user">
          <div className="sidebar__avatar">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="sidebar__user-info">
            <span className="sidebar__user-name">{user?.name || 'Student'}</span>
            <span className="sidebar__user-role">{user?.role || 'Student'}</span>
          </div>
        </div>
        <button className="sidebar__logout" onClick={handleLogout} title="Sign Out">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
