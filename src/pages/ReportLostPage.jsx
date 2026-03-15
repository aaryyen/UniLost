import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, Image, MapPin, Calendar, Tag, AlertCircle, CheckCircle2 } from 'lucide-react';
import itemService from '../services/itemService';
import './ReportPage.css';

const CATEGORIES = ['Electronics', 'ID / Cards', 'Books & Notes', 'Accessories', 'Clothing', 'Keys', 'Wallet / Bag', 'Sports', 'Other'];

export default function ReportLostPage() {
  const [form,     setForm]     = useState({ title: '', description: '', location: '', date: '', category: '' });
  const [errors,   setErrors]   = useState({});
  const [image,    setImage]    = useState(null);         // { file, preview }
  const [dragging, setDragging] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);
  const fileRef = useRef();
  const navigate = useNavigate();

  /* ── File handling ── */
  const processFile = (file) => {
    if (!file?.type.startsWith('image/')) return;
    const preview = URL.createObjectURL(file);
    setImage({ file, preview });
  };
  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    processFile(e.dataTransfer.files[0]);
  }, []);
  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onFileChange = (e) => processFile(e.target.files[0]);
  const removeImage = () => { setImage(null); if (fileRef.current) fileRef.current.value = ''; };

  /* ── Validation ── */
  const validate = () => {
    const e = {};
    if (!form.title)       e.title       = 'Item name is required.';
    if (!form.description) e.description = 'Please describe the item.';
    if (!form.location)    e.location    = 'Last known location required.';
    if (!form.date)        e.date        = 'Please provide the date.';
    if (!form.category)    e.category    = 'Select a category.';
    return e;
  };

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await itemService.reportLostItem({ ...form, image: image?.file });
      setDone(true);
      setTimeout(() => navigate('/matches'), 1800);
    } catch {
      setErrors({ api: 'Submission failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => {
    setForm((p) => ({ ...p, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: '' }));
  };

  if (done) return (
    <div className="report-success">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="report-success__card">
        <CheckCircle2 size={56} className="report-success__icon" />
        <h2>Item Reported!</h2>
        <p>Finding potential matches… redirecting to results.</p>
      </motion.div>
    </div>
  );

  return (
    <div className="report-page">
      <div className="report-page__header">
        <h1>Report a Lost Item</h1>
        <p>Fill in the details below. Our AI will search for potential matches instantly.</p>
      </div>

      <motion.div
        className="report-card"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      >
        <form onSubmit={handleSubmit} noValidate>

          {/* ── Drag & Drop ── */}
          <div className="report-section-label">
            <Image size={15} /> Item Photo <span className="report-optional">(optional but recommended)</span>
          </div>
          <div
            className={`drop-zone ${dragging ? 'drop-zone--active' : ''} ${image ? 'drop-zone--filled' : ''}`}
            onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
            onClick={() => !image && fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} />
            <AnimatePresence mode="wait">
              {image ? (
                <motion.div key="preview" className="drop-preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <img src={image.preview} alt="Preview" className="drop-preview__img" />
                  <button type="button" className="drop-preview__remove" onClick={(e) => { e.stopPropagation(); removeImage(); }}>
                    <X size={14} />
                  </button>
                </motion.div>
              ) : (
                <motion.div key="empty" className="drop-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <Upload size={28} />
                  <p><strong>Drag &amp; drop</strong> or click to upload</p>
                  <span>PNG, JPG, WEBP up to 10 MB</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Fields ── */}
          <div className="report-section-label mt-6"><Tag size={15}/> Item Details</div>

          <div className="report-grid">
            {/* Title */}
            <div className={`form-group ${errors.title ? 'has-error' : ''}`}>
              <label className="report-label">Item Name *</label>
              <input className={`form-input ${errors.title ? 'error' : ''}`} placeholder="e.g. MacBook Pro 14-inch" value={form.title} onChange={set('title')} />
              {errors.title && <p className="form-error"><AlertCircle size={12}/> {errors.title}</p>}
            </div>

            {/* Category */}
            <div className={`form-group ${errors.category ? 'has-error' : ''}`}>
              <label className="report-label">Category *</label>
              <div className="select-wrapper">
                <select className="form-select" value={form.category} onChange={set('category')}>
                  <option value="">Select category…</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              {errors.category && <p className="form-error"><AlertCircle size={12}/> {errors.category}</p>}
            </div>
          </div>

          {/* Description */}
          <div className={`form-group ${errors.description ? 'has-error' : ''}`}>
            <label className="report-label">Description *</label>
            <textarea className={`form-textarea ${errors.description ? 'error' : ''}`} rows={3}
              placeholder="Describe color, brand, unique identifying features…"
              value={form.description} onChange={set('description')}
            />
            {errors.description && <p className="form-error"><AlertCircle size={12}/> {errors.description}</p>}
          </div>

          <div className="report-grid">
            {/* Location */}
            <div className={`form-group ${errors.location ? 'has-error' : ''}`}>
              <label className="report-label"><MapPin size={13}/> Last Seen Location *</label>
              <input className={`form-input ${errors.location ? 'error' : ''}`}
                placeholder="e.g. Library 2nd Floor" value={form.location} onChange={set('location')} />
              {errors.location && <p className="form-error"><AlertCircle size={12}/> {errors.location}</p>}
            </div>

            {/* Date */}
            <div className={`form-group ${errors.date ? 'has-error' : ''}`}>
              <label className="report-label"><Calendar size={13}/> Date Lost *</label>
              <input type="date" className={`form-input ${errors.date ? 'error' : ''}`}
                value={form.date} onChange={set('date')} max={new Date().toISOString().split('T')[0]} />
              {errors.date && <p className="form-error"><AlertCircle size={12}/> {errors.date}</p>}
            </div>
          </div>

          {errors.api && <div className="auth-alert mt-4"><AlertCircle size={16}/> {errors.api}</div>}

          <button type="submit" className="btn btn-primary w-full mt-6" style={{ padding: '14px', fontSize: 16 }} disabled={loading}>
            {loading ? <><span className="spinner"/> Finding Matches…</> : '🔍 Submit & Find Matches'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
