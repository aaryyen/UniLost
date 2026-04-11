import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import { resolveItemDate } from '../services/experienceService';
import { formatDate } from '../utils/formatDate';
import './HistoryPage.css';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'reports', label: 'Reports' },
  { id: 'claims', label: 'Claims' },
  { id: 'lost', label: 'Lost' },
  { id: 'found', label: 'Found' },
];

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

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

function buildHistoryRows(items, claims) {
  const itemRows = items.map((item) => ({
    id: item._id || item.id,
    type: item.type,
    group: 'reports',
    title: item.title || 'Untitled report',
    status: item.status || 'open',
    meta: `${item.category || 'Other'} • ${item.location || 'Location not provided'}`,
    date: resolveItemDate(item),
    href: item.type === 'lost' ? `/claim?reportId=${item._id || item.id}` : `/history?itemId=${item._id || item.id}`,
  }));

  const claimRows = claims.map((claim) => ({
    id: claim._id || claim.id,
    type: 'claims',
    group: 'claims',
    title: claim.itemId?.title || 'Claim submitted',
    status: claim.status || 'pending',
    meta: claim.reportId?.title || 'Matched report',
    date: claim.createdAt,
    href: '/claim',
  }));

  return [...itemRows, ...claimRows].sort(
    (left, right) => new Date(right.date || 0) - new Date(left.date || 0),
  );
}

export default function HistoryPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    Promise.all([
      itemService.getMyItems().catch(() => ({ items: [] })),
      claimService.getMyClaims().catch(() => ({ claims: [] })),
    ])
      .then(([itemsResponse, claimsResponse]) => {
        setItems(itemsResponse.items || []);
        setClaims(claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => buildHistoryRows(items, claims), [claims, items]);
  const highlightedId = searchParams.get('itemId');

  const filteredRows = rows.filter((row) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'reports') return row.group === 'reports';
    if (activeFilter === 'claims') return row.group === 'claims';
    return row.type === activeFilter;
  });

  return (
    <motion.div className="history-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.header className="history-page__header" variants={itemVariants}>
        <div>
          <h1>History</h1>
          <p>Your reports and claim submissions are listed here in one place.</p>
        </div>

        <div className="history-page__filters">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`history-page__filter ${activeFilter === filter.id ? 'history-page__filter--active' : ''}`}
              onClick={() => setActiveFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </motion.header>

      {loading ? (
        <motion.div className="history-page__empty" variants={itemVariants}>
          <span className="history-page__empty-icon"><Inbox size={18} /></span>
          <strong>Loading history</strong>
        </motion.div>
      ) : (filteredRows || []).length === 0 ? (
        <motion.div className="history-page__empty" variants={itemVariants}>
          <span className="history-page__empty-icon"><Inbox size={18} /></span>
          <strong>No activity yet</strong>
          <p>Start by reporting or matching items.</p>
        </motion.div>
      ) : (
        <motion.section className="history-list" variants={staggerContainer}>
          {filteredRows.map((row) => (
            <motion.div key={`${row.group}-${row.id}`} variants={itemVariants}>
              <Link
                to={row.href}
                className={`history-card ${highlightedId === row.id ? 'history-card--highlighted' : ''}`}
              >
                <div className="history-card__main">
                  <strong>{row.title}</strong>
                  <span>{row.meta}</span>
                </div>
                <div className="history-card__side">
                  <span className="badge badge-gray">{row.status}</span>
                  <small>{formatDate(row.date)}</small>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.section>
      )}
    </motion.div>
  );
}
