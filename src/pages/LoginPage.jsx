import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('user');
  const [error, setError] = useState('');
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || (mode === 'admin' ? '/admin' : '/dashboard');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const signedInUser = await login(form);

      if (mode === 'admin' && signedInUser?.role !== 'admin') {
        await logout();
        setError('These credentials do not belong to an admin account.');
        return;
      }

      navigate(mode === 'admin' ? '/admin' : from, { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <Link to="/" className="auth-card__brand">UniLost</Link>
          <h1>{mode === 'admin' ? 'Admin login' : 'Sign in'}</h1>
          <p>{mode === 'admin' ? 'Use an admin account to review claims and manage records.' : 'Access your recovery dashboard and claim updates.'}</p>
        </div>

        <div className="auth-mode-switch">
          <button
            type="button"
            className={`auth-mode-switch__option ${mode === 'user' ? 'auth-mode-switch__option--active' : ''}`}
            onClick={() => setMode('user')}
          >
            User login
          </button>
          <button
            type="button"
            className={`auth-mode-switch__option ${mode === 'admin' ? 'auth-mode-switch__option--active' : ''}`}
            onClick={() => setMode('admin')}
          >
            Login as Admin
          </button>
        </div>

        {error && <div className="auth-alert">{error}</div>}

        <form onSubmit={submit} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="name@university.edu"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="auth-password">
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button type="button" className="auth-password__toggle" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in…' : mode === 'admin' ? 'Continue as admin' : 'Continue'}
          </button>
        </form>

        <p className="auth-switch">
          Need an account? <Link to="/signup">Create one</Link>
        </p>
      </div>
    </div>
  );
}
