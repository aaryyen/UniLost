import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, BarChart2, TrendingUp, MapPin, Package } from 'lucide-react';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import { timeAgo } from '../utils/formatDate';
import './AdminPage.css';

const statusBadge = (s) => ({ pending: 'badge-orange', approved: 'badge-green', rejected: 'badge-red' }[s] || 'badge-gray');

const ANALYTICS = [
  { label: 'Most Lost Category', value: 'Electronics', icon: <Package size={20}/>, color: 'blue' },
  { label: 'Top Location',       value: 'Library',     icon: <MapPin size={20}/>,   color: 'teal' },
  { label: 'Recovery Rate',      value: '67%',         icon: <TrendingUp size={20}/>,color: 'green' },
  { label: 'Pending Review',     value: '3',           icon: <BarChart2 size={20}/>, color: 'orange' },
];

export default function AdminPage() {
  const [claims,  setClaims]  = useState([]);
  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([claimService.getAllClaims(), itemService.getAllItems()])
      .then(([c, i]) => { setClaims(c.claims); setItems(i.items); })
      .finally(() => setLoading(false));
  }, []);

  const handleApprove = async (id) => {
    await claimService.approveClaim(id);
    setClaims((prev) => prev.map((c) => c.id === id ? { ...c, status: 'approved' } : c));
  };
  const handleReject = async (id) => {
    await claimService.rejectClaim(id);
    setClaims((prev) => prev.map((c) => c.id === id ? { ...c, status: 'rejected' } : c));
  };

  const fade = (i) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.08 } });

  return (
    <div className="admin-page">
      <motion.div {...fade(0)} className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Manage claims, items, and platform analytics.</p>
      </motion.div>

      {/* Analytics cards */}
      <div className="admin-analytics">
        {ANALYTICS.map((a, i) => (
          <motion.div key={a.label} className={`admin-stat admin-stat--${a.color}`} {...fade(i)}>
            <div className={`admin-stat__icon admin-stat__icon--${a.color}`}>{a.icon}</div>
            <div>
              <div className="admin-stat__value">{a.value}</div>
              <div className="admin-stat__label">{a.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Claims Table */}
      <motion.div {...fade(4)} className="admin-section">
        <h2 className="admin-section__title">Claim Requests</h2>
        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-skeleton-rows">
              {[1,2,3].map(i => <div key={i} className="admin-skeleton-row"/>)}
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Claim ID</th>
                  <th>Item</th>
                  <th>College ID</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.id}</td>
                    <td><strong>{c.itemTitle}</strong></td>
                    <td>{c.collegeId}</td>
                    <td>{timeAgo(c.submittedAt)}</td>
                    <td><span className={`badge ${statusBadge(c.status)}`}>{c.status}</span></td>
                    <td>
                      <div className="admin-actions">
                        {c.status === 'pending' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => handleApprove(c.id)}>
                              <CheckCircle2 size={13}/> Approve
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleReject(c.id)}>
                              <XCircle size={13}/> Reject
                            </button>
                          </>
                        )}
                        {c.status !== 'pending' && <span className="admin-resolved">Resolved</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>

      {/* Items Table */}
      <motion.div {...fade(5)} className="admin-section mt-8">
        <h2 className="admin-section__title">All Reported Items</h2>
        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-skeleton-rows">
              {[1,2,3].map(i => <div key={i} className="admin-skeleton-row"/>)}
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="mono">{item.id}</td>
                    <td><strong>{item.title}</strong></td>
                    <td>
                      <span className={`badge ${item.type === 'lost' ? 'badge-blue' : 'badge-green'}`}>
                        {item.type}
                      </span>
                    </td>
                    <td>{item.category}</td>
                    <td>{item.location}</td>
                    <td>
                      <span className={`badge ${item.status === 'matched' ? 'badge-green' : 'badge-orange'}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>
    </div>
  );
}
