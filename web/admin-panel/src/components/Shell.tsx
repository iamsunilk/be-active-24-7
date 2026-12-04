
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BadgeIndianRupee,
  Bell,
  CarFront,
  ChartNoAxesCombined,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live-map', label: 'Live Map', icon: MapPinned },
  { to: '/bookings', label: 'Bookings', icon: ClipboardList },
  { to: '/drivers', label: 'Drivers', icon: CarFront },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/pricing', label: 'Pricing', icon: Settings },
  { to: '/commissions', label: 'Commissions', icon: BadgeIndianRupee },
  { to: '/promocodes', label: 'Promo Codes', icon: Ticket },
  { to: '/support', label: 'Support', icon: CircleHelp },
  { to: '/reports', label: 'Reports', icon: ChartNoAxesCombined },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

export function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={22} />
          </div>
          <div>
            <b>BeActive</b>
            <small>24/7 ADMIN</small>
          </div>
        </div>

        <div className="nav-caption">WORKSPACE</div>

        <nav>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              end={to === '/'}
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure-note">
            <ShieldCheck size={17} />
            <span>Secure admin workspace</span>
          </div>

          <button
            className="logout"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">BEACTIVE 24/7</span>
            <strong>Operations Console</strong>
          </div>

          <div className="profile">
            <div className="avatar">
              {user?.fullName?.slice(0, 1) || 'A'}
            </div>
            <div>
              <b>{user?.fullName || 'Administrator'}</b>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        <section className="page-wrap">
          <Outlet />
        </section>
      </main>
    </div>
  );
}