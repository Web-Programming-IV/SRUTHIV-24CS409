import { useCallback, useEffect, useState } from 'react';
import {
  FaChartPie,
  FaUserGraduate,
  FaIdBadge,
  FaBusAlt,
  FaRoute,
  FaCalendarAlt,
  FaMapMarkedAlt,
  FaQrcode,
  FaShieldAlt,
  FaExclamationCircle,
  FaFileDownload,
  FaBell,
  FaTrash,
  FaEdit,
  FaCheck,
} from 'react-icons/fa';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import BusMap from '../../components/BusMap';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useToast } from '../../context/ToastContext';
import {
  validateBusForm,
  validateDriverForm,
  validateRouteForm,
  validateStudentForm,
} from '../../utils/validators';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [trips, setTrips] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [journeys, setJourneys] = useState([]);
  const [liveLocations, setLiveLocations] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [breakdowns, setBreakdowns] = useState([]);
  const [deviations, setDeviations] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [dutyHours, setDutyHours] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditIssues, setAuditIssues] = useState([]);
  const [reportData, setReportData] = useState(null);

  // Forms & edit states
  const [studentForm, setStudentForm] = useState({
    name: '', email: '', username: '', password: '', phone: '', rollNumber: '', department: 'CSE', year: 1, boardingStop: 'Main Gate', assignedBus: '', assignedRoute: '',
  });
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentErrors, setStudentErrors] = useState({});

  const [driverForm, setDriverForm] = useState({
    name: '', email: '', username: '', password: '', phone: '', employeeId: '', licenseNumber: '', experienceYears: 3,
  });
  const [editingDriverId, setEditingDriverId] = useState(null);
  const [driverErrors, setDriverErrors] = useState({});

  const [busForm, setBusForm] = useState({ busNumber: '', busCode: '', model: '', capacity: 40 });
  const [busErrors, setBusErrors] = useState({});

  const [routeForm, setRouteForm] = useState({
    routeCode: '', routeName: '', origin: '', destination: '', distanceKm: 15, morningStartTime: '07:30', eveningStartTime: '16:30',
    stop1Name: '', stop1Lat: '12.9716', stop1Lng: '77.5946',
    stop2Name: 'Main Campus Gate', stop2Lat: '12.9900', stop2Lng: '77.6100',
  });
  const [routeErrors, setRouteErrors] = useState({});

  const [tripForm, setTripForm] = useState({
    busId: '', driverId: '', routeId: '', tripType: 'morning', scheduledDate: new Date().toISOString().slice(0, 10), scheduledStartTime: '07:30',
  });

  const [broadcastForm, setBroadcastForm] = useState({ targetRole: 'all', title: '', message: '', type: 'info' });

  const loadAll = useCallback(async () => {
    try {
      const [
        ovRes, stuRes, drvRes, busRes, rtRes, trpRes, attRes, jrnRes, gpsRes,
        sosRes, brkRes, devRes, insRes, hndRes, dhRes, cmpRes, ntfRes, audRes,
      ] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/students'),
        api.get('/drivers'),
        api.get('/buses'),
        api.get('/routes'),
        api.get('/trips'),
        api.get('/attendance'),
        api.get('/attendance/journeys'),
        api.get('/gps/live'),
        api.get('/safety/sos'),
        api.get('/safety/breakdowns'),
        api.get('/gps/deviations'),
        api.get('/safety/inspections'),
        api.get('/safety/handovers'),
        api.get('/safety/duty-hours'),
        api.get('/complaints'),
        api.get('/notifications'),
        api.get('/admin/audit-assignments'),
      ]);

      setOverview(ovRes.data.data);
      setStudents(stuRes.data.data);
      setDrivers(drvRes.data.data);
      setBuses(busRes.data.data);
      setRoutes(rtRes.data.data);
      setTrips(trpRes.data.data);
      setAttendance(attRes.data.data);
      setJourneys(jrnRes.data.data);
      setLiveLocations(gpsRes.data.data);
      setSosAlerts(sosRes.data.data);
      setBreakdowns(brkRes.data.data);
      setDeviations(devRes.data.data);
      setInspections(insRes.data.data);
      setHandovers(hndRes.data.data);
      setDutyHours(dhRes.data.data);
      setComplaints(cmpRes.data.data);
      setNotifications(ntfRes.data.data);
      setAuditIssues(audRes.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const onAlert = (payload) => {
      showToast(payload?.message || 'Real-time alert received!', 'error', 6000);
      loadAll();
    };
    const onRefresh = () => loadAll();

    socket.on('sos:alert', onAlert);
    socket.on('route:deviation', onAlert);
    socket.on('capacity:alert', onAlert);
    socket.on('gps:updated', onRefresh);
    socket.on('occupancy:updated', onRefresh);
    socket.on('attendance:new', onRefresh);
    socket.on('breakdown:new', onRefresh);

    return () => {
      socket.off('sos:alert', onAlert);
      socket.off('route:deviation', onAlert);
      socket.off('capacity:alert', onAlert);
      socket.off('gps:updated', onRefresh);
      socket.off('occupancy:updated', onRefresh);
      socket.off('attendance:new', onRefresh);
      socket.off('breakdown:new', onRefresh);
    };
  }, [loadAll, showToast]);

  // Student CRUD
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    const errs = validateStudentForm(studentForm, Boolean(editingStudentId));
    setStudentErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      if (editingStudentId) {
        await api.put(`/students/${editingStudentId}`, studentForm);
        showToast('Student updated successfully.', 'success');
      } else {
        await api.post('/students', studentForm);
        showToast('Student added successfully.', 'success');
      }
      setEditingStudentId(null);
      setStudentForm({
        name: '', email: '', username: '', password: '', phone: '', rollNumber: '', department: 'CSE', year: 1, boardingStop: 'Main Gate', assignedBus: '', assignedRoute: '',
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteStudent = async (id) => {
    try {
      await api.delete(`/students/${id}`);
      showToast('Student removed.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Driver CRUD
  const handleDriverSubmit = async (e) => {
    e.preventDefault();
    const errs = validateDriverForm(driverForm, Boolean(editingDriverId));
    setDriverErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      if (editingDriverId) {
        await api.put(`/drivers/${editingDriverId}`, driverForm);
        showToast('Driver updated.', 'success');
      } else {
        await api.post('/drivers', driverForm);
        showToast('Driver registered.', 'success');
      }
      setEditingDriverId(null);
      setDriverForm({ name: '', email: '', username: '', password: '', phone: '', employeeId: '', licenseNumber: '', experienceYears: 3 });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteDriver = async (id) => {
    try {
      await api.delete(`/drivers/${id}`);
      showToast('Driver deleted.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Bus CRUD & Assignment
  const handleBusSubmit = async (e) => {
    e.preventDefault();
    const errs = validateBusForm(busForm);
    setBusErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      await api.post('/buses', busForm);
      showToast('Bus created successfully.', 'success');
      setBusForm({ busNumber: '', busCode: '', model: '', capacity: 40 });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignBusDriver = async (busId, driverId) => {
    try {
      await api.patch(`/buses/${busId}/assign-driver`, { driverId: driverId || null });
      showToast('Driver assigned to bus.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignBusRoute = async (busId, routeId) => {
    try {
      await api.patch(`/buses/${busId}/assign-route`, { routeId: routeId || null });
      showToast('Route assigned to bus.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignStudentBus = async (studentId, busId) => {
    try {
      await api.patch(`/students/${studentId}/assign`, { busId: busId || null });
      showToast('Student bus & route assigned.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Route create
  const handleRouteSubmit = async (e) => {
    e.preventDefault();
    const errs = validateRouteForm(routeForm);
    setRouteErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      await api.post('/routes', {
        routeCode: routeForm.routeCode,
        routeName: routeForm.routeName,
        origin: routeForm.origin,
        destination: routeForm.destination,
        distanceKm: Number(routeForm.distanceKm),
        morningStartTime: routeForm.morningStartTime,
        eveningStartTime: routeForm.eveningStartTime,
        stops: [
          { name: routeForm.stop1Name || routeForm.origin, lat: Number(routeForm.stop1Lat), lng: Number(routeForm.stop1Lng), order: 1, estimatedTime: routeForm.morningStartTime },
          { name: routeForm.stop2Name || routeForm.destination, lat: Number(routeForm.stop2Lat), lng: Number(routeForm.stop2Lng), order: 2, estimatedTime: '08:20' },
        ],
      });
      showToast('Route created successfully.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Trip scheduling
  const handleTripSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/trips', tripForm);
      showToast('Trip scheduled successfully.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Safety & Complaints actions
  const resolveSOS = async (id) => {
    await api.patch(`/safety/sos/${id}`, { status: 'resolved' });
    showToast('SOS alert resolved.', 'success');
    loadAll();
  };

  const resolveBreakdown = async (id) => {
    await api.patch(`/safety/breakdowns/${id}`, { status: 'resolved', adminNotes: 'Repaired & cleared' });
    showToast('Breakdown resolved and bus restored to active.', 'success');
    loadAll();
  };

  const verifyHandover = async (id) => {
    await api.patch(`/safety/handovers/${id}`, { status: 'verified', transferBusAssignment: true });
    showToast('Driver handover verified.', 'success');
    loadAll();
  };

  const resolveComplaint = async (id) => {
    await api.patch(`/complaints/${id}`, { status: 'resolved', adminResponse: 'Issue addressed by transport desk.' });
    showToast('Complaint marked resolved.', 'success');
    loadAll();
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      await api.post('/notifications/broadcast', broadcastForm);
      showToast('Notification broadcast sent.', 'success');
      setBroadcastForm({ targetRole: 'all', title: '', message: '', type: 'info' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const fetchReport = async () => {
    try {
      const res = await api.get('/admin/reports');
      setReportData(res.data);
      showToast('Transport & attendance report generated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const downloadReportCsv = () => {
    if (!reportData?.data?.attendance) return;
    const rows = [
      ['Date', 'TripType', 'Student', 'RollNo', 'Bus', 'ScanType', 'Status', 'Timestamp'],
      ...reportData.data.attendance.map((a) => [
        a.date,
        a.tripType,
        a.student?.user?.name || '',
        a.student?.rollNumber || '',
        a.bus?.busNumber || '',
        a.scanType,
        a.status,
        a.verifiedAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transport-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const counts = overview?.counts || {};
  const incompleteJourneys = journeys.filter((j) => j.isIncompleteAlert || ['Boarding Verified', 'Onboard'].includes(j.stage));

  const navItems = [
    { id: 'overview', label: 'Overview & Analytics', icon: <FaChartPie /> },
    { id: 'students', label: 'Students', icon: <FaUserGraduate /> },
    { id: 'drivers', label: 'Drivers', icon: <FaIdBadge /> },
    { id: 'buses', label: 'Buses & Assignments', icon: <FaBusAlt /> },
    { id: 'routes', label: 'Routes', icon: <FaRoute /> },
    { id: 'trips', label: 'Trips & History', icon: <FaCalendarAlt /> },
    { id: 'map', label: 'Live Fleet Map', icon: <FaMapMarkedAlt /> },
    { id: 'attendance', label: 'Attendance & Journeys', icon: <FaQrcode />, badge: incompleteJourneys.length },
    { id: 'safety', label: 'Safety, SOS & Audits', icon: <FaShieldAlt />, badge: counts.activeSOSCount || 0 },
    { id: 'complaints', label: 'Complaints & Alerts', icon: <FaExclamationCircle /> },
    { id: 'reports', label: 'Reports & Export', icon: <FaFileDownload /> },
    { id: 'notifications', label: 'Broadcasts', icon: <FaBell /> },
  ];

  const occupancyChartData = (overview?.occupancy?.buses || []).map((b) => ({
    name: b.busCode,
    Occupied: b.currentOccupancy,
    Capacity: b.capacity,
  }));

  return (
    <DashboardLayout
      title="Admin Transport Control Center"
      subtitle="Centralized Fleet, QR Attendance, Journey Verification & Safety Governance"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={counts.activeSOSCount || 0}
    >
      {loading ? (
        <div className="card">Loading admin control center...</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <>
              {counts.activeSOSCount > 0 && (
                <div className="alert-banner alert-danger">
                  <strong>EMERGENCY SOS ACTIVE ({counts.activeSOSCount})!</strong> Check the Safety &amp; SOS tab immediately.
                </div>
              )}

              <div className="stats-grid">
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Students</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-800)' }}>{counts.totalStudents}</div></div><div className="stat-icon"><FaUserGraduate /></div></div>
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Drivers</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-800)' }}>{counts.totalDrivers}</div></div><div className="stat-icon teal"><FaIdBadge /></div></div>
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Buses</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-800)' }}>{counts.totalBuses}</div></div><div className="stat-icon"><FaBusAlt /></div></div>
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Active Trips</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--teal-600)' }}>{counts.activeTripsCount}</div></div><div className="stat-icon teal"><FaRoute /></div></div>
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Today&apos;s Verified Scans</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-800)' }}>{counts.todayAttendanceCount}</div></div><div className="stat-icon"><FaQrcode /></div></div>
                <div className="stat-card"><div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Incomplete Journeys</div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--danger)' }}>{counts.incompleteJourneysCount}</div></div><div className="stat-icon danger"><FaShieldAlt /></div></div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Live Bus Occupancy vs Capacity</h3></div>
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={occupancyChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Occupied" fill="#0d9488" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Capacity" fill="#0f294a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header"><h3 className="card-title">Unauthorized Assignment Audit</h3></div>
                  {auditIssues.length === 0 ? (
                    <div className="alert-banner alert-success">No unauthorized or conflicting bus/driver assignments detected.</div>
                  ) : (
                    auditIssues.map((issue, idx) => (
                      <div key={idx} className="alert-banner alert-danger">
                        <strong>{issue.type}:</strong> {issue.message}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'students' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">{editingStudentId ? 'Edit Student' : 'Add Student'}</h3>
                </div>
                <form onSubmit={handleStudentSubmit}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />{studentErrors.name && <span className="form-error">{studentErrors.name}</span>}</div>
                    <div className="form-group"><label className="form-label">Roll Number</label><input className="form-input" value={studentForm.rollNumber} onChange={(e) => setStudentForm({ ...studentForm, rollNumber: e.target.value })} />{studentErrors.rollNumber && <span className="form-error">{studentErrors.rollNumber}</span>}</div>
                    {!editingStudentId && (
                      <>
                        <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />{studentErrors.email && <span className="form-error">{studentErrors.email}</span>}</div>
                        <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={studentForm.username} onChange={(e) => setStudentForm({ ...studentForm, username: e.target.value })} />{studentErrors.username && <span className="form-error">{studentErrors.username}</span>}</div>
                        <div className="form-group"><label className="form-label">Password</label><input type="password" className="form-input" value={studentForm.password} onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} />{studentErrors.password && <span className="form-error">{studentErrors.password}</span>}</div>
                      </>
                    )}
                    <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={studentForm.phone} onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} />{studentErrors.phone && <span className="form-error">{studentErrors.phone}</span>}</div>
                    <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={studentForm.department} onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Boarding Stop</label><input className="form-input" value={studentForm.boardingStop} onChange={(e) => setStudentForm({ ...studentForm, boardingStop: e.target.value })} /></div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary">{editingStudentId ? 'Update Student' : 'Add Student'}</button>
                    {editingStudentId && (
                      <button type="button" className="btn btn-outline" onClick={() => setEditingStudentId(null)}>Cancel</button>
                    )}
                  </div>
                </form>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Registered Students ({students.length})</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Roll</th><th>Name</th><th>Assign Bus</th><th>Actions</th></tr></thead>
                    <tbody>
                      {students.map((s) => (
                        <tr key={s._id}>
                          <td>{s.rollNumber}</td>
                          <td><div>{s.user?.name}</div><small style={{ color: 'var(--text-muted)' }}>{s.department}</small></td>
                          <td>
                            <select
                              className="form-select"
                              style={{ minWidth: 130 }}
                              value={s.assignedBus?._id || ''}
                              onChange={(e) => handleAssignStudentBus(s._id, e.target.value)}
                            >
                              <option value="">Unassigned</option>
                              {buses.map((b) => <option key={b._id} value={b._id}>{b.busCode} ({b.busNumber})</option>)}
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ marginRight: 6 }}
                              onClick={() => {
                                setEditingStudentId(s._id);
                                setStudentForm({
                                  name: s.user?.name || '', email: s.user?.email || '', username: s.user?.username || '', password: '',
                                  phone: s.phone || '', rollNumber: s.rollNumber || '', department: s.department || '', year: s.year || 1,
                                  boardingStop: s.boardingStop || '', assignedBus: s.assignedBus?._id || '', assignedRoute: s.assignedRoute?._id || '',
                                });
                              }}
                            >
                              <FaEdit />
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteStudent(s._id)}><FaTrash /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'drivers' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">{editingDriverId ? 'Edit Driver' : 'Register Driver'}</h3></div>
                <form onSubmit={handleDriverSubmit}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={driverForm.name} onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })} />{driverErrors.name && <span className="form-error">{driverErrors.name}</span>}</div>
                    <div className="form-group"><label className="form-label">Employee ID</label><input className="form-input" value={driverForm.employeeId} onChange={(e) => setDriverForm({ ...driverForm, employeeId: e.target.value })} />{driverErrors.employeeId && <span className="form-error">{driverErrors.employeeId}</span>}</div>
                    {!editingDriverId && (
                      <>
                        <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={driverForm.email} onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value })} />{driverErrors.email && <span className="form-error">{driverErrors.email}</span>}</div>
                        <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={driverForm.username} onChange={(e) => setDriverForm({ ...driverForm, username: e.target.value })} />{driverErrors.username && <span className="form-error">{driverErrors.username}</span>}</div>
                        <div className="form-group"><label className="form-label">Password</label><input type="password" className="form-input" value={driverForm.password} onChange={(e) => setDriverForm({ ...driverForm, password: e.target.value })} />{driverErrors.password && <span className="form-error">{driverErrors.password}</span>}</div>
                      </>
                    )}
                    <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={driverForm.phone} onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })} />{driverErrors.phone && <span className="form-error">{driverErrors.phone}</span>}</div>
                    <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={driverForm.licenseNumber} onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} />{driverErrors.licenseNumber && <span className="form-error">{driverErrors.licenseNumber}</span>}</div>
                  </div>
                  <button type="submit" className="btn btn-primary">{editingDriverId ? 'Update Driver' : 'Register Driver'}</button>
                </form>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Drivers Fleet ({drivers.length})</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Emp ID</th><th>Name</th><th>License</th><th>Assigned Bus</th><th>Actions</th></tr></thead>
                    <tbody>
                      {drivers.map((d) => (
                        <tr key={d._id}>
                          <td>{d.employeeId}</td>
                          <td>{d.user?.name}</td>
                          <td>{d.licenseNumber}</td>
                          <td>{d.assignedBus?.busCode || 'Unassigned'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ marginRight: 6 }}
                              onClick={() => {
                                setEditingDriverId(d._id);
                                setDriverForm({
                                  name: d.user?.name || '', email: d.user?.email || '', username: d.user?.username || '', password: '',
                                  phone: d.phone || '', employeeId: d.employeeId || '', licenseNumber: d.licenseNumber || '', experienceYears: d.experienceYears || 2,
                                });
                              }}
                            ><FaEdit /></button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteDriver(d._id)}><FaTrash /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'buses' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Add New Bus</h3></div>
                <form onSubmit={handleBusSubmit}>
                  <div className="form-group"><label className="form-label">Registration Number</label><input className="form-input" placeholder="KA-01-CB-1004" value={busForm.busNumber} onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })} />{busErrors.busNumber && <span className="form-error">{busErrors.busNumber}</span>}</div>
                  <div className="form-group"><label className="form-label">Bus Code</label><input className="form-input" placeholder="BUS-04" value={busForm.busCode} onChange={(e) => setBusForm({ ...busForm, busCode: e.target.value })} />{busErrors.busCode && <span className="form-error">{busErrors.busCode}</span>}</div>
                  <div className="form-group"><label className="form-label">Model</label><input className="form-input" placeholder="Tata Starbus" value={busForm.model} onChange={(e) => setBusForm({ ...busForm, model: e.target.value })} />{busErrors.model && <span className="form-error">{busErrors.model}</span>}</div>
                  <div className="form-group"><label className="form-label">Capacity</label><input type="number" className="form-input" value={busForm.capacity} onChange={(e) => setBusForm({ ...busForm, capacity: e.target.value })} />{busErrors.capacity && <span className="form-error">{busErrors.capacity}</span>}</div>
                  <button type="submit" className="btn btn-primary">Add Bus</button>
                </form>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Buses, Driver &amp; Route Assignments</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Bus</th><th>Occupancy</th><th>Assign Driver</th><th>Assign Route</th></tr></thead>
                    <tbody>
                      {buses.map((b) => (
                        <tr key={b._id}>
                          <td><strong>{b.busCode}</strong><br /><small>{b.busNumber}</small></td>
                          <td>{b.currentOccupancy}/{b.capacity}</td>
                          <td>
                            <select className="form-select" value={b.assignedDriver?._id || ''} onChange={(e) => handleAssignBusDriver(b._id, e.target.value)}>
                              <option value="">Unassigned</option>
                              {drivers.map((d) => <option key={d._id} value={d._id}>{d.user?.name} ({d.employeeId})</option>)}
                            </select>
                          </td>
                          <td>
                            <select className="form-select" value={b.assignedRoute?._id || ''} onChange={(e) => handleAssignBusRoute(b._id, e.target.value)}>
                              <option value="">Unassigned</option>
                              {routes.map((r) => <option key={r._id} value={r._id}>{r.routeCode} - {r.routeName}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'routes' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Create Route</h3></div>
                <form onSubmit={handleRouteSubmit}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="form-group"><label className="form-label">Route Code</label><input className="form-input" value={routeForm.routeCode} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value })} />{routeErrors.routeCode && <span className="form-error">{routeErrors.routeCode}</span>}</div>
                    <div className="form-group"><label className="form-label">Route Name</label><input className="form-input" value={routeForm.routeName} onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })} />{routeErrors.routeName && <span className="form-error">{routeErrors.routeName}</span>}</div>
                    <div className="form-group"><label className="form-label">Origin</label><input className="form-input" value={routeForm.origin} onChange={(e) => setRouteForm({ ...routeForm, origin: e.target.value })} />{routeErrors.origin && <span className="form-error">{routeErrors.origin}</span>}</div>
                    <div className="form-group"><label className="form-label">Destination</label><input className="form-input" value={routeForm.destination} onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })} />{routeErrors.destination && <span className="form-error">{routeErrors.destination}</span>}</div>
                    <div className="form-group"><label className="form-label">Origin Lat</label><input className="form-input" value={routeForm.stop1Lat} onChange={(e) => setRouteForm({ ...routeForm, stop1Lat: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Origin Lng</label><input className="form-input" value={routeForm.stop1Lng} onChange={(e) => setRouteForm({ ...routeForm, stop1Lng: e.target.value })} /></div>
                  </div>
                  <button type="submit" className="btn btn-primary">Save Route</button>
                </form>
              </div>
              <div className="card">
                <div className="card-header"><h3 className="card-title">Configured Routes ({routes.length})</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Code</th><th>Name</th><th>Origin → Dest</th><th>Stops</th></tr></thead>
                    <tbody>
                      {routes.map((r) => (
                        <tr key={r._id}>
                          <td>{r.routeCode}</td>
                          <td>{r.routeName}</td>
                          <td>{r.origin} → {r.destination}</td>
                          <td>{r.stops?.length || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'trips' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Schedule Morning / Evening Trip</h3></div>
                <form onSubmit={handleTripSubmit}>
                  <div className="form-group">
                    <label className="form-label">Bus</label>
                    <select className="form-select" value={tripForm.busId} onChange={(e) => setTripForm({ ...tripForm, busId: e.target.value })}>
                      <option value="">Select Bus...</option>
                      {buses.map((b) => <option key={b._id} value={b._id}>{b.busCode} ({b.busNumber})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Driver</label>
                    <select className="form-select" value={tripForm.driverId} onChange={(e) => setTripForm({ ...tripForm, driverId: e.target.value })}>
                      <option value="">Select Driver...</option>
                      {drivers.map((d) => <option key={d._id} value={d._id}>{d.user?.name} ({d.employeeId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Route</label>
                    <select className="form-select" value={tripForm.routeId} onChange={(e) => setTripForm({ ...tripForm, routeId: e.target.value })}>
                      <option value="">Select Route...</option>
                      {routes.map((r) => <option key={r._id} value={r._id}>{r.routeCode} - {r.routeName}</option>)}
                    </select>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Trip Type</label>
                      <select className="form-select" value={tripForm.tripType} onChange={(e) => setTripForm({ ...tripForm, tripType: e.target.value })}>
                        <option value="morning">Morning</option>
                        <option value="evening">Evening</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date</label>
                      <input type="date" className="form-input" value={tripForm.scheduledDate} onChange={(e) => setTripForm({ ...tripForm, scheduledDate: e.target.value })} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-teal">Schedule Trip</button>
                </form>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Trip History &amp; Schedule ({trips.length})</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Trip Code</th><th>Bus</th><th>Type</th><th>Date</th><th>Boarded/Exit</th><th>Status</th></tr></thead>
                    <tbody>
                      {trips.map((t) => (
                        <tr key={t._id}>
                          <td>{t.tripCode}</td>
                          <td>{t.bus?.busCode}</td>
                          <td style={{ textTransform: 'capitalize' }}>{t.tripType}</td>
                          <td>{t.scheduledDate}</td>
                          <td>{t.verifiedBoardedCount} / {t.totalExitedCount}</td>
                          <td><span className={`badge ${t.status === 'active' ? 'badge-teal' : t.status === 'completed' ? 'badge-success' : 'badge-navy'}`}>{t.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Live Fleet GPS Map (All Active Buses &amp; Routes)</h3>
                <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>Refresh Telemetry</button>
              </div>
              <BusMap buses={liveLocations} routes={routes} height={470} />
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Incomplete / Unresolved Journeys ({incompleteJourneys.length})</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Student</th><th>Bus</th><th>Stage</th><th>Alert Reason</th></tr></thead>
                    <tbody>
                      {incompleteJourneys.map((j) => (
                        <tr key={j._id}>
                          <td>{j.student?.user?.name} ({j.student?.rollNumber})</td>
                          <td>{j.bus?.busCode}</td>
                          <td><span className="badge badge-danger">{j.stage}</span></td>
                          <td>{j.alertReason || 'Missing exit verification'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Passenger QR Attendance Log</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Student</th><th>Bus</th><th>Scan</th><th>Status</th><th>Time</th></tr></thead>
                    <tbody>
                      {attendance.slice(0, 30).map((a) => (
                        <tr key={a._id}>
                          <td>{a.student?.user?.name}</td>
                          <td>{a.bus?.busCode}</td>
                          <td style={{ textTransform: 'capitalize' }}>{a.scanType}</td>
                          <td><span className={`badge ${a.status === 'verified' ? 'badge-success' : 'badge-danger'}`}>{a.status}</span></td>
                          <td>{new Date(a.verifiedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <>
              <div className="grid-2" style={{ marginBottom: 20 }}>
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Emergency SOS Alerts ({sosAlerts.length})</h3></div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Bus</th><th>Driver</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {sosAlerts.map((a) => (
                          <tr key={a._id}>
                            <td>{a.bus?.busNumber}</td>
                            <td>{a.driver?.user?.name}</td>
                            <td>{a.message}</td>
                            <td><span className={`badge ${a.status === 'active' ? 'badge-danger' : 'badge-success'}`}>{a.status}</span></td>
                            <td>{a.status !== 'resolved' && <button type="button" className="btn btn-teal btn-sm" onClick={() => resolveSOS(a._id)}><FaCheck /> Resolve</button>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header"><h3 className="card-title">Breakdown Reports ({breakdowns.length})</h3></div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Bus</th><th>Description</th><th>Severity</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {breakdowns.map((b) => (
                          <tr key={b._id}>
                            <td>{b.bus?.busCode}</td>
                            <td>{b.description}</td>
                            <td>{b.severity}</td>
                            <td><span className="badge badge-warning">{b.status}</span></td>
                            <td>{b.status !== 'resolved' && <button type="button" className="btn btn-teal btn-sm" onClick={() => resolveBreakdown(b._id)}>Resolve</button>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Route Deviation &amp; Inspections</h3></div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Type</th><th>Bus</th><th>Details</th><th>Time</th></tr></thead>
                      <tbody>
                        {deviations.map((d) => (
                          <tr key={d._id}>
                            <td><span className="badge badge-danger">Deviation</span></td>
                            <td>{d.bus?.busCode}</td>
                            <td>{d.deviationDistanceMeters}m off route</td>
                            <td>{new Date(d.recordedAt).toLocaleString()}</td>
                          </tr>
                        ))}
                        {inspections.map((ins) => (
                          <tr key={ins._id}>
                            <td><span className="badge badge-navy">Inspection</span></td>
                            <td>{ins.bus?.busCode}</td>
                            <td>{ins.overallStatus} — {ins.notes}</td>
                            <td>{new Date(ins.inspectedAt).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header"><h3 className="card-title">Driver Handovers &amp; Duty Hours</h3></div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Bus</th><th>Handover / Duty</th><th>Details</th><th>Action / Hours</th></tr></thead>
                      <tbody>
                        {handovers.map((h) => (
                          <tr key={h._id}>
                            <td>{h.bus?.busCode}</td>
                            <td>Handover ({h.status})</td>
                            <td>{h.outgoingDriver?.user?.name} → {h.incomingDriver?.user?.name}</td>
                            <td>{h.status === 'pending' ? <button type="button" className="btn btn-teal btn-sm" onClick={() => verifyHandover(h._id)}>Verify</button> : 'Verified'}</td>
                          </tr>
                        ))}
                        {dutyHours.map((dh) => (
                          <tr key={dh._id}>
                            <td>{dh.bus?.busCode}</td>
                            <td>Duty Log</td>
                            <td>{dh.driver?.user?.name}</td>
                            <td>{dh.totalWorkingHours} hrs</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'complaints' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Complaints Management ({complaints.length})</h3></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Submitted By</th><th>Subject</th><th>Description</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {complaints.map((c) => (
                      <tr key={c._id}>
                        <td>{c.submittedBy?.name} ({c.role})</td>
                        <td>{c.subject}</td>
                        <td>{c.description}</td>
                        <td><span className="badge badge-navy">{c.status}</span></td>
                        <td>{c.status !== 'resolved' && <button type="button" className="btn btn-teal btn-sm" onClick={() => resolveComplaint(c._id)}>Mark Resolved</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Attendance &amp; Transport Reports</h3>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-primary" onClick={fetchReport}>Generate Latest Report</button>
                  {reportData && <button type="button" className="btn btn-teal" onClick={downloadReportCsv}><FaFileDownload /> Download CSV</button>}
                </div>
              </div>
              {reportData ? (
                <div>
                  <div className="stats-grid">
                    <div className="stat-card"><div><div>Verified Scans</div><h3>{reportData.data.summary.totalVerifiedScans}</h3></div></div>
                    <div className="stat-card"><div><div>Rejected Scans</div><h3>{reportData.data.summary.totalRejectedScans}</h3></div></div>
                    <div className="stat-card"><div><div>Completed Journeys</div><h3>{reportData.data.summary.completedJourneys}</h3></div></div>
                    <div className="stat-card"><div><div>Incomplete Journeys</div><h3>{reportData.data.summary.incompleteJourneys}</h3></div></div>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>Click &quot;Generate Latest Report&quot; to compile attendance, journey verification, and trip summaries.</p>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Broadcast Notification</h3></div>
                <form onSubmit={handleBroadcast}>
                  <div className="form-group">
                    <label className="form-label">Target Audience</label>
                    <select className="form-select" value={broadcastForm.targetRole} onChange={(e) => setBroadcastForm({ ...broadcastForm, targetRole: e.target.value })}>
                      <option value="all">All Users</option>
                      <option value="student">Students</option>
                      <option value="driver">Drivers</option>
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Message</label><textarea rows={3} className="form-textarea" value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} /></div>
                  <button type="submit" className="btn btn-primary">Send Broadcast</button>
                </form>
              </div>
              <div className="card">
                <div className="card-header"><h3 className="card-title">Recent System Notifications</h3></div>
                {notifications.slice(0, 12).map((n) => (
                  <div key={n._id} style={{ padding: 10, borderBottom: '1px solid var(--border-color)' }}>
                    <strong>{n.title}</strong>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
