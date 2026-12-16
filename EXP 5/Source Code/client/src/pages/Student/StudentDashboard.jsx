import { useCallback, useEffect, useState } from 'react';
import {
  FaBusAlt,
  FaQrcode,
  FaMapMarkedAlt,
  FaHistory,
  FaExclamationCircle,
  FaBell,
  FaUserGraduate,
  FaSyncAlt,
  FaRoute,
  FaCheckCircle,
} from 'react-icons/fa';
import { QRCodeSVG } from 'qrcode.react';
import DashboardLayout from '../../layouts/DashboardLayout';
import BusMap from '../../components/BusMap';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useToast } from '../../context/ToastContext';
import { validateComplaintForm } from '../../utils/validators';

const STAGES = ['Not Boarded', 'Boarding Verified', 'Onboard', 'Exit Verified', 'Journey Completed'];

export default function StudentDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [liveLocations, setLiveLocations] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [complaintForm, setComplaintForm] = useState({
    category: 'delay',
    subject: '',
    description: '',
    priority: 'medium',
  });
  const [complaintErrors, setComplaintErrors] = useState({});

  const loadData = useCallback(async () => {
    try {
      const [dashRes, qrRes, gpsRes, compRes, notifRes] = await Promise.all([
        api.get('/students/me/dashboard'),
        api.get('/students/me/qr'),
        api.get('/gps/live'),
        api.get('/complaints'),
        api.get('/notifications'),
      ]);
      setDashboard(dashRes.data.data);
      setQrData(qrRes.data.data);
      setLiveLocations(gpsRes.data.data);
      setComplaints(compRes.data.data);
      setNotifications(notifRes.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    const refresh = () => loadData();
    socket.on('gps:updated', refresh);
    socket.on('attendance:new', refresh);
    socket.on('journey:updated', refresh);
    socket.on('trip:started', refresh);
    socket.on('trip:ended', refresh);
    socket.on('notification:new', refresh);

    return () => {
      socket.off('gps:updated', refresh);
      socket.off('attendance:new', refresh);
      socket.off('journey:updated', refresh);
      socket.off('trip:started', refresh);
      socket.off('trip:ended', refresh);
      socket.off('notification:new', refresh);
    };
  }, [loadData]);

  const handleRotateQr = async () => {
    try {
      const res = await api.post('/students/me/qr/rotate');
      setQrData(res.data.data);
      showToast('QR pass regenerated securely.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    const errs = validateComplaintForm(complaintForm);
    setComplaintErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      await api.post('/complaints', complaintForm);
      showToast('Complaint submitted to transport admin.', 'success');
      setComplaintForm({ category: 'delay', subject: '', description: '', priority: 'medium' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const student = dashboard?.student;
  const bus = student?.assignedBus;
  const route = student?.assignedRoute;
  const driver = bus?.assignedDriver;
  const morningJourney = dashboard?.morningJourney;
  const eveningJourney = dashboard?.eveningJourney;
  const activeTrip = dashboard?.todaysTrips?.find((t) => t.status === 'active');
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    { id: 'overview', label: 'Overview & Bus Info', icon: <FaBusAlt /> },
    { id: 'qr', label: 'My QR Pass', icon: <FaQrcode /> },
    { id: 'map', label: 'Live Bus Location', icon: <FaMapMarkedAlt /> },
    { id: 'journeys', label: 'Journey & Attendance', icon: <FaHistory /> },
    { id: 'complaints', label: 'Complaints', icon: <FaExclamationCircle /> },
    { id: 'notifications', label: 'Notifications', icon: <FaBell />, badge: unreadCount },
  ];

  const renderJourneyStepper = (label, journey) => {
    const currentStage = journey?.stage || 'Not Boarded';
    const currentIdx = STAGES.indexOf(currentStage);
    return (
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">{label} Verification Status</h3>
          <span className={`badge ${currentStage === 'Journey Completed' ? 'badge-success' : currentStage === 'Not Boarded' ? 'badge-muted' : 'badge-teal'}`}>
            {currentStage}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {STAGES.map((stage, idx) => (
            <div
              key={stage}
              style={{
                flex: '1 1 130px',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                background: idx <= currentIdx ? 'var(--teal-100)' : '#f8fafc',
                color: idx <= currentIdx ? '#0f766e' : 'var(--text-muted)',
                fontSize: '0.8rem',
                fontWeight: idx <= currentIdx ? 700 : 500,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <FaCheckCircle /> {stage}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title="Student Commuter Dashboard"
      subtitle={student ? `${student.user?.name} • ${student.rollNumber} (${student.department})` : 'Loading...'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
    >
      {loading ? (
        <div className="card">Loading student dashboard...</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Assigned Bus</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                      {bus?.busCode || 'Not Assigned'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {bus?.busNumber || 'Contact admin'}
                    </div>
                  </div>
                  <div className="stat-icon">
                    <FaBusAlt />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Today&apos;s Trip Status</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--teal-600)', textTransform: 'capitalize' }}>
                      {activeTrip ? `Active (${activeTrip.tripType})` : dashboard?.todaysTrips?.[0]?.status || 'No Trip'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Occupancy: {bus ? `${bus.currentOccupancy}/${bus.capacity}` : '-'}
                    </div>
                  </div>
                  <div className="stat-icon teal">
                    <FaRoute />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Morning Attendance</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                      {morningJourney?.stage || 'Not Boarded'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {morningJourney?.boardingTime ? new Date(morningJourney.boardingTime).toLocaleTimeString() : 'Not scanned yet'}
                    </div>
                  </div>
                  <div className="stat-icon teal">
                    <FaQrcode />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Evening Attendance</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                      {eveningJourney?.stage || 'Not Boarded'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {eveningJourney?.exitTime ? `Exited ${new Date(eveningJourney.exitTime).toLocaleTimeString()}` : 'Pending'}
                    </div>
                  </div>
                  <div className="stat-icon">
                    <FaUserGraduate />
                  </div>
                </div>
              </div>

              {renderJourneyStepper("Today's Morning Journey", morningJourney)}
              {renderJourneyStepper("Today's Evening Journey", eveningJourney)}

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Student &amp; Assignment Profile</h3>
                  </div>
                  <table>
                    <tbody>
                      <tr><th>Name</th><td>{student?.user?.name}</td></tr>
                      <tr><th>Roll Number</th><td>{student?.rollNumber}</td></tr>
                      <tr><th>Department / Year</th><td>{student?.department} — Year {student?.year}</td></tr>
                      <tr><th>Assigned Route</th><td>{route ? `${route.routeCode} — ${route.routeName}` : 'Unassigned'}</td></tr>
                      <tr><th>Boarding Stop</th><td>{student?.boardingStop}</td></tr>
                      <tr><th>Assigned Driver</th><td>{driver?.user?.name || 'Unassigned'} ({driver?.user?.phone || '-'})</td></tr>
                    </tbody>
                  </table>
                </div>

                <div className="card" style={{ textAlign: 'center' }}>
                  <div className="card-header">
                    <h3 className="card-title">Quick Boarding QR Pass</h3>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('qr')}>
                      Expand QR
                    </button>
                  </div>
                  {qrData?.qrToken && (
                    <div style={{ display: 'inline-block', padding: 14, background: '#fff', border: '2px solid var(--navy-800)', borderRadius: 14 }}>
                      <QRCodeSVG value={qrData.qrToken} size={170} fgColor="#0f294a" />
                    </div>
                  )}
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 10 }}>
                    Signed cryptographic pass (Version #{qrData?.qrVersion}). Contains zero personal data.
                  </p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'qr' && (
            <div className="card" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center' }}>
              <div className="card-header">
                <h3 className="card-title">Dynamic Student QR Identification Pass</h3>
                <button type="button" className="btn btn-teal btn-sm" onClick={handleRotateQr}>
                  <FaSyncAlt /> Rotate QR Token
                </button>
              </div>
              {qrData?.qrToken && (
                <>
                  <div style={{ display: 'inline-block', padding: 20, background: '#fff', border: '3px solid var(--navy-800)', borderRadius: 18 }}>
                    <QRCodeSVG value={qrData.qrToken} size={230} fgColor="#0f294a" />
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontWeight: 700, color: 'var(--navy-800)' }}>{student?.user?.name}</div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      {student?.rollNumber} • Bus {bus?.busNumber || 'Unassigned'}
                    </div>
                  </div>
                  <div style={{ marginTop: 14, textAlign: 'left' }}>
                    <label className="form-label">Signed QR Token (copy for scanner testing):</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input className="form-input" readOnly value={qrData.qrToken} />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          navigator.clipboard?.writeText(qrData.qrToken);
                          showToast('QR token copied to clipboard.', 'info');
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'map' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Live Bus GPS Location &amp; Route Stops</h3>
                <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
                  Refresh Map
                </button>
              </div>
              <BusMap buses={liveLocations} routes={route ? [route] : []} height={440} />
            </div>
          )}

          {activeTab === 'journeys' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Journey Verification History</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Trip</th>
                        <th>Stage</th>
                        <th>Boarded</th>
                        <th>Exited</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard?.journeys || []).map((j) => (
                        <tr key={j._id}>
                          <td>{j.date}</td>
                          <td style={{ textTransform: 'capitalize' }}>{j.tripType}</td>
                          <td>
                            <span className={`badge ${j.stage === 'Journey Completed' ? 'badge-success' : j.isIncompleteAlert ? 'badge-danger' : 'badge-teal'}`}>
                              {j.stage}
                            </span>
                          </td>
                          <td>{j.boardingTime ? new Date(j.boardingTime).toLocaleTimeString() : '-'}</td>
                          <td>{j.exitTime ? new Date(j.exitTime).toLocaleTimeString() : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">QR Attendance Scan Log</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard?.attendanceHistory || []).map((a) => (
                        <tr key={a._id}>
                          <td>{a.date}</td>
                          <td style={{ textTransform: 'capitalize' }}>{a.scanType}</td>
                          <td>
                            <span className={`badge ${a.status === 'verified' ? 'badge-success' : 'badge-danger'}`}>
                              {a.status}
                            </span>
                          </td>
                          <td>{new Date(a.verifiedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Submit Transport Complaint</h3>
                </div>
                <form onSubmit={handleComplaintSubmit}>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={complaintForm.category}
                      onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                    >
                      <option value="delay">Bus Delay</option>
                      <option value="safety">Safety Concern</option>
                      <option value="cleanliness">Cleanliness</option>
                      <option value="route">Route / Stop Issue</option>
                      <option value="qr_issue">QR Verification Issue</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <input
                      className="form-input"
                      value={complaintForm.subject}
                      onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                    />
                    {complaintErrors.subject && <span className="form-error">{complaintErrors.subject}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      rows={4}
                      className="form-textarea"
                      value={complaintForm.description}
                      onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                    />
                    {complaintErrors.description && <span className="form-error">{complaintErrors.description}</span>}
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Submit Complaint
                  </button>
                </form>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">My Submitted Complaints</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Status</th>
                        <th>Admin Response</th>
                      </tr>
                    </thead>
                    <tbody>
                      {complaints.map((c) => (
                        <tr key={c._id}>
                          <td>{c.subject}</td>
                          <td><span className="badge badge-navy">{c.status}</span></td>
                          <td>{c.adminResponse || 'Pending review'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Notifications &amp; Trip Alerts</h3>
              </div>
              {notifications.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-color)',
                    marginBottom: 10,
                    background: n.isRead ? '#fff' : '#f0fdfa',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--navy-800)' }}>{n.title}</div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => markRead(n._id)}>
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
