import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import AvatarCharacter from '../components/AvatarCharacter';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { useTheme } from '../context/ThemeContext';
import claimService from '../services/claimService';
import {
  buildUserStats,
  CREDIT_USE_CASES,
  getProfileView,
} from '../services/experienceService';
import itemService from '../services/itemService';
import './ProfilePage.css';

const TABS = [
  { id: 'rewards', label: 'Rewards / inventory' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'contributions', label: 'Contribution breakdown' },
];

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

function StatCard({ label, value }) {
  return (
    <div className="profile-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function ProfilePage() {
  const { profileId } = useParams();
  const { user } = useAuth();
  const { store, setFeaturedBadge } = useExperience();
  const { mode, accentColor } = useTheme();
  const [contributors, setContributors] = useState([]);
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('rewards');

  useEffect(() => {
    Promise.all([
      itemService.getContributorSummary().catch(() => ({ contributors: [] })),
      itemService.getMyItems().catch(() => ({ items: [] })),
      claimService.getMyClaims().catch(() => ({ claims: [] })),
    ])
      .then(([contributorsResponse, itemsResponse, claimsResponse]) => {
        setContributors(contributorsResponse.contributors || []);
        setItems(itemsResponse.items || []);
        setClaims(claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const currentStats = useMemo(() => buildUserStats({
    items,
    claims,
    userId: user?._id || user?.id,
  }), [claims, items, user?._id, user?.id]);

  const profileView = useMemo(() => getProfileView({
    profileId,
    currentUser: user,
    store,
    contributorSummary: contributors,
    currentStats,
  }), [contributors, currentStats, profileId, store, user]);

  const profile = profileView.profile;

  if (loading) {
    return <div className="profile-page__empty">Loading profile…</div>;
  }

  return (
    <motion.div className="profile-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.section className="profile-hero" variants={itemVariants}>
        <div className="profile-hero__main">
          <AvatarCharacter profile={profile} size="lg" />
          <div className="profile-hero__copy">
            <span className="badge badge-gray">{profileView.editable ? 'Your profile' : 'Read only'}</span>
            <h1>{profileView.name}</h1>
            <p>{profileView.role === 'admin' ? 'Admin account' : 'Campus member'}</p>
          </div>
        </div>

        <motion.div className="profile-stats" variants={staggerContainer}>
          <motion.div variants={itemVariants}><StatCard label="Campus Credits" value={profile.campusCredits || 0} /></motion.div>
          <motion.div variants={itemVariants}><StatCard label="Reports" value={profile.stats?.reportsSubmitted || 0} /></motion.div>
          <motion.div variants={itemVariants}><StatCard label="Claims completed" value={profile.stats?.claimsCompleted || 0} /></motion.div>
        </motion.div>
      </motion.section>

      <motion.div className="profile-tabs" variants={itemVariants}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`profile-tab ${activeTab === tab.id ? 'profile-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {activeTab === 'rewards' && (
        <motion.section className="profile-panel" variants={itemVariants}>
          <div className="profile-panel__split">
            <div className="profile-card">
              <span className="profile-card__label">Campus Credits</span>
              <strong>{profile.campusCredits || 0}</strong>
              <p>Credits are earned from found-item submissions and approved claims.</p>
            </div>

            <div className="profile-card">
              <span className="profile-card__label">Planned uses</span>
              <div className="profile-list">
                {CREDIT_USE_CASES.map((useCase) => (
                  <span key={useCase} className="profile-list__item">{useCase}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="profile-section">
            <h2>Badges</h2>
                {(profile.badges || []).length ? (
              <motion.div className="profile-badge-grid" variants={staggerContainer}>
                {profile.badges.map((badge) => (
                  <motion.div key={badge.id} className="profile-badge-card" variants={itemVariants}>
                    <strong>{badge.label}</strong>
                    <p>{badge.description}</p>
                    {profile.featuredBadge?.id === badge.id && (
                      <span className="badge badge-blue">Featured</span>
                    )}
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <div className="profile-page__empty">No badges unlocked yet.</div>
            )}
          </div>
        </motion.section>
      )}

      {activeTab === 'appearance' && (
        <motion.section className="profile-panel" variants={itemVariants}>
          <div className="profile-section">
            <h2>Appearance</h2>
            {profileView.editable ? (
              <div className="profile-appearance-grid">
                <div className="profile-card">
                  <span className="profile-card__label">Theme settings</span>
                  <ThemeSwitcher />
                </div>

                <div className="profile-card">
                  <span className="profile-card__label">Preview</span>
                  <div className="profile-theme-preview">
                    <div className="profile-theme-preview__top">
                      <span>{mode === 'dark' ? 'Dark mode' : 'Light mode'}</span>
                      <span
                        className="profile-theme-preview__accent"
                        style={{ '--preview-accent': accentColor }}
                      />
                    </div>
                    <div className="profile-theme-preview__card">
                      <strong>UniLost</strong>
                      <p>Theme updates are applied globally and saved automatically.</p>
                      <button type="button" className="profile-theme-preview__button">Primary action</button>
                    </div>
                  </div>
                </div>

                <div className="profile-card profile-card--full">
                  <span className="profile-card__label">Featured badge</span>
              {(profile.badges || []).length ? (
                    <motion.div className="profile-option-grid" variants={staggerContainer}>
                      {profile.badges.map((badge) => (
                        <motion.button
                          key={badge.id}
                          type="button"
                          className={`profile-option ${profile.featuredBadge?.id === badge.id ? 'profile-option--active' : ''}`}
                          onClick={() => setFeaturedBadge(badge.id)}
                          variants={itemVariants}
                        >
                          <strong>{badge.label}</strong>
                          <span>{badge.description}</span>
                        </motion.button>
                      ))}
                    </motion.div>
                  ) : (
                    <div className="profile-page__empty">Unlock a badge to feature it on your profile.</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="profile-card">
                <span className="profile-card__label">Current selection</span>
                <strong>{profile.featuredBadge?.label || 'No featured badge'}</strong>
                <p>{profile.featuredBadge?.description || 'This user has not highlighted a badge yet.'}</p>
              </div>
            )}
          </div>
        </motion.section>
      )}

      {activeTab === 'contributions' && (
        <motion.section className="profile-panel" variants={itemVariants}>
          <motion.div className="profile-breakdown" variants={staggerContainer}>
            <motion.div variants={itemVariants}><StatCard label="Lost reports" value={profile.stats?.lostReports || 0} /></motion.div>
            <motion.div variants={itemVariants}><StatCard label="Found reports" value={profile.stats?.foundReports || 0} /></motion.div>
            <motion.div variants={itemVariants}><StatCard label="Claims submitted" value={profile.stats?.claimsSubmitted || 0} /></motion.div>
            <motion.div variants={itemVariants}><StatCard label="Items returned" value={profile.stats?.itemsReturned || 0} /></motion.div>
          </motion.div>

          {!profileView.editable && (
            <Link to="/contributors" className="profile-link">Back to contributors</Link>
          )}
        </motion.section>
      )}
    </motion.div>
  );
}
