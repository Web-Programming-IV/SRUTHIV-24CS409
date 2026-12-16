import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaBusAlt, FaEye, FaEyeSlash, FaLock, FaUser } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateLoginForm } from '../../utils/validators';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const validation = validateLoginForm({ identifier, password });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login(identifier, password, rememberMe);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      setServerError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoUser) => {
    setIdentifier(demoUser);
    setPassword('Pass@1234');
    setErrors({});
    setServerError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-icon" style={{ margin: '0 auto 12px', width: 52, height: 52, fontSize: 24 }}>
            <FaBusAlt />
          </div>
          <h2 style={{ margin: '0 0 6px', color: 'var(--navy-800)', fontWeight: 800 }}>CampusRide QR Login</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Sign in to access your Admin, Driver, or Student portal
          </p>
        </div>

        {serverError && <div className="alert-banner alert-danger">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Email or Username</label>
            <div style={{ position: 'relative' }}>
              <FaUser style={{ position: 'absolute', left: 12, top: 13, color: '#94a3b8' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="e.g. admin@collegebus.edu or student1"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            {errors.identifier && <span className="form-error">{errors.identifier}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <FaLock style={{ position: 'absolute', left: 12, top: 13, color: '#94a3b8' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: 36, paddingRight: 40 }}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: 9,
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  padding: 4,
                }}
              >
                {showPassword ? <FaEyeSlash size={17} /> : <FaEye size={17} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, fontSize: '0.85rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Remember me
            </label>
            <Link to="/forgot-password" style={{ color: 'var(--teal-600)', fontWeight: 600 }}>
              Forgot password?
            </Link>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8, textAlign: 'center' }}>
            Local Dev Quick-Fill Accounts:
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('admin')}>
              Demo Admin
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('driver1')}>
              Demo Driver
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('student1')}>
              Demo Student
            </button>
          </div>
        </div>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          New student or driver?{' '}
          <Link to="/register" style={{ color: 'var(--teal-600)', fontWeight: 700 }}>
            Create an account
          </Link>
          {' • '}
          <Link to="/" style={{ color: 'var(--navy-800)', fontWeight: 600 }}>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
