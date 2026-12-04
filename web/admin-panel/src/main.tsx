
import React from 'react';
import ReactDOM from 'react-dom/client';

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { Toaster } from 'react-hot-toast';

import { AuthProvider, useAuth } from './context/AuthContext';
import { Shell } from './components/Shell';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Pages';

import { LiveMap } from './pages/LiveMap';
import { Bookings } from './pages/Bookings';
import { Drivers } from './pages/Drivers';
import { Customers } from './pages/Customers';

import { Pricing } from './pages/Pricing';
import { Commissions } from './pages/Commissions';
import PromoCodes from './pages/PromoCodes';

import SupportTickets from './pages/SupportTickets';
import { Reports } from './pages/Reports';
import Notifications from './pages/Notifications';

import './style.css';

// Protect all admin pages
function Protected() {
  const { user } = useAuth();

  return user
    ? <Shell />
    : <Navigate to="/login" replace />;
}

// Main application
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
          }}
        />

        <Routes>

          {/* Public login */}
          <Route
            path="/login"
            element={<Login />}
          />

          {/* Protected admin panel */}
          <Route element={<Protected />}>

            {/* Dashboard */}
            <Route
              path="/"
              element={<Dashboard />}
            />

            {/* Operations */}
            <Route
              path="/live-map"
              element={<LiveMap />}
            />

            <Route
              path="/bookings"
              element={<Bookings />}
            />

            {/* People management */}
            <Route
              path="/drivers"
              element={<Drivers />}
            />

            <Route
              path="/customers"
              element={<Customers />}
            />

            {/* Financial management */}
            <Route
              path="/pricing"
              element={<Pricing />}
            />

            <Route
              path="/commissions"
              element={<Commissions />}
            />

            {/* Marketing */}
            <Route
              path="/promocodes"
              element={<PromoCodes />}
            />

            {/* Customer support */}
            <Route
              path="/support"
              element={<SupportTickets />}
            />

            {/* Analytics */}
            <Route
              path="/reports"
              element={<Reports />}
            />

            {/* Module 7: Notifications */}
            <Route
              path="/notifications"
              element={<Notifications />}
            />

          </Route>

          {/* Unknown routes */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </BrowserRouter>
    </AuthProvider>
  );
}

// Render application
ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
