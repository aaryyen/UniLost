import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cpu, ShieldCheck, Globe, ArrowRight,
  Scan, CheckCircle2, Handshake, Upload,
  Star, ChevronRight
} from 'lucide-react';
import './LandingPage.css';

/* ---- animation helpers ------------------------------------------ */
const fadeUp = {
  hidden:  { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.55, delay: i * 0.1, ease: 'easeOut' },
  }),
};

/* ---- Feature cards data ----------------------------------------- */
const FEATURES = [
  {
    icon: <Cpu size={24} />,
    color: 'blue',
    title: 'AI Image Matching',
    desc: 'Deep-learning embeddings compare lost and found item images with sub-second speed, delivering ranked similarity scores.',
  },
  {
    icon: <ShieldCheck size={24} />,
    color: 'green',
    title: 'Secure Ownership Verification',
    desc: 'Multi-step identity verification using college ID, mobile OTP, and custom ownership questions before any handoff.',
  },
  {
    icon: <Globe size={24} />,
    color: 'teal',
    title: 'Campus-Wide Recovery Network',
    desc: 'Real-time item feed across all campus buildings, smart search filters, and instant match notifications.',
  },
];

/* ---- How it works steps ------------------------------------------ */
const HOW_IT_WORKS = [
  { icon: <Upload size={20} />,       label: 'Upload Report',     desc: 'Student reports item with photo and details' },
  { icon: <Scan size={20} />,         label: 'AI Embedding',      desc: 'System extracts visual and semantic features' },
  { icon: <Cpu size={20} />,          label: 'Similarity Search', desc: 'AI compares against entire campus database' },
  { icon: <Star size={20} />,         label: 'Match Detected',    desc: 'Top matches ranked by confidence score' },
  { icon: <CheckCircle2 size={20} />, label: 'Verification',      desc: 'Owner completes identity verification steps' },
  { icon: <Handshake size={20} />,    label: 'Secure Handoff',    desc: 'Item returned with admin-confirmed receipt' },
];

/* ---- Stats ------------------------------------------------------- */
const STATS = [
  { value: '2,400+', label: 'Items Recovered' },
  { value: '94%',    label: 'Match Accuracy' },
  { value: '48 hrs', label: 'Avg. Recovery Time' },
  { value: '12',     label: 'Campuses Active' },
];

