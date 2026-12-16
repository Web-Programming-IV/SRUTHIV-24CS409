import { Link } from 'react-router-dom';
import {
  FaBusAlt,
  FaQrcode,
  FaMapMarkedAlt,
  FaShieldAlt,
  FaUserShield,
  FaIdBadge,
  FaUserGraduate,
  FaCheckCircle,
} from 'react-icons/fa';

export default function HomePage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-light)' }}>
      <header
        style={{
          background: 'var(--navy-900)',
          color: '#fff',
          padding: '16px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-icon">
            <FaBusAlt />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>CampusRide QR</div>
            <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.7)' }}>
              Smart College Bus & Attendance System
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/login" className="btn btn-outline" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
            Sign In
          </Link>
          <Link to="/register" className="btn btn-teal">
            Register
          </Link>
        </div>
      </header>

      <section
        style={{
          background: 'linear-gradient(135deg, var(--navy-900) 0%, var(--navy-700) 65%, var(--teal-600) 100%)',
          color: '#fff',
          padding: '72px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <span className="badge badge-teal" style={{ marginBottom: 16, fontSize: '0.82rem' }}>
            MERN Stack • Real-Time Socket.IO • Signed QR Verification
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.1rem)', fontWeight: 800, margin: '0 0 18px', lineHeight: 1.15 }}>
            QR-Integrated Attendance &amp; Smart College Bus Management
          </h1>
          <p style={{ fontSize: '1.08rem', color: 'rgba(255,255,255,0.86)', maxWidth: 700, margin: '0 auto 30px', lineHeight: 1.6 }}>
            A centralized campus transport platform combining cryptographic QR boarding/exit verification,
            state-based student journey tracking, live OpenStreetMap GPS telemetry, and fleet safety governance.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/login" className="btn btn-teal" style={{ padding: '13px 26px', fontSize: '1rem' }}>
              Open Portal Login
            </Link>
            <Link
              to="/register"
              className="btn btn-outline"
              style={{ padding: '13px 26px', fontSize: '1rem', background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
            >
              Student / Driver Registration
            </Link>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1160, margin: '-36px auto 48px', padding: '0 24px' }}>
        <div className="grid-3">
          <div className="card">
            <div className="stat-icon teal" style={{ marginBottom: 14 }}>
              <FaQrcode />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy-800)' }}>Secure QR Journey Verification</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
              HMAC-signed short-lived QR passes validated against active trips, assigned buses, time windows,
              seat capacity, and boarding-to-exit state machines.
            </p>
          </div>

          <div className="card">
            <div className="stat-icon" style={{ marginBottom: 14 }}>
              <FaMapMarkedAlt />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy-800)' }}>Live GPS &amp; Deviation Alerts</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
              Real-time browser Geolocation streaming over Socket.IO with Leaflet &amp; OpenStreetMap route
              overlays and automatic route deviation detection.
            </p>
          </div>

          <div className="card">
            <div className="stat-icon danger" style={{ marginBottom: 14 }}>
              <FaShieldAlt />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy-800)' }}>Fleet Safety &amp; Accountability</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
              One-tap Emergency SOS, breakdown reporting, pre-trip vehicle inspection checklists, driver handover
              audits, and duty-hour logs.
            </p>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1160, margin: '0 auto 64px', padding: '0 24px' }}>
        <h2 style={{ textAlign: 'center', color: 'var(--navy-800)', marginBottom: 24 }}>
          Three Dedicated Role-Based Dashboards
        </h2>
        <div className="grid-3">
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <FaUserShield size={22} color="#0f294a" />
              <h3 style={{ margin: 0, color: 'var(--navy-800)' }}>Admin Control Center</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.8 }}>
              <li>Manage students, drivers, buses &amp; routes</li>
              <li>Detect unauthorized bus assignments</li>
              <li>Monitor incomplete journeys &amp; SOS alerts</li>
              <li>Live fleet map &amp; analytical reports</li>
            </ul>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <FaIdBadge size={22} color="#0d9488" />
              <h3 style={{ margin: 0, color: 'var(--navy-800)' }}>Driver Operations Console</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.8 }}>
              <li>Start/End authorized morning &amp; evening trips</li>
              <li>Scan student QR codes for boarding &amp; exit</li>
              <li>Stream live GPS &amp; trigger Emergency SOS</li>
              <li>Submit inspections &amp; driver handovers</li>
            </ul>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <FaUserGraduate size={22} color="#0f294a" />
              <h3 style={{ margin: 0, color: 'var(--navy-800)' }}>Student Commuter Portal</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.8 }}>
              <li>Dynamic rotating QR identification pass</li>
              <li>Live bus tracking &amp; route stops map</li>
              <li>Morning &amp; evening journey stage tracking</li>
              <li>Submit transport complaints &amp; view alerts</li>
            </ul>
          </div>
        </div>
      </section>

      <footer style={{ background: 'var(--navy-900)', color: 'rgba(255,255,255,0.72)', textAlign: 'center', padding: '20px', fontSize: '0.85rem' }}>
        <FaCheckCircle style={{ marginRight: 6, color: '#14b8a6' }} />
        QR-Integrated Attendance &amp; Smart College Bus Management System — MERN Stack Project
      </footer>
    </div>
  );
}
