import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import itemService from '../services/itemService';
import { similarityColor, similarityGradient, similarityLabel, similarityBadgeClass } from '../utils/similarityColor';
import { formatShort } from '../utils/formatDate';
import './MatchResultsPage.css';

function MatchCard({ match, index }) {
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFilled(true), 300 + index * 200);
    return () => clearTimeout(t);
  }, [index]);

  return (
    <motion.div
      className="match-card"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.12 }}
    >
      {/* Rank badge */}
      <div className={`match-card__rank ${index === 0 ? 'match-card__rank--top' : ''}`}>
        #{index + 1}
      </div>

      {/* Image */}
      <div className="match-card__img">
        {match.image
          ? <img src={match.image} alt={match.title}/>
          : <div className="match-card__img-placeholder">
              <Sparkles size={28}/>
            </div>
        }
      </div>

      {/* Body */}
      <div className="match-card__body">
        <div className="match-card__top">
          <h3 className="match-card__title">{match.title}</h3>
          <span className={`badge ${similarityBadgeClass(match.similarityScore)}`}>
            {similarityLabel(match.similarityScore)}
          </span>
        </div>

        <p className="match-card__desc">{match.description}</p>

        <div className="match-card__meta">
          <span><MapPin size={13}/> {match.location}</span>
          <span><Calendar size={13}/> {formatShort(match.date)}</span>
        </div>

        {/* Similarity bar */}
        <div className="match-score">
          <div className="match-score__label">
            <span>AI Similarity Score</span>
            <span className="match-score__pct" style={{ color: similarityColor(match.similarityScore) }}>
              {match.similarityScore}%
            </span>
          </div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{
                width: filled ? `${match.similarityScore}%` : '0%',
                background: similarityGradient(match.similarityScore),
                transition: 'width 1.1s cubic-bezier(0.4,0,0.2,1)',
              }}
            />
          </div>
        </div>

        <Link
          to={`/claim?matchId=${match.id}`}
          className="btn btn-primary w-full mt-4"
          style={{ justifyContent: 'center' }}
        >
          Claim This Item <ArrowRight size={15}/>
        </Link>
      </div>
    </motion.div>
  );
}

export default function MatchResultsPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    itemService.getMatches('current')
      .then((r) => setMatches(r.matches))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="matches-page">
      <motion.div
        className="matches-page__header"
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      >
        <div className="section-label"><Sparkles size={13}/> AI-Powered Results</div>
        <h1>Potential Matches Found</h1>
        <p>Our AI has ranked {matches.length} items by visual and descriptive similarity to your report.</p>
      </motion.div>

      {loading ? (
        <div className="matches-loading">
          {[1,2,3].map(i => <div key={i} className="match-skeleton" />)}
        </div>
      ) : matches.length === 0 ? (
        <div className="matches-empty">
          <Sparkles size={40}/>
          <h3>No matches yet</h3>
          <p>We'll notify you when a match is found.</p>
        </div>
      ) : (
        <div className="matches-grid">
          {matches.map((m, i) => <MatchCard key={m.id} match={m} index={i}/>)}
        </div>
      )}
    </div>
  );
}