export default function LandingPage() {
  return (
    <div className="landing">

      {/* HERO */}
      <section className="hero">
        <div className="container hero__inner">

          {/* Text column */}
          <motion.div
            className="hero__text"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          >
            <motion.div variants={fadeUp} className="section-label">
              AI-Powered Campus Platform
            </motion.div>

            <motion.h1 variants={fadeUp} className="hero__headline">
              Recover Lost Items{' '}
              <span className="gradient-text">Smarter.</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="hero__subheading">
              AI-powered campus asset recovery system designed for students,
              faculty, and staff. Report, match, verify &mdash; all in one
              secure platform.
            </motion.p>

            <motion.div variants={fadeUp} className="hero__ctas">
              <Link to="/report-lost" className="btn btn-primary btn-lg">
                <Upload size={18} /> Report Lost Item
              </Link>
              <Link to="/report-found" className="btn btn-secondary btn-lg">
                <CheckCircle2 size={18} /> Report Found Item
              </Link>
            </motion.div>

            <motion.div variants={fadeUp} className="hero__trust">
              <span className="hero__trust-dot" />
              Trusted by students at 12+ universities
            </motion.div>
          </motion.div>

          {/* Illustration column */}
          <motion.div
            className="hero__illustration"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <HeroIllustration />
          </motion.div>
        </div>

        {/* Stats bar */}
        <motion.div
          className="hero__stats"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <div className="container">
            <div className="hero__stats-grid">
              {STATS.map((s) => (
                <div key={s.label} className="hero__stat">
                  <span className="hero__stat-value">{s.value}</span>
                  <span className="hero__stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section className="section" id="features">
        <div className="container">
          <motion.div
            className="section-header text-center"
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            variants={fadeUp}
          >
            <div className="section-label">Core Capabilities</div>
            <h2 className="section-title">Built for the Modern Campus</h2>
            <p className="section-subtitle">
              Every feature engineered for speed, security, and simplicity.
            </p>
          </motion.div>

          <div className="grid-3 mt-8">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                className={`feature-card feature-card--${f.color}`}
                initial="hidden" whileInView="visible" viewport={{ once: true }}
                custom={i} variants={fadeUp}
              >
                <div className={`feature-card__icon feature-card__icon--${f.color}`}>
                  {f.icon}
                </div>
                <h3 className="feature-card__title">{f.title}</h3>
                <p className="feature-card__desc">{f.desc}</p>
                <a href="#" className="feature-card__link">
                  Learn more <ChevronRight size={14} />
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section how-it-works" id="how-it-works">
        <div className="container">
          <motion.div
            className="section-header text-center"
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            variants={fadeUp}
          >
            <div className="section-label">The Process</div>
            <h2 className="section-title">How UniLost Works</h2>
            <p className="section-subtitle">
              Six intelligent steps from report to recovery.
            </p>
          </motion.div>

          <div className="hiw-flow mt-8">
            {HOW_IT_WORKS.map((step, i) => (
              <React.Fragment key={step.label}>
                <motion.div
                  className="hiw-step"
                  initial="hidden" whileInView="visible" viewport={{ once: true }}
                  custom={i * 0.5} variants={fadeUp}
                >
                  <div className="hiw-step__num">{String(i + 1).padStart(2, '0')}</div>
                  <div className="hiw-step__icon">{step.icon}</div>
                  <h4 className="hiw-step__label">{step.label}</h4>
                  <p className="hiw-step__desc">{step.desc}</p>
                </motion.div>
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hiw-arrow"><ArrowRight size={18} /></div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BAND */}
      <section className="cta-band">
        <div className="container">
          <motion.div
            className="cta-band__inner"
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            variants={fadeUp}
          >
            <div className="cta-band__text">
              <h2>Ready to find what you&apos;ve lost?</h2>
              <p>Join thousands of students already using UniLost on campus.</p>
            </div>
            <div className="cta-band__actions">
              <Link to="/signup" className="btn btn-primary btn-lg">
                Get Started &mdash; It&apos;s Free <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn btn-ghost btn-lg" style={{ color: 'white' }}>
                Already have an account?
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

/* ---- Inline SVG Illustration ------------------------------------ */
function HeroIllustration() {
  return (
    <div className="hero-svg-wrapper">
      <svg viewBox="0 0 480 380" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-svg">
        {/* Background card */}
        <rect x="40" y="40" width="400" height="300" rx="24" fill="#EBF3FF" />

        {/* Phone mockup */}
        <rect x="160" y="60" width="160" height="260" rx="22" fill="white" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="200" y="72" width="80" height="10" rx="5" fill="#E2E8F0" />
        <circle cx="240" cy="86" r="5" fill="#CBD5E1" />

        {/* Screen content */}
        <rect x="172" y="100" width="136" height="90" rx="10" fill="#EBF3FF" />
        {/* Item image placeholder */}
        <rect x="182" y="110" width="56" height="46" rx="8" fill="#2667CC" opacity="0.2" />
        <circle cx="210" cy="133" r="12" fill="#2667CC" opacity="0.35" />
        {/* Text lines */}
        <rect x="248" y="112" width="48" height="7" rx="3" fill="#CBD5E1" />
        <rect x="248" y="124" width="36" height="7" rx="3" fill="#E2E8F0" />
        <rect x="248" y="136" width="54" height="7" rx="3" fill="#E2E8F0" />

        {/* Match bar 1 - green */}
        <rect x="182" y="206" width="116" height="28" rx="8" fill="white" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="190" y="216" width="60" height="8" rx="4" fill="#10B981" opacity="0.75" />
        <text x="258" y="224" fontSize="8" fill="#10B981" fontWeight="700">87%</text>

        {/* Match bar 2 - orange */}
        <rect x="182" y="240" width="116" height="28" rx="8" fill="white" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="190" y="250" width="42" height="8" rx="4" fill="#F59E0B" opacity="0.75" />
        <text x="240" y="258" fontSize="8" fill="#F59E0B" fontWeight="700">62%</text>

        {/* Match bar 3 - red */}
        <rect x="182" y="274" width="116" height="28" rx="8" fill="white" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="190" y="284" width="28" height="8" rx="4" fill="#EF4444" opacity="0.75" />
        <text x="226" y="292" fontSize="8" fill="#EF4444" fontWeight="700">41%</text>

        {/* AI badge floating */}
        <rect x="280" y="50" width="100" height="36" rx="12" fill="white" filter="url(#shadow)" />
        <circle cx="300" cy="68" r="10" fill="#EBF3FF" />
        <text x="296" y="72" fontSize="10" fill="#2667CC" fontWeight="800">AI</text>
        <text x="316" y="65" fontSize="8" fill="#334155" fontWeight="600">Image</text>
        <text x="316" y="76" fontSize="8" fill="#334155" fontWeight="600">Matched</text>

        {/* Check badge floating */}
        <rect x="60" y="250" width="90" height="36" rx="12" fill="white" filter="url(#shadow)" />
        <circle cx="80" cy="268" r="10" fill="#ECFDF5" />
        <text x="76" y="273" fontSize="12" fill="#10B981">&#x2713;</text>
        <text x="96" y="265" fontSize="7.5" fill="#334155" fontWeight="600">Verified</text>
        <text x="96" y="276" fontSize="7.5" fill="#334155" fontWeight="600">Owner</text>

        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0F2E5A" floodOpacity="0.12" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}
