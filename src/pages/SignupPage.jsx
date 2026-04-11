import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

export default function SignupPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    studentId: '',
    password: '',
    mobile: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (signupError) {
      setError(signupError.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--wide">
        <div className="auth-card__header">
          <Link to="/" className="auth-card__brand">UniLost</Link>
          <h1>Create account</h1>
          <p>Register with your campus details to submit reports and manage claims.</p>
        </div>

        {error && <div className="auth-alert">{error}</div>}

        <form onSubmit={submit} className="auth-form auth-form--grid">
          <div className="form-group">
            <label>Full name</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Your name"
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="name@university.edu"
            />
          </div>

          <div className="form-group">
            <label>Student / staff ID</label>
            <input
              className="form-input"
              value={form.studentId}
              onChange={(event) => setForm((current) => ({ ...current, studentId: event.target.value }))}
              placeholder="CS2024001"
            />
          </div>

          <div className="form-group">
            <label>Mobile number</label>
            <input
              className="form-input"
              value={form.mobile}
              onChange={(event) => setForm((current) => ({ ...current, mobile: event.target.value }))}
              placeholder="+91 98765 43210"
            />
          </div>

          <div className="form-group auth-form__full">
            <label>Password</label>
            <input
              type="password"
              className="form-input"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              placeholder="At least 8 characters"
            />
          </div>

          <button type="submit" className="btn btn-primary auth-form__full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
