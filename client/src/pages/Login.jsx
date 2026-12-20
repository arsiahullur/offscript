import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">OFFSCRIPT / Account</p>
        <h1>SIGN IN.</h1>
        <p className="auth-copy">Sign in to sync your bag and orders across devices.</p>
        {!isFirebaseConfigured && (
          <p className="form-error" role="alert">Firebase is not configured yet. Add your Firebase keys in <code>.env</code> to enable login.</p>
        )}
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} autoComplete="email" onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={form.password} autoComplete="current-password" onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="auth-switch">New here? <Link to="/register" state={{ from }}>Create an account</Link></p>
      </div>
    </main>
  );
}
