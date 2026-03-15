import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertCircle, PackageSearch } from 'lucide-react';
import itemService from '../services/itemService';
import { formatDate } from '../utils/formatDate';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    itemService.getUserItems().then((r) => setItems(r.items)).finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ paddingBottom: 64 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>Activity History</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 15 }}>All your reported lost and found items.</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1,2,3].map(i => <div key={i} style={{ height: 64, borderRadius: 14, background: 'var(--gray-100)', animation: 'shimmer 1.2s infinite', backgroundSize: '200% 100%' }}/>)}
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: 18, border: '1px solid var(--gray-100)', boxShadow: 'var(--shadow-sm)', overflow: 'hidden' }}>
          {items.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '16px 24px',
                borderBottom: i < items.length - 1 ? '1px solid var(--gray-100)' : 'none',
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: item.type === 'lost' ? 'var(--blue-pale)' : 'var(--green-pale)',
                color: item.type === 'lost' ? 'var(--blue)' : 'var(--green)',
                flexShrink: 0,
              }}>
                {item.type === 'lost' ? <AlertCircle size={16}/> : <PackageSearch size={16}/>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: 'var(--navy)', fontSize: 14 }}>{item.title}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>{item.location} · {item.category}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                <span className={`badge ${item.status === 'matched' ? 'badge-green' : 'badge-orange'}`}>{item.status}</span>
                <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>{formatDate(item.date)}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
