import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Calendar, CheckCircle2, Image, MapPin, Upload, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import itemService from '../services/itemService';
import { resolveMediaUrl } from '../utils/media';

const CATEGORIES = ['Electronics', 'ID / Cards', 'Books & Notes', 'Accessories', 'Clothing', 'Keys', 'Wallet / Bag', 'Sports', 'Other'];
const STEP_LABELS = ['Item', 'Context', 'Review'];
const STEP_COUNT = STEP_LABELS?.length || 0;
const MATCH_REVEAL_DELAY_MS = 1200;
const SUCCESS_REDIRECT_DELAY_MS = 2500;

function formatSimilarityScore(score) {
  const numericScore = Number(score);

  if (!Number.isFinite(numericScore)) {
    return null;
  }

  const percentScore = numericScore <= 1 ? numericScore * 100 : numericScore;
  return Math.round(percentScore);
}

function getConfidenceTone(score) {
  if (score > 70) return 'strong';
  if (score >= 40) return 'medium';
  return 'weak';
}

function getConfidenceLabel(score) {
  if (score > 70) return 'High confidence';
  if (score >= 40) return 'Medium';
  return 'Low';
}

const playSuccessChime = () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return;
  }

  const ctx = new AudioContextClass();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.4);
  oscillator.onended = () => {
    ctx.close().catch(() => {});
  };
};

function getConfig(type) {
  if (type === 'found') {
    return {
      dateLabel: 'Date found',
      locationLabel: 'Found location',
      locationPlaceholder: 'Main gate',
      descriptionPlaceholder: 'Brand, color, contents, or marks',
      submitLabel: 'Submit found item',
      redirectPath: '/dashboard',
      successBody: 'The found item is now available for matching.',
    };
  }

  return {
    dateLabel: 'Date lost',
    locationLabel: 'Last seen',
    locationPlaceholder: 'Library second floor',
    descriptionPlaceholder: 'Brand, color, and identifying details',
    submitLabel: 'Submit lost report',
    redirectPath: '/claim',
    successBody: 'UniLost is now checking for eligible matches.',
  };
}

