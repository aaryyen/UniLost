import React from 'react';
import { motion } from 'framer-motion';
import { BarChart2, TrendingUp, MapPin, Tag, Award } from 'lucide-react';
import { similarityGradient } from '../utils/similarityColor';

const DATA = [
  { label: 'Electronics',   pct: 42, color: 'var(--blue)' },
  { label: 'Accessories',   pct: 28, color: 'var(--teal)' },
  { label: 'ID / Cards',    pct: 15, color: 'var(--orange)' },
  { label: 'Books & Notes', pct: 9,  color: 'var(--green)' },
  { label: 'Other',         pct: 6,  color: 'var(--gray-400)' },
];

const LOCATIONS = [
  { label: 'Library',        count: 34 },
  { label: 'Cafeteria',      count: 21 },
  { label: 'Computer Lab',   count: 18 },
  { label: 'Main Gate',      count: 14 },
  { label: 'Sports Complex', count: 11 },
];

export default function AnalyticsPage() {
  return (
    <div style={{ paddingBottom: 64 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>Platform Analytics</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 15 }}>Insights into campus recovery trends.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Categories */}
        <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--gray-100)', padding: 28, boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Tag size={16} color="var(--blue)"/>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy)' }}>Most Lost Categories</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {DATA.map((d, i) => (
              <motion.div key={d.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, fontWeight: 600, color: 'var(--navy)' }}>
                  <span>{d.label}</span><span style={{ color: d.color }}>{d.pct}%</span>
                </div>
                <div className="progress-bar-track">
                  <motion.div
                    className="progress-bar-fill"
                    style={{ background: d.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${d.pct}%` }}
                    transition={{ duration: 1, delay: i * 0.1 }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Locations */}
        <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--gray-100)', padding: 28, boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <MapPin size={16} color="var(--teal)"/>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy)' }}>Top Loss Locations</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {LOCATIONS.map((loc, i) => (
              <motion.div
                key={loc.label}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: 'var(--gray-50)' }}
              >
                <span style={{ fontSize: 14, color: 'var(--gray-700)', fontWeight: 500 }}>{i + 1}. {loc.label}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{loc.count} items</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recovery rate card */}
        <div style={{ background: 'linear-gradient(135deg, var(--navy), var(--navy-light))', borderRadius: 20, padding: 28, color: 'white', gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Award size={18}/>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Overall Recovery Rate</h3>
          </div>
          <div style={{ fontSize: 52, fontWeight: 900, fontFamily: 'var(--font-display)', letterSpacing: '-0.03em', marginBottom: 8 }}>67%</div>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>of reported items are successfully returned to their owners within 7 days.</p>
          <div className="progress-bar-track" style={{ background: 'rgba(255,255,255,0.15)', marginTop: 16 }}>
            <motion.div
              style={{ height: '100%', background: 'linear-gradient(90deg,#34D399,#10B981)', borderRadius: 999 }}
              initial={{ width: 0 }} animate={{ width: '67%' }} transition={{ duration: 1.2, delay: 0.5 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
