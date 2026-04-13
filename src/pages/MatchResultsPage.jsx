import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Inbox, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import itemService from '../services/itemService';
import {
  getMatchLabel,
  resolveItemDate,
  selectClaimContext,
} from '../services/experienceService';
import { formatDate } from '../utils/formatDate';
import { resolveMediaUrl } from '../utils/media';
import './MatchResultsPage.css';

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

export default function MatchResultsPage() {
  const [searchParams] = useSearchParams();
  const [claimOverview, setClaimOverview] = useState({
    lostReports: [],
    matchedReports: [],
    unlocked: false,
    hasLostReport: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    itemService
      .getClaimOverview()
      .then((response) => setClaimOverview(response))
      .finally(() => setLoading(false));
  }, []);

  const claimContext = useMemo(() => selectClaimContext({
    lostReports: claimOverview.lostReports,
    matchedReports: claimOverview.matchedReports,
    selectedReportId: searchParams.get('lostReportId') || searchParams.get('reportId'),
  }), [claimOverview, searchParams]);

  const selectedReport = claimContext.selectedReport;
  const matches = selectedReport?.matches || [];

  return (
    <motion.div className="matches-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.header className="matches-header" variants={itemVariants}>
        <h1>Matches</h1>
        <p>Review the strongest AI-assisted matches for your selected lost report.</p>
      </motion.header>

      {loading ? (
        <motion.div className="matches-empty" variants={itemVariants}>
          <span className="matches-empty__icon"><Search size={18} /></span>
          <h2>Loading matches</h2>
        </motion.div>
      ) : !claimContext.hasLostReport ? (
        <motion.div className="matches-empty" variants={itemVariants}>
          <span className="matches-empty__icon"><Inbox size={18} /></span>
          <h2>No lost report yet</h2>
          <p>Submit a lost report first so UniLost can start looking for likely matches.</p>
          <Link to="/report-lost" className="btn btn-primary">Submit lost report</Link>
        </motion.div>
      ) : !selectedReport ? (
        <motion.div className="matches-empty" variants={itemVariants}>
          <span className="matches-empty__icon"><Inbox size={18} /></span>
          <h2>No report selected</h2>
          <p>Pick a report from the claim flow or history to view its matches.</p>
        </motion.div>
      ) : (matches || []).length === 0 ? (
        <motion.div className="matches-empty" variants={itemVariants}>
          <span className="matches-empty__icon"><Search size={18} /></span>
          <h2>No eligible matches</h2>
          <p>This report is active, but nothing has reached the claim threshold yet.</p>
          <Link to={`/claim?lostReportId=${selectedReport.id}`} className="btn btn-secondary">Open claims</Link>
        </motion.div>
      ) : (
        <motion.section className="matches-list" variants={staggerContainer}>
          {matches.map((match) => (
            <motion.article key={match.id} className="match-card" variants={itemVariants}>
              <div className="match-card__media">
                {match.imageUrl ? (
                  <img src={resolveMediaUrl(match.imageUrl)} alt={match.title} />
                ) : (
                  <div className="match-card__placeholder">{match.title?.slice(0, 1) || 'M'}</div>
                )}
              </div>

              <div className="match-card__content">
                <div className="match-card__header">
                  <div>
                    <strong>{match.title}</strong>
                    <p>{match.location || 'Location not provided'}</p>
                  </div>
                  <span className={`badge ${match.similarityScore >= 85 ? 'badge-green' : 'badge-orange'}`}>
                    {match.similarityScore}%
                  </span>
                </div>

                <div className="match-card__progress" aria-hidden="true">
                  <span className="match-card__progress-label">{getMatchLabel(match.similarityScore)}</span>
                  <div className="match-card__progress-track">
                    <span className="match-card__progress-fill" style={{ width: `${match.similarityScore}%` }} />
                  </div>
                </div>

                <p className="match-card__description">{match.description || 'No description provided.'}</p>

                <div className="match-card__meta">
                  <span>{getMatchLabel(match.similarityScore)}</span>
                  <span>{formatDate(resolveItemDate(match))}</span>
                </div>

                <Link
                  to={`/claim?lostReportId=${selectedReport.id}&foundReportId=${match.id}`}
                  className="btn btn-primary"
                >
                  Continue to claim <ArrowRight size={15} />
                </Link>
              </div>
            </motion.article>
          ))}
        </motion.section>
      )}
    </motion.div>
  );
}
