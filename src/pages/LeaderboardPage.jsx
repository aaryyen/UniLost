import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Inbox, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import AvatarCharacter from '../components/AvatarCharacter';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { buildLeaderboard } from '../services/experienceService';
import itemService from '../services/itemService';
import './LeaderboardPage.css';

const TABS = [
  { id: 'returned', label: 'Most items returned' },
  { id: 'claims', label: 'Most claims completed' },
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

export default function LeaderboardPage() {
  const { user } = useAuth();
  const { store } = useExperience();
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('returned');

  useEffect(() => {
    itemService
      .getContributorSummary()
      .then((response) => setContributors(response.contributors || []))
      .finally(() => setLoading(false));
  }, []);

  const leaderboard = useMemo(() => buildLeaderboard({
    contributors,
    currentUser: user,
    store,
  }), [contributors, store, user]);

  const category = leaderboard.categories[activeTab];
  const myRank = leaderboard.currentUserRanks[activeTab];

  return (
    <motion.div className="contributors-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.header className="contributors-header" variants={itemVariants}>
        <div>
          <h1>Contributors</h1>
          <p>Recognition for people who help return items and complete verified claims.</p>
        </div>

        {myRank && (
          <div className="contributors-rank-card">
            <span className="badge badge-blue">Your rank</span>
            <strong>#{myRank.rank}</strong>
            <small>{myRank.score} in this category</small>
          </div>
        )}
      </motion.header>

      <motion.div className="contributors-tabs" variants={itemVariants}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`contributors-tab ${activeTab === tab.id ? 'contributors-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {loading ? (
        <motion.div className="contributors-empty" variants={itemVariants}>
          <span className="contributors-empty__icon"><Trophy size={18} /></span>
          <strong>Loading contributors</strong>
        </motion.div>
      ) : !((category?.rows || []).length) ? (
        <motion.div className="contributors-empty" variants={itemVariants}>
          <span className="contributors-empty__icon"><Inbox size={18} /></span>
          <strong>No contributor activity yet</strong>
          <p>Recognition appears here once items start getting returned.</p>
        </motion.div>
      ) : (
        <motion.section className="contributors-list" variants={staggerContainer}>
          {category.rows.map((entry) => (
            <motion.div key={`${activeTab}-${entry.userId}`} variants={itemVariants}>
              <Link to={`/profile/${entry.userId}`} className="contributors-row">
                <span className="contributors-row__rank">#{entry.rank}</span>
                <AvatarCharacter profile={entry.profile} size="sm" />
                <div className="contributors-row__copy">
                  <strong>{entry.name}</strong>
                  <span>
                    {entry.itemsReturned} returned • {entry.claimsCompleted} claims • {entry.campusCredits} credits
                  </span>
                </div>
                <div className="contributors-row__score">
                  <strong>{entry.score}</strong>
                  <small>{activeTab === 'returned' ? 'returned' : 'claims'}</small>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.section>
      )}
    </motion.div>
  );
}
