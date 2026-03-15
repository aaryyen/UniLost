import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import './DashboardLayout.css';

export default function DashboardLayout() {
  return (
    <div className="dash-layout">
      <Sidebar />
      <div className="dash-layout__body">
        <main className="dash-layout__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
