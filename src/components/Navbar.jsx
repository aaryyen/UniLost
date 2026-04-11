import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Menu, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navLinks = useMemo(() => ([
    { label: 'Home', type: 'route', to: '/' },
    { label: 'Features', type: 'section', id: 'features' },
    { label: 'How It Works', type: 'section', id: 'how-it-works' },
  ]), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (location.pathname === '/' && location.hash) {
      const sectionId = location.hash.replace('#', '');
      const scrollTarget = () => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      const timeout = window.setTimeout(scrollTarget, 80);
      return () => window.clearTimeout(timeout);
    }

    return undefined;
  }, [location.hash, location.pathname]);

  const goToSection = (sectionId) => {
    setMobileOpen(false);

    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }

    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const handleRoute = (to) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-icon">
            <MapPin size={18} />
          </span>
          <span className="navbar__logo-text">Uni<strong>Lost</strong></span>
        </Link>

        <nav className="navbar__links" aria-label="Primary">
          {navLinks.map((link) => (
            link.type === 'section' ? (
              <button
                key={link.id}
                type="button"
                className="navbar__link"
                onClick={() => goToSection(link.id)}
              >
                {link.label}
              </button>
            ) : (
              <button
                key={link.to}
                type="button"
                className={`navbar__link ${location.pathname === link.to ? 'navbar__link--active' : ''}`}
                onClick={() => handleRoute(link.to)}
              >
                {link.label}
              </button>
            )
          ))}
        </nav>

        <div className="navbar__actions">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="btn btn-ghost btn-sm">Dashboard</Link>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="navbar__burger"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="navbar__mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
          >
            {navLinks.map((link) => (
              link.type === 'section' ? (
                <button
                  key={link.id}
                  type="button"
                  className="navbar__mobile-link"
                  onClick={() => goToSection(link.id)}
                >
                  {link.label}
                </button>
              ) : (
                <button
                  key={link.to}
                  type="button"
                  className="navbar__mobile-link"
                  onClick={() => handleRoute(link.to)}
                >
                  {link.label}
                </button>
              )
            ))}

            <div className="navbar__mobile-actions">
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" className="btn btn-ghost w-full" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                  <button type="button" onClick={handleLogout} className="btn btn-secondary w-full">Sign Out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost w-full" onClick={() => setMobileOpen(false)}>Log In</Link>
                  <Link to="/signup" className="btn btn-primary w-full" onClick={() => setMobileOpen(false)}>Sign Up</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
