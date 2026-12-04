
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);

    try {
      await login(email, password);
      toast.success('Welcome to BeActive 24/7');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-art">
        <div className="login-brand">
          <span className="brand-mark"><Activity /></span>
          <span>BeActive <b>24/7</b></span>
        </div>
        <div className="art-copy">
          <span className="eyebrow light">DRIVE THE EXPERIENCE</span>
          <h1>Every ride.<br />Under control.</h1>
          <p>One command center for bookings, drivers, customers and operations.</p>
        </div>
        <div className="art-foot">YOUR CAR. OUR DRIVER. 24/7.</div>
      </div>

      <div className="login-side">
        <form className="login-card" onSubmit={submit}>
          <div className="mobile-brand"><Activity /> BeActive 24/7</div>
          <span className="eyebrow">ADMIN ACCESS</span>
          <h2>Welcome back</h2>
          <p className="muted">Sign in with your administrator account.</p>

          <label>Email address</label>
          <div className="field">
            <Mail size={18} />
            <input
              type="email"
              autoComplete="username"
              required
              placeholder="admin@beactive.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          <label>Password</label>
          <div className="field">
            <LockKeyhole size={18} />
            <input
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>

          <button className="primary-btn" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in to dashboard'}
            <ArrowRight size={18} />
          </button>

          <small className="login-hint">
            Access is restricted to accounts with the Admin role.
          </small>
        </form>
      </div>
    </div>
  );
}