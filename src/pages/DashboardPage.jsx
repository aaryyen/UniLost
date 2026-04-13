import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, FileText, Inbox, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import {
  findClaimForMatch,
  getClaimStatusMeta,
  indexClaimsByMatch,
  normalizeUserId,
  resolveItemDate,
} from '../services/experienceService';
import { timeAgo } from '../utils/formatDate';
import './DashboardPage.css';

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

function buildRecentActivity(items, claims) {
  const itemRows = items.map((item) => ({
    id: item._id || item.id,
    title: item.title || 'Untitled report',
    detail: `${item.type === 'lost' ? 'Lost report' : 'Found report'} • ${item.status || 'open'}`,
    date: resolveItemDate(item),
    href: item.type === 'lost' ? `/claim?lostReportId=${item._id || item.id}` : `/history?itemId=${item._id || item.id}`,
  }));

  const claimRows = claims.map((claim) => ({
    id: claim._id || claim.id,
    title: claim.itemId?.title || 'Claim submitted',
    detail: `Claim • ${claim.status || 'pending'}`,
    date: claim.createdAt,
    href: '/claim',
  }));

  return [...itemRows, ...claimRows]
    .sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0))
    .slice(0, 5);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [claimOverview, setClaimOverview] = useState({
    lostReports: [],
    matchedReports: [],
    unlocked: false,
    hasLostReport: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      itemService.getMyItems().catch(() => ({ items: [] })),
      claimService.getMyClaims({ userId: normalizeUserId(user) }).catch(() => ({ claims: [] })),
      itemService.getClaimOverview().catch(() => ({
        lostReports: [],
        matchedReports: [],
        unlocked: false,
        hasLostReport: false,
      })),
    ])
      .then(([itemsResponse, claimsResponse, overviewResponse]) => {
        setItems(itemsResponse.items || []);
        setClaims(claimsResponse.claims || []);
        setClaimOverview(overviewResponse);
        console.log('[Dashboard] Claims fetched:', claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const claimIndex = useMemo(() => indexClaimsByMatch(claims), [claims]);

  const mappedReports = useMemo(() => (
    (claimOverview.matchedReports || []).map((report) => ({
      ...report,
      matches: (report.matches || []).map((match) => ({
        ...match,
        existingClaim: findClaimForMatch(claimIndex, report.id, match.id),
      })),
    }))
  ), [claimIndex, claimOverview.matchedReports]);

  useEffect(() => {
    console.log(
      '[Dashboard] Match -> claim mapping:',
      mappedReports.map((report) => ({
        lostReportId: report.id,
        matches: (report.matches || []).map((match) => ({
          foundReportId: match.id,
          claimId: match.existingClaim?.id || null,
          status: match.existingClaim?.status || null,
        })),
      })),
    );
  }, [mappedReports]);

  const matchedCount = mappedReports.reduce(
    (total, report) => total + (report.matches?.length || 0),
    0,
  );
  const pendingCount = claims.filter((claim) => claim.status === 'pending').length;

  const stats = [
    { label: 'Reports', value: (items || []).length, icon: FileText },
    { label: 'Matches', value: matchedCount, icon: Search },
    { label: 'Claims', value: (claims || []).length, icon: ShieldCheck },
    { label: 'Pending', value: pendingCount, icon: ShieldCheck },
  ];

  const topReport = mappedReports[0] || null;
  const topMatch = topReport?.matches?.[0] || null;
  const topClaim = topMatch?.existingClaim || null;
  const topClaimMeta = topClaim ? getClaimStatusMeta(topClaim.status) : null;
  const recentActivity = useMemo(() => buildRecentActivity(items, claims), [claims, items]);

  return (
    <motion.div className="dashboard-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.section className="dashboard-header" variants={itemVariants}>
        <div>
          <h1>Dashboard</h1>
          <p>Check whether a match is ready and continue the next recovery step.</p>
        </div>
      </motion.section>

      <motion.section className="dashboard-stats" variants={staggerContainer}>
        {stats.map(({ label, value, icon: Icon }) => (
          <motion.article key={label} className="dashboard-stat-card" variants={itemVariants}>
            <span className="dashboard-stat-card__icon"><Icon size={16} /></span>
            <span className="dashboard-stat-card__label">{label}</span>
            <strong className="dashboard-stat-card__value">{loading ? '—' : value}</strong>
          </motion.article>
        ))}
      </motion.section>

      <motion.section className="dashboard-grid" variants={staggerContainer}>
        <motion.article className="dashboard-panel dashboard-panel--primary" variants={itemVariants}>
          <div className="dashboard-panel__header">
            <div>
              <span className="dashboard-panel__eyebrow">Claim access</span>
              <h2>What should you do next?</h2>
            </div>
            {topClaimMeta ? (
              <span className={`badge ${topClaimMeta.badgeClass}`}>{topClaimMeta.label}</span>
            ) : claimOverview.unlocked ? (
              <span className="badge badge-green">Match ready</span>
            ) : claimOverview.hasLostReport ? (
              <span className="badge badge-orange">Scanning</span>
            ) : (
              <span className="badge badge-gray">Locked</span>
            )}
          </div>

          {!claimOverview.hasLostReport ? (
            <div className="dashboard-callout">
              <strong>Claims unlock after a lost report is submitted.</strong>
              <p>Start with a lost item report so UniLost can run matching in the background.</p>
              <Link to="/report-lost" className="btn btn-primary">
                Submit lost report <ArrowRight size={15} />
              </Link>
            </div>
          ) : claimOverview.unlocked && topReport && topMatch ? (
            <div className="dashboard-callout dashboard-callout--ready">
              <div className="dashboard-match-preview">
                <div>
                  <span className="dashboard-match-preview__label">Matched item preview</span>
                  <strong>{topMatch.title}</strong>
                  <p>{topMatch.location || 'Location not provided'}</p>
                </div>
                <div className="dashboard-match-preview__score">
                  <strong>{topMatch.similarityScore}%</strong>
                  <span>{topMatch.similarityLabel}</span>
                </div>
              </div>

              <div className="dashboard-progress" aria-hidden="true">
                <span className="dashboard-progress__label">Match confidence</span>
                <div className="dashboard-progress__track">
                  <span className="dashboard-progress__fill" style={{ width: `${topMatch.similarityScore}%` }} />
                </div>
              </div>

              <div className="dashboard-callout__copy">
                <strong>{topReport.title}</strong>
                <p>
                  {topClaimMeta
                    ? topClaimMeta.description
                    : 'A verified match is ready for review. Continue to the claim flow to inspect the item and submit proof.'}
                </p>
              </div>

              <div className="dashboard-callout__actions">
                <Link
                  to={`/claim?lostReportId=${topReport.id}&foundReportId=${topMatch.id}`}
                  className={topClaimMeta ? 'btn btn-secondary' : 'btn btn-primary'}
                >
                  {topClaimMeta ? topClaimMeta.label : 'Review claim'}
                </Link>
                <Link to={`/matches?reportId=${topReport.id}`} className="btn btn-secondary">
                  View all matches
                </Link>
              </div>
            </div>
          ) : (
            <div className="dashboard-callout">
              <strong>No claimable match yet.</strong>
              <p>Your lost report is active. UniLost will unlock claims only when a credible found-item match appears.</p>
              <Link to="/claim" className="btn btn-secondary">
                View claim status
              </Link>
            </div>
          )}
        </motion.article>

        <motion.article className="dashboard-panel" variants={itemVariants}>
          <div className="dashboard-panel__header">
            <div>
              <span className="dashboard-panel__eyebrow">Recent activity</span>
              <h2>Latest updates</h2>
            </div>
            <Link to="/history" className="dashboard-link">History</Link>
          </div>

          {loading ? (
            <div className="dashboard-empty">
              <span className="dashboard-empty__icon"><Inbox size={18} /></span>
              <strong>Loading activity</strong>
            </div>
          ) : (recentActivity || []).length === 0 ? (
            <div className="dashboard-empty">
              <span className="dashboard-empty__icon"><Inbox size={18} /></span>
              <strong>No activity yet</strong>
              <p>Start by reporting or matching items.</p>
            </div>
          ) : (
            <motion.div className="dashboard-activity" variants={staggerContainer}>
              {recentActivity.map((entry) => (
                <motion.div key={entry.id} variants={itemVariants}>
                  <Link to={entry.href} className="dashboard-activity__item">
                    <div>
                      <strong>{entry.title}</strong>
                      <span>{entry.detail}</span>
                    </div>
                    <small>{entry.date ? timeAgo(entry.date) : '—'}</small>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.article>
      </motion.section>
    </motion.div>
  );
}
