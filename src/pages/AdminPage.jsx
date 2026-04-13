import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import authService from '../services/authService';
import claimService from '../services/claimService';
import itemService from '../services/itemService';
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
    const fetchAdminClaims = async () => {
      const token = localStorage.getItem('unilost_token');
      console.log('TOKEN:', token);

      const res = await fetch('http://localhost:5000/api/claims', {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      console.log('RAW API RESPONSE:', data);
      console.log('CLAIMS RESPONSE:', data);

      return {
        claims: Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [],
        count: Array.isArray(data.data) ? data.data.length : 0,
      };
    };

    Promise.all([
      authService.getUsers().catch(() => ({ users: [] })),
      itemService.getAllItems().catch(() => ({ items: [] })),
      fetchAdminClaims().catch(() => ({ claims: [] })),
    ])
      .then(([usersResponse, itemsResponse, claimsResponse]) => {
        setUsers(usersResponse.users || []);
        setItems(itemsResponse.items || []);
        setClaims(claimsResponse.claims || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const collections = useMemo(() => splitItems(items), [items]);

  const handleAccept = async (claimId) => {
    console.log('ACCEPTING CLAIM ID:', claimId);
    await claimService.approveClaim(claimId);
    setClaims((current) => current.map((claim) => (
      (claim.id || claim._id) === claimId ? { ...claim, status: 'accepted' } : claim
    )));
  };

  const handleReject = async (claimId) => {
    console.log('REJECTING CLAIM ID:', claimId);
    await claimService.rejectClaim(claimId);
    setClaims((current) => current.map((claim) => (
      (claim.id || claim._id) === claimId ? { ...claim, status: 'rejected' } : claim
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
          <strong>{loading ? 'â€”' : (users || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Lost items</span>
          <strong>{loading ? 'â€”' : (collections.lost || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Found items</span>
          <strong>{loading ? 'â€”' : (collections.found || []).length}</strong>
        </motion.div>
        <motion.div className="admin-summary__card" variants={itemVariants}>
          <span>Pending claims</span>
          <strong>{loading ? 'â€”' : ((claims || []).filter((claim) => claim.status === 'pending') || []).length}</strong>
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
              {console.log('TABLE CLAIMS STATE:', claims, typeof claims, Array.isArray(claims))}
              {claims.map((claim) => (
                <tr key={claim.id || claim._id}>
                  <td>{claim.lostReportId?.title}</td>
                  <td>{claim.claimerId?.name}</td>
                  <td>{claim.custodyType}</td>
                  <td>{claim.status}</td>
                  <td>{new Date(claim.submittedAt).toLocaleDateString()}</td>
                  <td>
                    {claim.status === 'pending' && (
                      <div className="admin-actions">
                        <button
                          type="button"
                          onClick={() => handleAccept(claim.id)}
                          className="accept-btn"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(claim.id)}
                          className="reject-btn"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {claim.status === 'accepted' && (
                      <button type="button" className="accepted-btn" disabled>
                        Accepted
                      </button>
                    )}
                    {claim.status === 'rejected' && (
                      <button type="button" className="rejected-btn" disabled>
                        Rejected
                      </button>
                    )}
                  </td>
                </tr>
              ))}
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
                    <td>{item.reportedBy?.name || 'â€”'}</td>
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
                    <td>{item.reportedBy?.name || 'â€”'}</td>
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

