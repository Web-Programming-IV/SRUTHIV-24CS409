import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaBusAlt } from 'react-icons/fa';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState('request');
  const [devTokenHint, setDevTokenHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      showToast(res.data.message, 'success');
      if (res.data.resetToken) {
        setDevTokenHint(res.data.resetToken);
        setResetToken(res.data.resetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!resetToken.trim() || newPassword.length < 6) {
      setError('Valid reset token and a new password (min 6 chars) are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token: resetToken, newPassword });
      showToast(res.data.message, 'success');
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div className="brand-icon" style={{ margin: '0 auto 12px', width: 48, height: 48 }}>
            <FaBusAlt />
          </div>
          <h2 style={{ margin: '0 0 6px', color: 'var(--navy-800)' }}>Reset Password</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Recover access to your CampusRide QR account
          </p>
        </div>

        {error && <div className="alert-banner alert-danger">{error}</div>}

        {step === 'request' && (
          <form onSubmit={handleRequest}>
            <div className="form-group">
              <label className="form-label">Registered Email Address</label>
              <input
                type="email"
                className="form-input"
                placeholder="student1@collegebus.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending...' : 'Generate Reset Token'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset}>
            {devTokenHint && (
              <div className="alert-banner alert-success" style={{ wordBreak: 'break-all' }}>
                Dev Mode Token: <code>{devTokenHint}</code>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Reset Token</label>
              <input
                type="text"
                className="form-input"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password (min 6 chars)</label>
              <input
                type="password"
                className="form-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-teal" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="alert-banner alert-success">
            Password updated! You can now sign in with your new password.
          </div>
        )}

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.86rem' }}>
          <Link to="/login" style={{ color: 'var(--teal-600)', fontWeight: 700 }}>
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
