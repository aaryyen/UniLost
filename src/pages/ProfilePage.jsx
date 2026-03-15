import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UserCircle, Mail, CreditCard, Shield, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const [notif, setNotif] = useState(true);

  return (
    <div style={{ paddingBottom: 64 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>My Profile</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 15 }}>Manage your account and preferences.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24 }}>
        {/* Avatar card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          style={{ background: 'white', borderRadius: 20, border: '1px solid var(--gray-100)', boxShadow: 'var(--shadow-sm)', padding: 28, textAlign: 'center', alignSelf: 'start' }}
        >
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--blue), var(--teal))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 800, color: 'white', margin: '0 auto 16px',
          }}>
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>{user?.name}</h3>
          <p style={{ fontSize: 13, color: 'var(--gray-400)', marginBottom: 16 }}>{user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}</p>
          <span className="badge badge-blue">{user?.studentId}</span>
        </motion.div>

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            style={{ background: 'white', borderRadius: 20, border: '1px solid var(--gray-100)', boxShadow: 'var(--shadow-sm)', padding: 28 }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserCircle size={18} color="var(--blue)"/> Account Information
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: <UserCircle size={15}/>, label: 'Full Name', value: user?.name },
                { icon: <Mail size={15}/>,       label: 'Email',     value: user?.email },
                { icon: <CreditCard size={15}/>, label: 'Student ID',value: user?.studentId },
                { icon: <Shield size={15}/>,     label: 'Role',      value: user?.role },
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 12 }}>
                  <span style={{ color: 'var(--gray-400)' }}>{row.icon}</span>
                  <span style={{ fontSize: 13, color: 'var(--gray-500)', width: 100 }}>{row.label}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--navy)' }}>{row.value || '—'}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ background: 'white', borderRadius: 20, border: '1px solid var(--gray-100)', boxShadow: 'var(--shadow-sm)', padding: 28 }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={18} color="var(--blue)"/> Notifications
            </h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--navy)', fontSize: 14 }}>Match Alerts</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>Get notified when AI finds a potential match.</div>
              </div>
              <button
                onClick={() => setNotif(!notif)}
                style={{
                  width: 44, height: 24, borderRadius: 12,
                  background: notif ? 'var(--blue)' : 'var(--gray-200)',
                  transition: 'all 0.2s', position: 'relative', flexShrink: 0,
                }}
              >
                <span style={{
                  position: 'absolute', top: 2,
                  left: notif ? 22 : 2,
                  width: 20, height: 20, borderRadius: '50%',
                  background: 'white', transition: 'all 0.2s',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                }}/>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