export default function ReportFormFlow({ type = 'lost' }) {
  const config = useMemo(() => getConfig(type), [type]);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', location: '', date: '', category: '' });
  const [errors, setErrors] = useState({});
  const [image, setImage] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [matchedItems, setMatchedItems] = useState([]);
  const [showMatches, setShowMatches] = useState(false);
  const [isAnalyzingMatches, setIsAnalyzingMatches] = useState(false);
  const [redirectPath, setRedirectPath] = useState(config.redirectPath);
  const fileRef = useRef(null);
  const matchRevealTimeoutRef = useRef(null);
  const redirectTimeoutRef = useRef(null);
  const navigate = useNavigate();
  const sortedMatchedItems = useMemo(
    () => [...(matchedItems || [])].sort(
      (left, right) => (formatSimilarityScore(right?.similarityScore) || 0) - (formatSimilarityScore(left?.similarityScore) || 0)
    ),
    [matchedItems]
  );

  useEffect(() => {
    if (!done) {
      return undefined;
    }

    setIsAnalyzingMatches(true);
    setShowMatches(false);

    matchRevealTimeoutRef.current = window.setTimeout(() => {
      setIsAnalyzingMatches(false);
      setShowMatches(true);
    }, MATCH_REVEAL_DELAY_MS);

    redirectTimeoutRef.current = window.setTimeout(() => {
      navigate(redirectPath);
    }, SUCCESS_REDIRECT_DELAY_MS);

    return () => {
      window.clearTimeout(matchRevealTimeoutRef.current);
      window.clearTimeout(redirectTimeoutRef.current);
    };
  }, [done, navigate, redirectPath]);

  const processFile = (file) => {
    if (!file?.type.startsWith('image/')) return;
    setImage({ file, preview: URL.createObjectURL(file) });
  };

  const onDrop = useCallback((event) => {
    event.preventDefault();
    setDragging(false);
    processFile(event.dataTransfer.files[0]);
  }, []);

  const updateField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const validateFields = (targetStep) => {
    const nextErrors = {};

    if (targetStep === 0) {
      if (!form.title) nextErrors.title = 'Required';
      if (!form.category) nextErrors.category = 'Required';
    }

    if (targetStep === 1) {
      if (!form.description) nextErrors.description = 'Required';
      if (!form.location) nextErrors.location = 'Required';
      if (!form.date) nextErrors.date = 'Required';
    }

    setErrors((current) => ({ ...current, ...nextErrors }));
    return (Object.keys(nextErrors) || []).length === 0;
  };

  const goNext = () => {
    if (validateFields(step)) {
      setStep((current) => Math.min(current + 1, STEP_COUNT - 1));
    }
  };

  const goBack = () => setStep((current) => Math.max(current - 1, 0));

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validItem = validateFields(0);
    const validContext = validateFields(1);
    if (!validItem) {
      setStep(0);
      return;
    }
    if (!validContext) {
      setStep(1);
      return;
    }

    setLoading(true);
    try {
      let createdItem = null;
      let createdReport = null;
      let nextMatchedItems = [];
      if (type === 'found') {
        const response = await itemService.reportFoundItem({ ...form, image: image?.file });
        createdItem = response?.item;
        createdReport = response?.report;
        nextMatchedItems = response?.matchedItems || [];
      } else {
        const response = await itemService.reportLostItem({ ...form, image: image?.file });
        createdItem = response?.item;
        createdReport = response?.report;
        nextMatchedItems = response?.matchedItems || [];
      }

      setMatchedItems(nextMatchedItems || []);
      const createdReportId = createdReport?._id || createdReport?.id;
      const nextPath = type === 'lost' && createdReportId
        ? `${config.redirectPath}?lostReportId=${createdReportId}`
        : config.redirectPath;

      playSuccessChime();
      setRedirectPath(nextPath);
      setDone(true);
    } catch (error) {
      const message = error?.response?.data?.message || error?.message || 'Submission failed';
      setErrors((current) => ({ ...current, api: message }));
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const removeImage = () => {
    setImage(null);
    if (fileRef.current) {
      fileRef.current.value = '';
    }
  };

  if (done) {
    return (
      <div className="report-success">
        <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="report-success__card">
          <CheckCircle2 size={48} className={`report-success__icon ${type === 'found' ? 'report-success__icon--green' : ''}`} />
          <h2>Report submitted</h2>
          <p>{config.successBody}</p>

          <div className="report-success__matches">
            <div className="report-success__matches-header">
              <h3>Possible Matches</h3>
            </div>

            <AnimatePresence mode="wait">
              {isAnalyzingMatches ? (
                <motion.p
                  key="analyzing"
                  className="report-success__status"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                >
                  UniLost is analyzing and finding matches...
                </motion.p>
              ) : (
                <motion.div
                  key="matches"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                >
                  {(sortedMatchedItems || []).length === 0 || !showMatches ? (
                    <p className="report-success__empty">
                      No strong matches found yet. We&apos;ll notify you when something similar is reported.
                    </p>
                  ) : (
                    <motion.div
                      className="report-success__match-list"
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: {
                          transition: {
                            staggerChildren: 0.08,
                          },
                        },
                      }}
                    >
                      {(sortedMatchedItems || []).map((match, index) => {
                        const similarityScore = formatSimilarityScore(match?.similarityScore);
                        const confidenceTone = getConfidenceTone(similarityScore || 0);
                        const confidenceLabel = getConfidenceLabel(similarityScore || 0);
                        const itemId = match?._id || match?.id || `${match?.title || 'match'}-${match?.location || 'item'}`;

                        return (
                          <motion.div
                            key={itemId}
                            className={`report-success__match-card ${index === 0 ? 'report-success__match-card--featured' : ''}`}
                            variants={{
                              hidden: { opacity: 0, y: 16 },
                              visible: { opacity: 1, y: 0 },
                            }}
                            transition={{ duration: 0.32, ease: 'easeOut' }}
                            animate={index === 0 ? { scale: 1.02 } : { scale: 1 }}
                          >
                            <div className="report-success__match-main">
                              <div className="report-success__match-copy">
                                <div className="report-success__match-title-row">
                                  <strong>{match?.title || match?.category || 'Possible item match'}</strong>
                                  {index === 0 && <span className="report-success__best-badge">🔥 Best Match</span>}
                                </div>
                                <span className="report-success__match-caption">{match?.ai_caption || 'AI caption unavailable'}</span>
                                <span className="report-success__match-location">{match?.location || 'Location not provided'}</span>
                              </div>

                              {similarityScore !== null && (
                                <div className="report-success__match-metrics">
                                  <span className={`report-success__confidence-badge report-success__confidence-badge--${confidenceTone}`}>
                                    {confidenceLabel}
                                  </span>
                                  <span className={`report-success__match-score report-success__match-score--${confidenceTone}`}>
                                    {similarityScore}%
                                  </span>
                                </div>
                              )}
                            </div>

                            {(match?.imageUrl || match?.category || match?.type) && (
                              <div className="report-success__match-meta">
                                {match?.imageUrl && (
                                  <img
                                    src={resolveMediaUrl(match.imageUrl)}
                                    alt={match?.title || 'Matched item'}
                                    className="report-success__match-image"
                                  />
                                )}

                                <div className="report-success__match-details">
                                  {match?.category && <span>{match.category}</span>}
                                  {match?.type && <span>{match.type === 'found' ? 'Found item' : 'Lost report'}</span>}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
      <div className="report-page">
        <div className="report-page__header">
          <div className="report-page__tabs">
            <Link to="/report-lost" className={`report-page__tab ${type === 'lost' ? 'report-page__tab--active' : ''}`}>Lost</Link>
            <Link to="/report-found" className={`report-page__tab ${type === 'found' ? 'report-page__tab--active' : ''}`}>Found</Link>
          </div>
          <h1>Report</h1>
        </div>

      <motion.div className="report-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <div className="report-steps">
          {STEP_LABELS.map((label, index) => (
            <div key={label} className={`report-step ${step === index ? 'report-step--active' : ''} ${step > index ? 'report-step--complete' : ''}`}>
              <span className="report-step__index">{index + 1}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="item" className="report-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <div className="report-panel__section">
                  <div className="report-section-label">
                    <Image size={14} />
                    Image
                  </div>

                  <div
                    className={`drop-zone ${dragging ? 'drop-zone--active' : ''} ${image ? 'drop-zone--filled' : ''}`}
                    onDrop={onDrop}
                    onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onClick={() => !image && fileRef.current?.click()}
                  >
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(event) => processFile(event.target.files[0])} />
                    {image ? (
                      <div className="drop-preview">
                        <img src={image.preview} alt="Preview" className="drop-preview__img" />
                        <button type="button" className="drop-preview__remove" onClick={(event) => { event.stopPropagation(); removeImage(); }}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="drop-empty">
                        <Upload size={24} />
                        <p><strong>Upload image</strong></p>
                        <span>Optional</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="report-grid">
                  <div className="form-group">
                    <label>Item name</label>
                    <input className="form-input" value={form.title} onChange={updateField('title')} placeholder="Item name" />
                    {errors.title && <span className="form-error"><AlertCircle size={12} /> {errors.title}</span>}
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select className="form-select" value={form.category} onChange={updateField('category')}>
                      <option value="">Select category</option>
                      {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                    {errors.category && <span className="form-error"><AlertCircle size={12} /> {errors.category}</span>}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="context" className="report-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <div className="form-group">
                  <label>Description</label>
                  <textarea className="form-textarea" rows={4} value={form.description} onChange={updateField('description')} placeholder={config.descriptionPlaceholder} />
                  {errors.description && <span className="form-error"><AlertCircle size={12} /> {errors.description}</span>}
                </div>

                <div className="report-grid">
                  <div className="form-group">
                    <label><MapPin size={13} /> {config.locationLabel}</label>
                    <input className="form-input" value={form.location} onChange={updateField('location')} placeholder={config.locationPlaceholder} />
                    {errors.location && <span className="form-error"><AlertCircle size={12} /> {errors.location}</span>}
                  </div>

                  <div className="form-group">
                    <label><Calendar size={13} /> {config.dateLabel}</label>
                    <input type="date" className="form-input" value={form.date} onChange={updateField('date')} max={new Date().toISOString().split('T')[0]} />
                    {errors.date && <span className="form-error"><AlertCircle size={12} /> {errors.date}</span>}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="review" className="report-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <div className="report-review">
                  <div className="report-review__row">
                    <span>Item</span>
                    <strong>{form.title || 'Not set'}</strong>
                  </div>
                  <div className="report-review__row">
                    <span>Category</span>
                    <strong>{form.category || 'Not set'}</strong>
                  </div>
                  <div className="report-review__row">
                    <span>Location</span>
                    <strong>{form.location || 'Not set'}</strong>
                  </div>
                  <div className="report-review__row">
                    <span>Date</span>
                    <strong>{form.date || 'Not set'}</strong>
                  </div>
                  <div className="report-review__row report-review__row--stacked">
                    <span>Description</span>
                    <strong>{form.description || 'Not set'}</strong>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {errors.api && <div className="auth-alert mt-4"><AlertCircle size={16} /> {errors.api}</div>}

          <div className="report-nav">
            <button type="button" className="btn btn-ghost" onClick={goBack} disabled={step === 0}>Back</button>
            {step < 2 ? (
              <button type="button" className="btn btn-primary" onClick={goNext}>Continue</button>
            ) : (
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><span className="spinner" /> Saving</> : config.submitLabel}
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}
