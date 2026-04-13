import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, LockKeyhole, Radar, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import {
  findClaimForMatch,
  getClaimStatusMeta,
  getMatchLabel,
  indexClaimsByMatch,
  normalizeEntityId,
  normalizeUserId,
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

function resolveClaimSubmissionPayload({ searchParams, selectedReport, selectedMatch, formData }) {
  const lostReportId = normalizeEntityId(
    searchParams.get('lostReportId')
      || selectedMatch?.lostReportId
      || selectedReport?.lostReportId
      || selectedReport?.id
      || selectedReport?._id
  );
  const foundReportId = normalizeEntityId(
    searchParams.get('foundReportId')
      || selectedMatch?.foundReportId
      || selectedMatch?.id
      || selectedMatch?._id
  );
  const finderId = normalizeEntityId(
    selectedMatch?.finderId
      || selectedMatch?.userId
      || selectedMatch?.reportedBy
  );
  const proofText = [
    `Identifier: ${formData.serial}`,
    `Ownership details: ${formData.description}`,
  ].join('\n');

  return {
    lostReportId,
    foundReportId,
    finderId,
    proofText,
    custodyType: selectedMatch?.custodyType || 'finder',
  };
}

export default function ClaimVerificationPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [claims, setClaims] = useState([]);
  const [claimOverview, setClaimOverview] = useState({
    lostReports: [],
    matchedReports: [],
    unlocked: false,
    hasLostReport: false,
  });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [doneClaim, setDoneClaim] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    serial: '',
    description: '',
  });

  useEffect(() => {
    Promise.all([
      itemService.getClaimOverview(),
      claimService.getMyClaims({ userId: normalizeUserId(user) }),
    ])
      .then(([overviewResponse, claimsResponse]) => {
        setClaimOverview(overviewResponse);
        setClaims(claimsResponse.claims || []);
        console.log('[ClaimPage] Claims fetched:', claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const claimIndex = useMemo(() => indexClaimsByMatch(claims), [claims]);

  const claimContext = useMemo(() => selectClaimContext({
    lostReports: claimOverview.lostReports,
    matchedReports: claimOverview.matchedReports,
    selectedReportId: searchParams.get('lostReportId') || searchParams.get('reportId'),
    selectedMatchId: searchParams.get('foundReportId') || searchParams.get('matchId'),
    selectedItemId: searchParams.get('itemId'),
  }), [claimOverview, searchParams]);

  const mappedReports = useMemo(() => (
    (claimContext.matchedReports || []).map((report) => ({
      ...report,
      matches: (report.matches || []).map((match) => ({
        ...match,
        existingClaim: findClaimForMatch(claimIndex, report.id, match.id),
      })),
    }))
  ), [claimContext.matchedReports, claimIndex]);

  useEffect(() => {
    console.log(
      '[ClaimPage] Match -> claim mapping:',
      mappedReports.map((report) => ({
        reportId: report.id,
        matches: (report.matches || []).map((match) => ({
          matchId: match.id,
          claimId: match.existingClaim?.id || null,
          status: match.existingClaim?.status || null,
        })),
      })),
    );
  }, [mappedReports]);

  const selectedMappedReport = useMemo(() => (
    mappedReports.find((report) => report.id === claimContext.selectedReport?.id) || null
  ), [claimContext.selectedReport?.id, mappedReports]);

  const selectedReport = selectedMappedReport || claimContext.selectedReport;
  const selectedMatch = useMemo(() => {
    if (!selectedReport) {
      return claimContext.selectedMatch;
    }

    return selectedReport.matches?.find((match) => match.id === claimContext.selectedMatch?.id)
      || selectedReport.matches?.[0]
      || null;
  }, [claimContext.selectedMatch, selectedReport]);
  const selectedClaim = doneClaim
    || selectedMatch?.existingClaim
    || findClaimForMatch(claimIndex, selectedReport?.id, selectedMatch?.id);
  const selectedClaimMeta = selectedClaim ? getClaimStatusMeta(selectedClaim.status) : null;

  const selectMatch = (lostReportId, foundReportId) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('lostReportId', lostReportId);
    nextParams.set('foundReportId', foundReportId);
    nextParams.delete('reportId');
    nextParams.delete('matchId');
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

    if (selectedClaim) {
      setError('You have already submitted a claim for this item');
      return;
    }

    const payload = resolveClaimSubmissionPayload({
      searchParams,
      selectedReport,
      selectedMatch,
      formData: data,
    });

    if (!payload.lostReportId || !payload.foundReportId || !payload.finderId) {
      setError('Missing claim details. Please reopen this match and try again.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      console.log({
        lostReportId: payload.lostReportId,
        foundReportId: payload.foundReportId,
        finderId: payload.finderId,
      });

      const { claim } = await claimService.submitClaim(payload);
      setClaims((current) => [claim, ...current.filter((entry) => entry.id !== claim.id)]);
      setDoneClaim(claim);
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

  if (doneClaim) {
    const doneClaimMeta = getClaimStatusMeta(doneClaim.status);

    return (
      <motion.div className="claim-page" initial="hidden" animate="show" variants={pageVariants}>
        <motion.section className="claim-state claim-state--success" variants={itemVariants}>
          <span className={`badge ${doneClaimMeta.badgeClass}`}>{doneClaimMeta.label}</span>
          <h1>Claim status updated</h1>
          <p>{doneClaimMeta.description}</p>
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
          <p>
            {selectedClaimMeta
              ? 'This match already has a claim. Review the current status below.'
              : 'Review a matched item, confirm the evidence, and submit your claim package.'}
          </p>
        </div>
      </motion.section>

      {!selectedClaim && (
        <motion.div className="claim-steps" variants={staggerContainer}>
          {STEPS.map((label, index) => (
            <motion.div key={label} className={`claim-step-pill ${index === step ? 'claim-step-pill--active' : ''}`} variants={itemVariants}>
              <span>{index + 1}</span>
              {label}
            </motion.div>
          ))}
        </motion.div>
      )}

      <motion.section className="claim-layout" variants={staggerContainer}>
        <motion.aside className="claim-sidebar" variants={itemVariants}>
          {mappedReports.map((report) => (
            <button
              key={report.id}
              type="button"
              className={`claim-report-card ${selectedReport?.id === report.id ? 'claim-report-card--active' : ''}`}
              onClick={() => selectMatch(report.id, report.matches?.[0]?.id)}
            >
              <div>
                <strong>{report.title}</strong>
                <span>{(report.matches || []).length} matches ready</span>
              </div>
              {(report.matches || []).some((match) => match.existingClaim) ? (
                <span className="badge badge-yellow">Active claim</span>
              ) : null}
            </button>
          ))}
        </motion.aside>

        <motion.article className="claim-panel" variants={itemVariants}>
          {selectedClaim && selectedClaimMeta ? (
            <div className="claim-panel__section">
              <div className="claim-panel__header">
                <h2>Claim status</h2>
                <span className={`badge ${selectedClaimMeta.badgeClass}`}>{selectedClaimMeta.label}</span>
              </div>

              <div className="claim-status-card">
                <strong>{selectedReport?.title || 'Lost report'}</strong>
                <p>{selectedClaimMeta.description}</p>

                <div className="claim-detail-grid">
                  <div>
                    <span>Lost report</span>
                    <strong>{selectedReport?.title || '—'}</strong>
                  </div>
                  <div>
                    <span>Matched item</span>
                    <strong>{selectedMatch?.title || '—'}</strong>
                  </div>
                  <div>
                    <span>Claim status</span>
                    <strong>{selectedClaim.status || 'pending'}</strong>
                  </div>
                  <div>
                    <span>Submitted</span>
                    <strong>{formatDate(selectedClaim.createdAt || selectedClaim.updatedAt)}</strong>
                  </div>
                </div>

                <div className="claim-actions">
                  <Link to="/history" className="btn btn-secondary">Open history</Link>
                  <Link to={`/matches?reportId=${selectedReport?.id || ''}`} className="btn btn-primary">
                    View matches
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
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
                      {match.existingClaim ? (
                        <span className={`badge ${getClaimStatusMeta(match.existingClaim.status).badgeClass}`}>
                          {getClaimStatusMeta(match.existingClaim.status).label}
                        </span>
                      ) : (
                        <span className={`badge ${match.similarityScore >= 85 ? 'badge-green' : 'badge-orange'}`}>
                          {match.similarityScore}%
                        </span>
                      )}
                      <small>
                        {match.existingClaim
                          ? 'Already claimed'
                          : getMatchLabel(match.similarityScore)}
                      </small>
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
            </>
          )}
        </motion.article>
      </motion.section>
    </motion.div>
  );
}
