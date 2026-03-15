import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, User, CreditCard, AlertCircle, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

// ─── Field is defined OUTSIDE SignupPage ──────────────────────────────────────
// Critical: defining it inside would cause React to unmount/remount the input
// on every keystroke (new component reference each render = focus loss bug).
function Field({ id, label, type = 'text', icon: Icon, err, val, onChange, rightEl }) {
  return (
    <div className="form-group float-group">
      <div className="auth-input-wrap">
        <Icon size={16} className="auth-input-icon" />
        <input
          id={id}
          type={type}
          className={`form-input auth-input ${err ? 'error' : ''}`}
          placeholder=" "
          value={val}
          onChange={onChange}
          autoComplete={id}
        />
        <label htmlFor={id} className="float-label auth-float-label">{label}</label>
        {rightEl}
      </div>
      {err && <p className="form-error"><AlertCircle size={12} /> {err}</p>}
    </div>
  );
}

// ─── Signup Page ──────────────────────────────────────────────────────────────
export default function SignupPage() {
  const [form,    setForm]    = useState({ name: '', email: '', studentId: '', password: '', confirm: '' });
  const [errors,  setErrors]  = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiErr,  setApiErr]  = useState('');

  const { register } = useAuth();
  const navigate     = useNavigate();

  const validate = () => {
    const e = {};
    if (!form.name)       e.name      = 'Full name is required.';
    if (!form.email)      e.email     = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.studentId)  e.studentId = 'Student / Staff ID is required.';
    if (!form.password)   e.password  = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Minimum 8 characters.';
    if (form.password !== form.confirm) e.confirm  = 'Passwords do not match.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({}); setApiErr(''); setLoading(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setApiErr(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => {
    setForm((p) => ({ ...p, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: '' }));
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-card auth-card--wide"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="auth-card__header">
          <Link to="/" className="auth-card__logo">
            <span className="auth-card__logo-icon"><MapPin size={16} /></span>
            Uni<strong>Lost</strong>
          </Link>
          <h1 className="auth-card__title">Create your account</h1>
          <p className="auth-card__sub">Join the campus recovery network</p>
        </div>

        {apiErr && <div className="auth-alert"><AlertCircle size={16} /> {apiErr}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <Field
            id="name"
            label="Full name"
            icon={User}
            err={errors.name}
            val={form.name}
            onChange={set('name')}
          />
          <Field
            id="email"
            label="University email"
            icon={Mail}
            type="email"
            err={errors.email}
            val={form.email}
            onChange={set('email')}
          />
          <Field
            id="studentId"
            label="Student / Staff ID"
            icon={CreditCard}
            err={errors.studentId}
            val={form.studentId}
            onChange={set('studentId')}
          />
          <Field
            id="password"
            label="Password"
            type={showPwd ? 'text' : 'password'}
            icon={Lock}
            err={errors.password}
            val={form.password}
            onChange={set('password')}
            rightEl={
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPwd(!showPwd)}
                tabIndex={-1}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          <Field
            id="confirm"
            label="Confirm password"
            type="password"
            icon={Lock}
            err={errors.confirm}
            val={form.confirm}
            onChange={set('confirm')}
          />

          <button type="submit" className="btn btn-primary w-full mt-4" disabled={loading}>
            {loading ? <><span className="spinner" /> Creating account&hellip;</> : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
