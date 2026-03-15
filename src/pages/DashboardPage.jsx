import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle, PackageSearch, FileCheck, History,
  TrendingUp, Plus, ArrowRight, Clock, CheckCircle2, XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import itemService from '../services/itemService';
import { timeAgo } from '../utils/formatDate';
import './DashboardPage.css';

const QUICK_ACTIONS = [
  { to: '/report-lost',  icon: AlertCircle,   label: 'Report Lost Item',  color: 'blue' },
  { to: '/report-found', icon: PackageSearch, label: 'Report Found Item', color: 'green' },
  { to: '/claim',        icon: FileCheck,     label: 'My Claims',         color: 'orange' },
  { to: '/history',      icon: History,       label: 'View History',      color: 'teal' },
];

const RECENT = [
  { id: 1, type: 'lost',  title: 'MacBook Pro 14"',   location: 'Library 2/F',  status: 'matched',  date: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: 2, type: 'found', title: 'Black Backpack',     location: 'Main Gate',    status: 'open',     date: new Date(Date.now() - 86400000 * 4).toISOString() },
  { id: 3, type: 'lost',  title: 'Student ID Card',    location: 'Cafeteria',    status: 'verified', date: new Date(Date.now() - 86400000 * 6).toISOString() },
];

const statusIcon = (s) => ({
  matched:  <CheckCircle2 size={14} className="status-icon green" />,
  verified: <CheckCircle2 size={14} className="status-icon green" />,
  open:     <Clock        size={14} className="status-icon orange" />,
  rejected: <XCircle      size={14} className="status-icon red"   />,
}[s] || <Clock size={14} className="status-icon gray" />);

const statusBadge = (s) => ({
  matched:  'badge-blue',
  verified: 'badge-green',
  open:     'badge-orange',
  rejected: 'badge-red',
}[s] || 'badge-gray');

export default function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState({ itemsReported: 0, matchesFound: 0, claimsVerified: 0, recoveryRate: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    itemService.getAnalytics()
      .then((r) => setAnalytics(r))
      .finally(() => setStatsLoading(false));
  }, []);

  const STATS = [
    { label: 'Items Reported', value: analytics.itemsReported, icon: <AlertCircle size={20} />, color: 'blue',   suffix: '' },
    { label: 'Matches Found',  value: analytics.matchesFound,  icon: <TrendingUp   size={20} />, color: 'green',  suffix: '' },
    { label: 'Claims Verified',value: analytics.claimsVerified,icon: <FileCheck    size={20} />, color: 'orange', suffix: '' },
    { label: 'Recovery Rate',  value: analytics.recoveryRate,  icon: <CheckCircle2 size={20} />, color: 'teal',   suffix: '%' },
  ];

  const fadeUp = (i) => ({
    initial:   { opacity: 0, y: 20 },
    animate:   { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay: i * 0.08 },
  });

  return (
    <div className="dash-page">
      {/* Welcome */}
      <motion.div className="dash-welcome" {...fadeUp(0)}>
        <div>
          <h1 className="dash-welcome__title">
            Good morning, {user?.name?.split(' ')[0] || 'Student'} 👋
          </h1>
          <p className="dash-welcome__sub">Here's your campus recovery overview.</p>
        </div>
        <Link to="/report-lost" className="btn btn-primary">
          <Plus size={16} /> Report Item
        </Link>
      </motion.div>

      {/* Stats */}
      <div className="dash-stats">
        {STATS.map((s, i) => (
          <motion.div key={s.label} className={`stat-card stat-card--${s.color}`} {...fadeUp(i + 1)}>
            <div className={`stat-card__icon stat-card__icon--${s.color}`}>{s.icon}</div>
            <div className="stat-card__body">
              <div className="stat-card__value">
                {statsLoading ? <span className="stat-skeleton" /> : `${s.value}${s.suffix}`}
              </div>
              <div className="stat-card__label">{s.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <motion.div {...fadeUp(5)}>
        <h2 className="dash-section-title">Quick Actions</h2>
        <div className="dash-actions">
          {QUICK_ACTIONS.map((a) => (
            <Link key={a.to} to={a.to} className={`action-card action-card--${a.color}`}>
              <span className={`action-card__icon action-card__icon--${a.color}`}><a.icon size={20}/></span>
              <span className="action-card__label">{a.label}</span>
              <ArrowRight size={15} className="action-card__arrow" />
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Recent activity */}
      <motion.div {...fadeUp(6)} className="mt-8">
        <div className="dash-row-header">
          <h2 className="dash-section-title">Recent Activity</h2>
          <Link to="/history" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        <div className="recent-list">
          {RECENT.map((r) => (
            <div key={r.id} className="recent-item">
              <div className={`recent-item__type recent-item__type--${r.type}`}>
                {r.type === 'lost' ? <AlertCircle size={14}/> : <PackageSearch size={14}/>}
              </div>
              <div className="recent-item__body">
                <span className="recent-item__title">{r.title}</span>
                <span className="recent-item__loc">{r.location}</span>
              </div>
              <div className="recent-item__meta">
                <span className={`badge ${statusBadge(r.status)}`}>
                  {statusIcon(r.status)} {r.status}
                </span>
                <span className="recent-item__date">{timeAgo(r.date)}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
