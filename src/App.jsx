import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ExperienceProvider } from './context/ExperienceContext';
import { ThemeProvider } from './context/ThemeContext';

import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

import AdminPage from './pages/AdminPage';
import ClaimVerificationPage from './pages/ClaimVerificationPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import LandingPage from './pages/LandingPage';
import LeaderboardPage from './pages/LeaderboardPage';
import LoginPage from './pages/LoginPage';
import MatchResultsPage from './pages/MatchResultsPage';
import ProfilePage from './pages/ProfilePage';
import ReportFoundPage from './pages/ReportFoundPage';
import ReportLostPage from './pages/ReportLostPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ExperienceProvider>
          <Router>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
              </Route>

              <Route
                element={(
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                )}
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/report-lost" element={<ReportLostPage />} />
                <Route path="/report-found" element={<ReportFoundPage />} />
                <Route path="/matches" element={<MatchResultsPage />} />
                <Route path="/claim" element={<ClaimVerificationPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/analytics" element={<Navigate to="/dashboard" replace />} />
                <Route path="/contributors" element={<LeaderboardPage />} />
                <Route path="/leaderboard" element={<Navigate to="/contributors" replace />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/:profileId" element={<ProfilePage />} />
              </Route>

              <Route
                path="/admin"
                element={(
                  <ProtectedRoute adminOnly>
                    <DashboardLayout />
                  </ProtectedRoute>
                )}
              >
                <Route index element={<AdminPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </ExperienceProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
