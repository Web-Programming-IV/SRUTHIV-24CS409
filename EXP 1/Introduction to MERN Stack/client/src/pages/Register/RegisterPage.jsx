import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaBusAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateDriverForm, validateStudentForm } from '../../utils/validators';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [form, setForm] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
    phone: '',
    rollNumber: '',
    department: 'CSE',
    year: 1,
    guardianPhone: '',
    boardingStop: 'Main Gate',
    employeeId: '',
    licenseNumber: '',
    experienceYears: 2,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const validation = role === 'student' ? validateStudentForm(form) : validateDriverForm(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const user = await register({ ...form, role });
      showToast('Registration successful!', 'success');
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      setServerError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 560 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div className="brand-icon" style={{ margin: '0 auto 10px', width: 48, height: 48 }}>
            <FaBusAlt />
          </div>
          <h2 style={{ margin: '0 0 4px', color: 'var(--navy-800)' }}>Create CampusRide Account</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Register as a Student or Driver
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <button
            type="button"
            className={`btn ${role === 'student' ? 'btn-teal' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setRole('student')}
          >
            Student Registration
          </button>
          <button
            type="button"
            className={`btn ${role === 'driver' ? 'btn-teal' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setRole('driver')}
          >
            Driver Registration
          </button>
        </div>

        {serverError && <div className="alert-banner alert-danger">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
              {errors.phone && <span className="form-error">{errors.phone}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" value={form.username} onChange={(e) => handleChange('username', e.target.value)} />
              {errors.username && <span className="form-error">{errors.username}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Password (min 6 chars)</label>
              <input type="password" className="form-input" value={form.password} onChange={(e) => handleChange('password', e.target.value)} />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            {role === 'student' ? (
              <>
                <div className="form-group">
                  <label className="form-label">Roll Number</label>
                  <input className="form-input" value={form.rollNumber} onChange={(e) => handleChange('rollNumber', e.target.value)} />
                  {errors.rollNumber && <span className="form-error">{errors.rollNumber}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={form.department} onChange={(e) => handleChange('department', e.target.value)} />
                  {errors.department && <span className="form-error">{errors.department}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Boarding Stop</label>
                  <input className="form-input" value={form.boardingStop} onChange={(e) => handleChange('boardingStop', e.target.value)} />
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Employee ID</label>
                  <input className="form-input" value={form.employeeId} onChange={(e) => handleChange('employeeId', e.target.value)} />
                  {errors.employeeId && <span className="form-error">{errors.employeeId}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Driving License Number</label>
                  <input className="form-input" value={form.licenseNumber} onChange={(e) => handleChange('licenseNumber', e.target.value)} />
                  {errors.licenseNumber && <span className="form-error">{errors.licenseNumber}</span>}
                </div>
              </>
            )}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center', fontSize: '0.86rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--teal-600)', fontWeight: 700 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
