import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Menu, X, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const [scrolled,     setScrolled]     = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/',           label: 'Home' },
    { to: '/#how-it-works', label: 'How It Works' },
    { to: '/#features', label: 'Features' },
  ];

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-icon"><MapPin size={20} /></span>
          <span className="navbar__logo-text">Uni<strong>Lost</strong></span>
        </Link>

        {/* Desktop links */}
        <nav className="navbar__links">
          {navLinks.map((l) => (
            <a key={l.to} href={l.to} className="navbar__link">{l.label}</a>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="navbar__actions">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="btn btn-ghost btn-sm">Dashboard</Link>
              <button onClick={handleLogout} className="btn btn-secondary btn-sm">Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login"  className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="navbar__burger" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="navbar__mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {navLinks.map((l) => (
              <a key={l.to} href={l.to} className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>
                {l.label}
              </a>
            ))}
            <hr className="divider" />
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="btn btn-ghost w-full" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                <button onClick={handleLogout} className="btn btn-secondary w-full">Sign Out</button>
              </>
            ) : (
              <>
                <Link to="/login"  className="btn btn-ghost w-full"   onClick={() => setMobileOpen(false)}>Log In</Link>
                <Link to="/signup" className="btn btn-primary w-full"  onClick={() => setMobileOpen(false)}>Sign Up</Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
