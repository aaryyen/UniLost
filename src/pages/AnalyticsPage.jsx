import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, MapPin, Tag } from 'lucide-react';
import itemService from '../services/itemService';

function summarizeBy(items, key) {
  const counts = items.reduce((accumulator, item) => {
    const value = item?.[key] || 'Unknown';
    accumulator[value] = (accumulator[value] || 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count);
}

export default function AnalyticsPage() {
  const [items, setItems] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    Promise.all([
      itemService.getAllItems().catch(() => ({ items: [] })),
      itemService.getAnalytics().catch(() => null),
    ]).then(([itemsResponse, analyticsResponse]) => {
      setItems(itemsResponse.items || []);
      setAnalytics(analyticsResponse);
    });
  }, []);

  const categories = useMemo(() => summarizeBy(items, 'category').slice(0, 5), [items]);
  const locations = useMemo(() => summarizeBy(items, 'location').slice(0, 5), [items]);
  const topCategoryCount = categories[0]?.count || 0;

  return (
    <div style={{ display: 'grid', gap: 24, paddingBottom: 32 }}>
      <div>
        <h1 style={{ fontSize: '24px', marginBottom: 4, color: 'var(--text-strong)' }}>Analytics</h1>
        <p style={{ color: 'var(--text-faint)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Live data</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <section style={{
          background: 'linear-gradient(180deg, var(--surface-2) 0%, var(--surface-1) 100%)',
          borderRadius: 24,
          border: '1px solid var(--border-soft)',
          boxShadow: 'var(--shadow-sm)',
          padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Tag size={16} color="var(--accent-strong)" />
            <h3 style={{ color: 'var(--text-strong)', fontSize: 18 }}>Most reported categories</h3>
          </div>
          {((categories || []).length === 0) ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No category activity</p>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {categories.map((entry, index) => {
                const width = topCategoryCount ? Math.max((entry.count / topCategoryCount) * 100, 10) : 0;

                return (
                  <motion.div key={entry.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.06 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--text)', fontSize: 14, fontWeight: 600 }}>
                      <span>{entry.label}</span>
                      <span style={{ color: 'var(--accent-strong)' }}>{entry.count}</span>
                    </div>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${width}%` }} />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        <section style={{
          background: 'linear-gradient(180deg, var(--surface-2) 0%, var(--surface-1) 100%)',
          borderRadius: 24,
          border: '1px solid var(--border-soft)',
          boxShadow: 'var(--shadow-sm)',
          padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <MapPin size={16} color="var(--accent-strong)" />
            <h3 style={{ color: 'var(--text-strong)', fontSize: 18 }}>Top report locations</h3>
          </div>
          {((locations || []).length === 0) ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No location data</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {locations.map((entry, index) => (
                <motion.div
                  key={entry.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '14px 16px',
                    borderRadius: 18,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-soft)',
                  }}
                >
                  <span style={{ color: 'var(--text)', fontWeight: 600 }}>{entry.label}</span>
                  <span style={{ color: 'var(--text-faint)', fontSize: 13 }}>{entry.count} report{entry.count === 1 ? '' : 's'}</span>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        <section style={{
          gridColumn: '1 / -1',
          background: 'linear-gradient(180deg, rgba(255, 159, 28, 0.12) 0%, rgba(255, 159, 28, 0.05) 100%)',
          borderRadius: 24,
          border: '1px solid var(--accent-outline)',
          boxShadow: 'var(--shadow-sm)',
          padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Award size={18} color="var(--accent-strong)" />
            <h3 style={{ color: 'var(--text-strong)', fontSize: 18 }}>Recovery rate</h3>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(34px, 6vw, 56px)', color: 'var(--text-strong)', marginBottom: 8 }}>
            {analytics ? `${analytics.recoveryRate}%` : 'No activity yet'}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Claimed or returned items</p>
        </section>
      </div>
    </div>
  );
}
