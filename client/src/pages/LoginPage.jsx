import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { isAuthenticated, login, addAlert } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pendingUser, setPendingUser] = useState('');
  const [registeredPending] = useState(location.state?.registered_username || '');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPendingUser('');
    setSubmitting(true);
    try {
      const user = await login(username, password);
      addAlert(`Welcome back, ${user.full_name || user.username}!`, 'success');
      navigate('/');
    } catch (err) {
      if (err.data?.pending_approval) {
        setPendingUser(err.data.pending_username || username);
      } else {
        setError(err.message || 'Invalid username or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-gradient-bg">
      <div
        className="bg-white rounded-4 shadow-lg p-4 p-sm-5"
        style={{ width: '100%', maxWidth: '440px' }}
      >
        <div className="text-center mb-4">
          <div className="d-inline-flex p-3 rounded-circle bg-primary-subtle text-primary mb-2">
            <i className="bi bi-shield-check fs-2" />
          </div>
          <h3 className="fw-bold text-dark mb-1">HRAM PRO</h3>
          <p className="text-muted small mb-0">
            Enterprise Multi-Tenant HR &amp; Payroll Platform
          </p>
        </div>

        {registeredPending && (
          <div className="alert alert-success small py-2">
            <i className="bi bi-check-circle-fill me-1" /> Account{' '}
            <strong>@{registeredPending}</strong> created! Please wait until an Administrator
            approves and activates your account.
          </div>
        )}

        {pendingUser && (
          <div className="alert alert-warning small py-2">
            <i className="bi bi-hourglass-split me-1" /> Your account{' '}
            <strong>@{pendingUser}</strong> is pending Administrator approval. You can sign in
            once approved.
          </div>
        )}

        {error && <div className="alert alert-danger small py-2">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">Username</label>
            <div className="input-group">
              <span className="input-group-text bg-light">
                <i className="bi bi-person" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Enter username"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-semibold text-secondary">Password</label>
            <div className="input-group">
              <span className="input-group-text bg-light">
                <i className="bi bi-lock" />
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="Enter password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-100 rounded-pill py-2 fw-semibold mb-3"
          >
            {submitting ? 'Signing in...' : 'Sign In to HRAM PRO'}
          </button>
        </form>

        <div className="text-center pt-2 border-top">
          <span className="text-muted small">New user?</span>
          <Link to="/register" className="fw-bold text-primary text-decoration-none ms-1">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
