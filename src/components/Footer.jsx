import React from 'react';
import { Github, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">
            <span className="footer__logo-icon"><MapPin size={16} /></span>
            <span>Uni<strong>Lost</strong></span>
          </Link>
        </div>

        <div className="footer__links">
          <div className="footer__column">
            <h4>App</h4>
            <Link to="/">Home</Link>
            <a href="/#features">Features</a>
            <a href="/#how-it-works">How It Works</a>
          </div>
          <div className="footer__column">
            <h4>Account</h4>
            <Link to="/login">Log In</Link>
            <Link to="/signup">Sign Up</Link>
            <Link to="/dashboard">Dashboard</Link>
          </div>
          <div className="footer__column">
            <h4>Contact</h4>
            <a href="mailto:unilost@university.edu"><Mail size={14} /> unilost@university.edu</a>
            <a href="https://github.com" target="_blank" rel="noreferrer"><Github size={14} /> GitHub Repository</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
