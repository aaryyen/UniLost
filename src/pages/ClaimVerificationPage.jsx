import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, LockKeyhole, Radar, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import {
  getMatchLabel,
  resolveItemDate,
  selectClaimContext,
} from '../services/experienceService';
import { formatDate } from '../utils/formatDate';
import { resolveMediaUrl } from '../utils/media';
import './ClaimVerificationPage.css';

const STEPS = [
  'Select match',
  'Review details',
  'Submit claim',
];
const STEP_COUNT = STEPS?.length || 0;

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

export default function ClaimVerificationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [claimOverview, setClaimOverview] = useState({
    lostReports: [],
    matchedReports: [],
    unlocked: false,
    hasLostReport: false,
  });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    serial: '',
    description: '',
  });

  useEffect(() => {
    itemService
      .getClaimOverview()
      .then((response) => setClaimOverview(response))
      .finally(() => setLoading(false));
  }, []);

  const claimContext = useMemo(() => selectClaimContext({
    lostReports: claimOverview.lostReports,
    matchedReports: claimOverview.matchedReports,
    selectedReportId: searchParams.get('reportId'),
    selectedMatchId: searchParams.get('matchId'),
    selectedItemId: searchParams.get('itemId'),
  }), [claimOverview, searchParams]);

  const selectedReport = claimContext.selectedReport;
  const selectedMatch = claimContext.selectedMatch;

  const selectMatch = (reportId, matchId) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('reportId', reportId);
    nextParams.set('matchId', matchId);
    nextParams.delete('itemId');
    setSearchParams(nextParams);
    setStep(0);
    setError('');
  };

  const canContinue = step === 0
    ? !!selectedMatch
    : step === 1
      ? !!selectedMatch
      : !!data.serial.trim() && !!data.description.trim();

  const submitClaim = async () => {
    if (!selectedReport?.id || !selectedMatch?.id) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await claimService.submitClaim({
        itemId: selectedMatch.id,
        reportId: selectedReport.id,
        answers: [
          `Identifier: ${data.serial}`,
          `Ownership details: ${data.description}`,
        ],
      });
      setDone(true);
    } catch (submissionError) {
      setError(
        submissionError?.response?.data?.message
        || submissionError?.message
        || 'Unable to submit this claim.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
        <motion.section className="claim-state claim-state--success" variants={itemVariants}>
          <span className="badge badge-green">Submitted</span>
          <h1>Claim sent for verification</h1>
          <p>Your claim is now pending admin review. UniLost has linked it to the matched item and your lost report.</p>
          <Link to="/history" className="btn btn-primary">Open history</Link>
        </motion.section>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
        <motion.div className="claim-skeleton" variants={itemVariants} />
      </motion.div>
    );
  }

  if (!claimContext.hasLostReport) {
    return (
      <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
        <motion.section className="claim-state" variants={itemVariants}>
          <span className="claim-state__icon"><LockKeyhole size={18} /></span>
          <h1>Claims are locked</h1>
          <p>Submit a lost report first. Claims only appear when that report receives a valid match.</p>
          <Link to="/report-lost" className="btn btn-primary">Submit lost report</Link>
        </motion.section>
      </motion.div>
    );
  }

  if (!claimContext.unlocked) {
    return (
      <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
        <motion.section className="claim-state" variants={itemVariants}>
          <span className="claim-state__icon"><Radar size={18} /></span>
          <h1>Matching is still in progress</h1>
          <p>Your lost reports are active, but none has reached the confidence threshold for claiming yet.</p>
          <Link to="/history" className="btn btn-secondary">Review reports</Link>
        </motion.section>
      </motion.div>
    );
  }

  return (
    <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.section className="claim-header" variants={itemVariants}>
        <div>
          <h1>Claims</h1>
          <p>Review a matched item, confirm the evidence, and submit your claim package.</p>
        </div>
      </motion.section>

      <motion.div className="claim-steps" variants={staggerContainer}>
        {STEPS.map((label, index) => (
          <motion.div key={label} className={`claim-step-pill ${index === step ? 'claim-step-pill--active' : ''}`} variants={itemVariants}>
            <span>{index + 1}</span>
            {label}
          </motion.div>
        ))}
      </motion.div>

      <motion.section className="claim-layout" variants={staggerContainer}>
        <motion.aside className="claim-sidebar" variants={itemVariants}>
          {claimContext.matchedReports.map((report) => (
            <button
              key={report.id}
              type="button"
              className={`claim-report-card ${selectedReport?.id === report.id ? 'claim-report-card--active' : ''}`}
              onClick={() => selectMatch(report.id, report.matches?.[0]?.id)}
            >
              <strong>{report.title}</strong>
              <span>{(report.matches || []).length} matches ready</span>
            </button>
          ))}
        </motion.aside>

        <motion.article className="claim-panel" variants={itemVariants}>
          {step === 0 && (
            <div className="claim-panel__section">
              <div className="claim-panel__header">
                <h2>Select a matched item</h2>
                <Link to={`/matches?reportId=${selectedReport?.id || ''}`} className="claim-link">View full list</Link>
              </div>

              <motion.div className="claim-match-list" variants={staggerContainer}>
                {(selectedReport?.matches || []).map((match) => (
                  <motion.button
                    key={match.id}
                    type="button"
                    className={`claim-match-card ${selectedMatch?.id === match.id ? 'claim-match-card--active' : ''}`}
                    onClick={() => selectMatch(selectedReport.id, match.id)}
                    variants={itemVariants}
                  >
                    <div>
                      <strong>{match.title}</strong>
                      <p>{match.location || 'Location not provided'}</p>
                    </div>
                    <div className="claim-match-card__meta">
                      <span className={`badge ${match.similarityScore >= 85 ? 'badge-green' : 'badge-orange'}`}>
                        {match.similarityScore}%
                      </span>
                      <small>{getMatchLabel(match.similarityScore)}</small>
                    </div>
                  </motion.button>
                ))}
              </motion.div>
            </div>
          )}

          {step === 1 && selectedMatch && (
            <div className="claim-panel__section">
              <div className="claim-panel__header">
                <h2>Review the matched item</h2>
              </div>

              <div className="claim-review-card">
                <div className="claim-review-card__media">
                  {selectedMatch.imageUrl ? (
                    <img src={resolveMediaUrl(selectedMatch.imageUrl)} alt={selectedMatch.title} />
                  ) : (
                    <div className="claim-review-card__placeholder">
                      <ShieldCheck size={20} />
                    </div>
                  )}
                </div>

                <div className="claim-review-card__body">
                  <span className={`badge ${selectedMatch.similarityScore >= 85 ? 'badge-green' : 'badge-orange'}`}>
                    {selectedMatch.similarityScore}% {selectedMatch.similarityLabel}
                  </span>
                  <div className="claim-review-card__progress" aria-hidden="true">
                    <span className="claim-review-card__progress-label">Match confidence</span>
                    <div className="claim-review-card__progress-track">
                      <span className="claim-review-card__progress-fill" style={{ width: `${selectedMatch.similarityScore}%` }} />
                    </div>
                  </div>
                  <h3>{selectedMatch.title}</h3>
                  <p>{selectedMatch.description || 'No description provided.'}</p>

                  <div className="claim-detail-grid">
                    <div>
                      <span>Lost report</span>
                      <strong>{selectedReport?.title || '—'}</strong>
                    </div>
                    <div>
                      <span>Found location</span>
                      <strong>{selectedMatch.location || '—'}</strong>
                    </div>
                    <div>
                      <span>Found date</span>
                      <strong>{formatDate(resolveItemDate(selectedMatch))}</strong>
                    </div>
                    <div>
                      <span>Category</span>
                      <strong>{selectedMatch.category || 'Other'}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && selectedMatch && (
            <div className="claim-panel__section">
              <div className="claim-panel__header">
                <h2>Submit ownership details</h2>
              </div>

              <div className="claim-form">
                <div className="form-group">
                  <label>Serial number or unique identifier</label>
                  <input
                    className="form-input"
                    value={data.serial}
                    onChange={(event) => setData((current) => ({ ...current, serial: event.target.value }))}
                    placeholder="Serial, sticker ID, or another proof point"
                  />
                </div>

                <div className="form-group">
                  <label>Ownership details</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={data.description}
                    onChange={(event) => setData((current) => ({ ...current, description: event.target.value }))}
                    placeholder="Describe marks, contents, or context only you would know"
                  />
                </div>
              </div>
            </div>
          )}

          {error && <div className="auth-alert">{error}</div>}

          <div className="claim-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep((current) => Math.max(current - 1, 0))}
              disabled={step === 0}
            >
              Back
            </button>

            {step < STEP_COUNT - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canContinue}
                onClick={() => setStep((current) => Math.min(current + 1, STEP_COUNT - 1))}
              >
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" disabled={!canContinue || submitting} onClick={submitClaim}>
                {submitting ? 'Submitting…' : 'Submit claim'}
              </button>
            )}
          </div>
        </motion.article>
      </motion.section>
    </motion.div>
  );
}
