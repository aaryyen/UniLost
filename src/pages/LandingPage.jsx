import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Search, ShieldCheck, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const STEPS = ['Report', 'Match', 'Claim'];

const pageVariants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const overview = [
  { label: 'Reports', value: 'No activity yet' },
  { label: 'Found', value: 'No activity yet' },
  { label: 'Recovery', value: '0%' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <motion.div className="landing" initial="hidden" animate="show" variants={pageVariants}>
      <section className="hero">
        <div className="container hero__inner">
          <motion.div className="hero__content" variants={itemVariants}>
            <div className="eyebrow">UniLost</div>
            <h1 className="hero__headline">Lost and found</h1>

            <div className="hero__actions">
              <Link to={isAuthenticated ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                {isAuthenticated ? 'Dashboard' : 'Create account'}
                <ArrowRight size={14} />
              </Link>
              <Link to={isAuthenticated ? '/report-lost' : '/login'} className="btn btn-secondary btn-lg">
                {isAuthenticated ? 'Report' : 'Log in'}
              </Link>
            </div>

            <motion.div className="hero__steps" id="how-it-works" variants={pageVariants}>
              {STEPS.map((step) => (
                <motion.div key={step} className="hero__step" variants={itemVariants}>{step}</motion.div>
              ))}
            </motion.div>
          </motion.div>

          <motion.div className="hero__panel" variants={itemVariants}>
            <motion.div className="hero__overview" variants={pageVariants}>
              {overview.map((item) => (
                <motion.div key={item.label} className="hero__overview-item" variants={itemVariants}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </motion.div>
              ))}
            </motion.div>

            <motion.div className="hero__signals" id="features" variants={pageVariants}>
              <motion.div className="hero__signal" variants={itemVariants}>
                <Upload size={15} />
                <span>Report</span>
              </motion.div>
              <motion.div className="hero__signal" variants={itemVariants}>
                <Search size={15} />
                <span>Match</span>
              </motion.div>
              <motion.div className="hero__signal" variants={itemVariants}>
                <ShieldCheck size={15} />
                <span>Verify</span>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </motion.div>
  );
}
