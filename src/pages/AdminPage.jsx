import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import authService from '../services/authService';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
import { formatDate } from '../utils/formatDate';
import './AdminPage.css';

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

function splitItems(items) {
  return {
    lost: items.filter((item) => item.type === 'lost'),
    found: items.filter((item) => item.type === 'found'),
  };
}

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      authService.getUsers().catch(() => ({ users: [] })),
      itemService.getAllItems().catch(() => ({ items: [] })),
      claimService.getAllClaims().catch(() => ({ claims: [] })),
    ])
      .then(([usersResponse, itemsResponse, claimsResponse]) => {
        setUsers(usersResponse.users || []);
        setItems(itemsResponse.items || []);
        setClaims(claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const collections = useMemo(() => splitItems(items), [items]);

  const handleClaimUpdate = async (claimId, action) => {
    if (action === 'approve') {
      await claimService.approveClaim(claimId);
      setClaims((current) => current.map((claim) => (
        (claim._id || claim.id) === claimId ? { ...claim, status: 'approved' } : claim
      )));
      return;
    }

    await claimService.rejectClaim(claimId);
    setClaims((current) => current.map((claim) => (
      (claim._id || claim.id) === claimId ? { ...claim, status: 'rejected' } : claim
    )));
  };

  return (
    <motion.div className="admin-page" initial="hidden" animate="show" variants={pageVariants}>
      <motion.header className="admin-header" variants={itemVariants}>
        <h1>Admin</h1>
        <p>Review claims, monitor the item database, and inspect registered users.</p>
      </motion.header>

      <motion.section className="admin-summary" variants={staggerContainer}>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Users</span>
          <strong>{loading ? '—' : (users || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Lost items</span>
          <strong>{loading ? '—' : (collections.lost || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Found items</span>
          <strong>{loading ? '—' : (collections.found || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Pending claims</span>
          <strong>{loading ? '—' : ((claims || []).filter((claim) => claim.status === 'pending') || []).length}</strong>
        </motion.div>
      </motion.section>

      <motion.section className="admin-panel" variants={itemVariants}>
        <div className="admin-panel__header">
          <h2>Claim verification</h2>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>User</th>
                <th>Report</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((claim) => {
                const claimId = claim._id || claim.id;
                return (
                  <tr key={claimId}>
                    <td>{claim.itemId?.title || '—'}</td>
                    <td>{claim.userId?.name || '—'}</td>
                    <td>{claim.reportId?.title || '—'}</td>
                    <td><span className="badge badge-gray">{claim.status}</span></td>
                    <td>{formatDate(claim.createdAt)}</td>
                    <td>
                      {claim.status === 'pending' ? (
                        <div className="admin-actions">
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleClaimUpdate(claimId, 'approve')}>
                            Approve
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleClaimUpdate(claimId, 'reject')}>
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="admin-muted">Resolved</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.section>

      <motion.section className="admin-grid" variants={staggerContainer}>
        <motion.div className="admin-panel" variants={itemVariants}>
          <div className="admin-panel__header">
            <h2>Lost items</h2>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Owner</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {collections.lost.map((item) => (
                  <tr key={item._id || item.id}>
                    <td>{item.title}</td>
                    <td>{item.reportedBy?.name || '—'}</td>
                    <td>{item.category}</td>
                    <td>{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div className="admin-panel" variants={itemVariants}>
          <div className="admin-panel__header">
            <h2>Found items</h2>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Owner</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {collections.found.map((item) => (
                  <tr key={item._id || item.id}>
                    <td>{item.title}</td>
                    <td>{item.reportedBy?.name || '—'}</td>
                    <td>{item.category}</td>
                    <td>{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.section>

      <motion.section className="admin-panel" variants={itemVariants}>
        <div className="admin-panel__header">
          <h2>Users</h2>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>College ID</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account._id || account.id}>
                  <td>{account.name}</td>
                  <td>{account.email}</td>
                  <td>{account.collegeId}</td>
                  <td>{account.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </motion.div>
  );
}
