import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Mail, Github, Heart } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          {/* Brand */}
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              <span className="footer__logo-icon"><MapPin size={16} /></span>
              <span>Uni<strong>Lost</strong></span>
            </Link>
            <p className="footer__tagline">
              AI-powered campus asset recovery system for modern universities.
            </p>
          </div>

          {/* Links */}
          <div className="footer__col">
            <h4 className="footer__col-title">Platform</h4>
            <ul className="footer__links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/login">Log In</Link></li>
              <li><Link to="/signup">Sign Up</Link></li>
              <li><Link to="/dashboard">Dashboard</Link></li>
            </ul>
          </div>

          <div className="footer__col">
            <h4 className="footer__col-title">Features</h4>
            <ul className="footer__links">
              <li><a href="#">AI Image Matching</a></li>
              <li><a href="#">Ownership Verification</a></li>
              <li><a href="#">Campus Network</a></li>
              <li><a href="/admin">Admin Panel</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="footer__col">
            <h4 className="footer__col-title">Contact</h4>
            <ul className="footer__links">
              <li>
                <a href="mailto:unilost@university.edu" className="footer__contact">
                  <Mail size={14} /> unilost@university.edu
                </a>
              </li>
              <li>
                <a href="https://github.com" target="_blank" rel="noreferrer" className="footer__contact">
                  <Github size={14} /> GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__copy">
            &copy; 2024 UniLost &middot; Built with <Heart size={12} className="footer__heart" /> by{' '}
            <strong>Aryan Singh</strong> &amp; Team &middot;{' '}
            <strong>University Engineering College</strong>
          </p>
        </div>
      </div>
    </footer>
  );
}
