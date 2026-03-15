import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import PublicLayout    from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Guards
import ProtectedRoute from './components/ProtectedRoute';

// Public pages
import LandingPage     from './pages/LandingPage';
import LoginPage       from './pages/LoginPage';
import SignupPage      from './pages/SignupPage';

// Dashboard pages
import DashboardPage        from './pages/DashboardPage';
import ReportLostPage       from './pages/ReportLostPage';
import ReportFoundPage      from './pages/ReportFoundPage';
import MatchResultsPage     from './pages/MatchResultsPage';
import ClaimVerificationPage from './pages/ClaimVerificationPage';
import AdminPage            from './pages/AdminPage';
import ProfilePage          from './pages/ProfilePage';
import HistoryPage          from './pages/HistoryPage';
import AnalyticsPage        from './pages/AnalyticsPage';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* ── Public ────────────────────────────── */}
          <Route element={<PublicLayout />}>
            <Route path="/"       element={<LandingPage />} />
            <Route path="/login"  element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>

          {/* ── Protected Dashboard ───────────────── */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard"    element={<DashboardPage />} />
            <Route path="/report-lost"  element={<ReportLostPage />} />
            <Route path="/report-found" element={<ReportFoundPage />} />
            <Route path="/matches"      element={<MatchResultsPage />} />
            <Route path="/claim"        element={<ClaimVerificationPage />} />
            <Route path="/history"      element={<HistoryPage />} />
            <Route path="/analytics"    element={<AnalyticsPage />} />
            <Route path="/profile"      element={<ProfilePage />} />
          </Route>

          {/* ── Admin (role-gated) ────────────────── */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminPage />} />
          </Route>

          {/* ── Catch all ─────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
