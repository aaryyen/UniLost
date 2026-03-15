import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronRight, User, CreditCard, Phone, HelpCircle, PartyPopper } from 'lucide-react';
import claimService from '../services/claimService';
import './ClaimVerificationPage.css';

const STEPS = [
  { id: 1, label: 'Item Details',  icon: CheckCircle2 },
  { id: 2, label: 'College ID',    icon: CreditCard   },
  { id: 3, label: 'Mobile No.',    icon: Phone        },
  { id: 4, label: 'Verification',  icon: HelpCircle   },
  { id: 5, label: 'Confirm',       icon: PartyPopper  },
];

export default function ClaimVerificationPage() {
  const [step,    setStep]    = useState(1);
  const [data,    setData]    = useState({
    item: 'MacBook Pro 14" (87% match)',
    collegeId: '', mobile: '', q1: '', q2: '',
  });
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);

  const update = (k) => (e) => setData((p) => ({ ...p, [k]: e.target.value }));

  const next = () => setStep((s) => Math.min(s + 1, 5));
  const back = () => setStep((s) => Math.max(s - 1, 1));

  const submit = async () => {
    setLoading(true);
    try {
      await claimService.submitClaim({ ...data });
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  if (done) return (
    <div className="claim-success">
      <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="claim-success__card">
        <PartyPopper size={56} className="claim-success__icon" />
        <h2>Claim Submitted!</h2>
        <p>Your claim is under review. Admin will verify and contact you within 24–48 hours.</p>
        <div className="badge badge-green mt-4" style={{ margin: '0 auto', fontSize: 14 }}>Claim Status: Pending Review</div>
      </motion.div>
    </div>
  );

  return (
    <div className="claim-page">
      <div className="claim-page__header">
        <h1>Claim Verification</h1>
        <p>Complete all 5 steps to submit your ownership claim.</p>
      </div>

      {/* Step Indicator */}
      <div className="step-indicator">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const state = step > s.id ? 'done' : step === s.id ? 'active' : 'pending';
          return (
            <React.Fragment key={s.id}>
              <div className={`step-dot step-dot--${state}`}>
                <span className="step-dot__icon"><Icon size={14}/></span>
                <span className="step-dot__label">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`step-connector ${step > s.id ? 'step-connector--done' : ''}`}/>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step panels */}
      <motion.div className="claim-card">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {step === 1 && (
              <div className="claim-step">
                <h2>Step 1 — Confirm Item Details</h2>
                <p>Please confirm this is the item you lost.</p>
                <div className="claim-item-preview">
                  <CheckCircle2 size={20} className="claim-item-preview__icon"/>
                  <div>
                    <strong>{data.item}</strong>
                    <p>Reported match from the campus database.</p>
                  </div>
                </div>
                <label className="claim-confirm-label">
                  <input type="checkbox" defaultChecked/>
                  <span>Yes, this matches the item I reported as lost.</span>
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="claim-step">
                <h2>Step 2 — Enter College ID</h2>
                <p>Your institutional ID is used to verify your identity.</p>
                <div className="form-group">
                  <label className="report-label"><CreditCard size={13}/> Student / Staff ID *</label>
                  <input className="form-input" placeholder="e.g. CS2024001" value={data.collegeId} onChange={update('collegeId')} />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="claim-step">
                <h2>Step 3 — Enter Mobile Number</h2>
                <p>We'll send a confirmation to this number.</p>
                <div className="form-group">
                  <label className="report-label"><Phone size={13}/> Mobile Number *</label>
                  <input className="form-input" placeholder="+91 98765 43210" type="tel" value={data.mobile} onChange={update('mobile')} />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="claim-step">
                <h2>Step 4 — Ownership Questions</h2>
                <p>Answer these to prove ownership.</p>
                <div className="form-group">
                  <label className="report-label">What is the serial number or unique identifier?</label>
                  <input className="form-input" placeholder="e.g. C02XK1ZKJGH7" value={data.q1} onChange={update('q1')} />
                </div>
                <div className="form-group mt-4">
                  <label className="report-label">Describe a unique mark, sticker, or damage on the item.</label>
                  <textarea className="form-textarea" rows={2} placeholder="e.g. Blue sticker on top-left corner, small scratch near trackpad" value={data.q2} onChange={update('q2')} />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="claim-step">
                <h2>Step 5 — Review & Submit</h2>
                <p>Review your information before submitting.</p>
                <div className="claim-review">
                  <div className="claim-review__row"><span>Item</span><strong>{data.item}</strong></div>
                  <div className="claim-review__row"><span>College ID</span><strong>{data.collegeId || '—'}</strong></div>
                  <div className="claim-review__row"><span>Mobile</span><strong>{data.mobile || '—'}</strong></div>
                  <div className="claim-review__row"><span>Serial / ID</span><strong>{data.q1 || '—'}</strong></div>
                  <div className="claim-review__row"><span>Description</span><strong>{data.q2 || '—'}</strong></div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="claim-nav">
          {step > 1 && (
            <button className="btn btn-ghost" onClick={back}>← Back</button>
          )}
          <div style={{ flex: 1 }}/>
          {step < 5 ? (
            <button className="btn btn-primary" onClick={next}>
              Continue <ChevronRight size={15}/>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={submit} disabled={loading}>
              {loading ? <><span className="spinner"/> Submitting…</> : '✅ Submit Claim'}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
