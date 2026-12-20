import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Please fill in all fields.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">OFFSCRIPT / Account</p>
        <h1>CREATE ACCOUNT.</h1>
        <p className="auth-copy">Make an account to save your bag and place orders.</p>
        {!isFirebaseConfigured && (
          <p className="form-error" role="alert">Firebase is not configured yet. Add your Firebase keys in <code>.env</code> to enable registration.</p>
        )}
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>Full name</span>
            <input type="text" value={form.name} autoComplete="name" onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} autoComplete="email" onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={form.password} autoComplete="new-password" onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login" state={{ from }}>Sign in</Link></p>
      </div>
    </main>
  );
}
