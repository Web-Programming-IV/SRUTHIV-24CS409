import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FaBusAlt,
  FaQrcode,
  FaMapMarkedAlt,
  FaUsers,
  FaExclamationTriangle,
  FaTools,
  FaClipboardCheck,
  FaExchangeAlt,
  FaClock,
  FaBell,
  FaPlay,
  FaStop,
  FaBroadcastTower,
} from 'react-icons/fa';
import DashboardLayout from '../../layouts/DashboardLayout';
import BusMap from '../../components/BusMap';
import QrScannerWidget from '../../components/QrScannerWidget';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useToast } from '../../context/ToastContext';
import { validateBreakdownForm } from '../../utils/validators';

export default function DriverDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [allDrivers, setAllDrivers] = useState([]);
  const [breakdowns, setBreakdowns] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [scanType, setScanType] = useState('boarding');
  const [lastScanResult, setLastScanResult] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [currentCoords, setCurrentCoords] = useState(null);
  const watchIdRef = useRef(null);

  const [breakdownForm, setBreakdownForm] = useState({ description: '', severity: 'high', address: '' });
  const [breakdownErrors, setBreakdownErrors] = useState({});
  const [deviationReason, setDeviationReason] = useState('');

  const [inspectionChecklist, setInspectionChecklist] = useState({
    brakes: { ok: true, notes: '' },
    tyres: { ok: true, notes: '' },
    lights: { ok: true, notes: '' },
    mirrors: { ok: true, notes: '' },
    fuel: { ok: true, notes: '' },
    firstAidKit: { ok: true, notes: '' },
    emergencyEquipment: { ok: true, notes: '' },
  });
  const [inspectionNotes, setInspectionNotes] = useState('');

  const [handoverForm, setHandoverForm] = useState({
    incomingDriverId: '',
    vehicleCondition: 'good',
    fuelLevel: '75%',
    odometerReading: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [dashRes, drvRes, brkRes, insRes, hndRes, notifRes] = await Promise.all([
        api.get('/drivers/me/dashboard'),
        api.get('/drivers'),
        api.get('/safety/breakdowns'),
        api.get('/safety/inspections'),
        api.get('/safety/handovers'),
        api.get('/notifications'),
      ]);
      setDashboard(dashRes.data.data);
      setAllDrivers(drvRes.data.data);
      setBreakdowns(brkRes.data.data);
      setInspections(insRes.data.data);
      setHandovers(hndRes.data.data);
      setNotifications(notifRes.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [loadData]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const refresh = () => loadData();
    socket.on('occupancy:updated', refresh);
    socket.on('journey:updated', refresh);
    socket.on('notification:new', refresh);
    return () => {
      socket.off('occupancy:updated', refresh);
      socket.off('journey:updated', refresh);
      socket.off('notification:new', refresh);
    };
  }, [loadData]);

  const activeTrip = dashboard?.activeTrip;
  const bus = dashboard?.assignedBus;
  const route = dashboard?.assignedRoute;
  const driver = dashboard?.driver;

  const handleStartTrip = async (tripId) => {
    try {
      const res = await api.post(`/trips/${tripId}/start`);
      showToast(res.data.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEndTrip = async () => {
    if (!activeTrip) return;
    try {
      const res = await api.post(`/trips/${activeTrip._id}/end`);
      showToast(res.data.message, 'success');
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsStatus('idle');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleScanToken = async (qrToken) => {
    if (!activeTrip) {
      showToast('Please start an active trip before scanning QR codes.', 'warning');
      return;
    }
    try {
      const res = await api.post('/attendance/scan', {
        qrToken,
        tripId: activeTrip._id,
        scanType,
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      setLastScanResult({ success: true, message: res.data.message, data: res.data.data });
      showToast(res.data.message, 'success');
      loadData();
    } catch (err) {
      setLastScanResult({ success: false, message: err.message });
      showToast(err.message, 'error');
    }
  };

  const handleConfirmOnboard = async (journeyId) => {
    try {
      const res = await api.patch(`/attendance/journey/${journeyId}/onboard`);
      showToast(res.data.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const pushGpsCoordinates = async (lat, lng, speed = 35) => {
    if (!activeTrip) {
      showToast('Start an active trip to share live GPS.', 'warning');
      return;
    }
    try {
      const res = await api.post('/gps/update', {
        tripId: activeTrip._id,
        latitude: lat,
        longitude: lng,
        speed,
      });
      setCurrentCoords({ lat, lng });
      showToast(res.data.message, res.data.data?.isDeviation ? 'warning' : 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const startLiveGps = () => {
    if (!activeTrip) {
      showToast('Start an active trip before sharing GPS.', 'warning');
      return;
    }
    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      showToast('Geolocation API is not supported by this browser.', 'error');
      return;
    }
    setGpsStatus('tracking');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        pushGpsCoordinates(
          pos.coords.latitude,
          pos.coords.longitude,
          Math.round((pos.coords.speed || 0) * 3.6)
        );
      },
      (err) => {
        setGpsStatus('denied');
        showToast(`GPS permission/signal error: ${err.message}`, 'error');
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  };

  const triggerSOS = async () => {
    try {
      const res = await api.post('/safety/sos', {
        busId: bus?._id,
        tripId: activeTrip?._id,
        alertType: 'sos',
        message: `URGENT SOS triggered by ${driver?.user?.name} on ${bus?.busNumber}!`,
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      showToast(res.data.message, 'error');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBreakdownSubmit = async (e) => {
    e.preventDefault();
    const errs = validateBreakdownForm(breakdownForm);
    setBreakdownErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      const res = await api.post('/safety/breakdowns', {
        ...breakdownForm,
        busId: bus?._id,
        tripId: activeTrip?._id,
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      showToast(res.data.message, 'warning');
      setBreakdownForm({ description: '', severity: 'high', address: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleInspectionSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/safety/inspections', {
        busId: bus?._id,
        tripId: activeTrip?._id,
        checklist: inspectionChecklist,
        notes: inspectionNotes,
      });
      showToast(res.data.message, 'success');
      setInspectionNotes('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleHandoverSubmit = async (e) => {
    e.preventDefault();
    if (!handoverForm.incomingDriverId) {
      showToast('Select incoming driver.', 'error');
      return;
    }
    try {
      const res = await api.post('/safety/handovers', {
        ...handoverForm,
        busId: bus?._id,
      });
      showToast(res.data.message, 'success');
      setHandoverForm({ incomingDriverId: '', vehicleCondition: 'good', fuelLevel: '75%', odometerReading: '', notes: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleManualDeviation = async (e) => {
    e.preventDefault();
    if (!activeTrip) return showToast('Start an active trip first.', 'warning');
    try {
      const res = await api.post('/gps/deviations/report', {
        tripId: activeTrip._id,
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
        reason: deviationReason,
      });
      showToast(res.data.message, 'warning');
      setDeviationReason('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const scheduledTrips = (dashboard?.trips || []).filter((t) => t.status === 'scheduled');

  const navItems = [
    { id: 'overview', label: 'Trip Control & Overview', icon: <FaBusAlt /> },
    { id: 'scanner', label: 'QR Attendance Scanner', icon: <FaQrcode /> },
    { id: 'passengers', label: 'Passenger List', icon: <FaUsers /> },
    { id: 'gps', label: 'Live GPS & Deviation', icon: <FaMapMarkedAlt /> },
    { id: 'safety', label: 'SOS & Breakdown', icon: <FaExclamationTriangle /> },
    { id: 'inspection', label: 'Vehicle Inspection', icon: <FaClipboardCheck /> },
    { id: 'handover', label: 'Driver Handover', icon: <FaExchangeAlt /> },
    { id: 'history', label: 'Duty Hours & Trips', icon: <FaClock /> },
    { id: 'notifications', label: 'Notifications', icon: <FaBell />, badge: unreadCount },
  ];

  return (
    <DashboardLayout
      title="Driver Operations Console"
      subtitle={driver ? `${driver.user?.name} • ${driver.employeeId} • Bus ${bus?.busNumber || 'Unassigned'}` : 'Loading...'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
    >
      {loading ? (
        <div className="card">Loading driver dashboard...</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Assigned Bus</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                      {bus?.busNumber || 'Unassigned'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {route ? `${route.routeCode}: ${route.routeName}` : 'No route'}
                    </div>
                  </div>
                  <div className="stat-icon"><FaBusAlt /></div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Trip Status</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: activeTrip ? 'var(--teal-600)' : 'var(--navy-800)' }}>
                      {activeTrip ? `ACTIVE (${activeTrip.tripType.toUpperCase()})` : 'STANDBY'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {activeTrip ? activeTrip.tripCode : 'Select a scheduled trip'}
                    </div>
                  </div>
                  <div className="stat-icon teal"><FaBroadcastTower /></div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Onboard / Capacity</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                      {bus?.currentOccupancy || 0} / {bus?.capacity || 0}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Assigned Passengers: {dashboard?.passengers?.length || 0}
                    </div>
                  </div>
                  <div className="stat-icon"><FaUsers /></div>
                </div>

                <div className="stat-card">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Emergency Action</div>
                    <button type="button" className="btn btn-danger" style={{ marginTop: 6 }} onClick={triggerSOS}>
                      <FaExclamationTriangle /> TRIGGER SOS
                    </button>
                  </div>
                  <div className="stat-icon danger"><FaExclamationTriangle /></div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Start / End Authorized Trips</h3>
                  </div>
                  {activeTrip ? (
                    <div className="alert-banner alert-success" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong>Active Trip:</strong> {activeTrip.tripCode} ({activeTrip.tripType})
                        <br />
                        <small>Started at {new Date(activeTrip.startedAt).toLocaleTimeString()}</small>
                      </div>
                      <button type="button" className="btn btn-danger" onClick={handleEndTrip}>
                        <FaStop /> End Trip
                      </button>
                    </div>
                  ) : (
                    <div>
                      {scheduledTrips.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>No scheduled trips awaiting start.</p>
                      ) : (
                        scheduledTrips.map((t) => (
                          <div
                            key={t._id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: 12,
                              borderRadius: 10,
                              border: '1px solid var(--border-color)',
                              marginBottom: 10,
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--navy-800)' }}>
                                {t.tripCode} ({t.tripType.toUpperCase()})
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                {t.scheduledDate} • {t.scheduledStartTime} • {t.route?.routeName}
                              </div>
                            </div>
                            <button type="button" className="btn btn-teal btn-sm" onClick={() => handleStartTrip(t._id)}>
                              <FaPlay /> Start Trip
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Driver Profile &amp; Current Location</h3>
                  </div>
                  <table>
                    <tbody>
                      <tr><th>Driver Name</th><td>{driver?.user?.name}</td></tr>
                      <tr><th>Employee ID</th><td>{driver?.employeeId}</td></tr>
                      <tr><th>License No.</th><td>{driver?.licenseNumber}</td></tr>
                      <tr><th>Total Duty Hours</th><td>{Number(driver?.totalDutyHours || 0).toFixed(2)} hrs</td></tr>
                      <tr>
                        <th>Last GPS</th>
                        <td>
                          {bus?.lastKnownLocation?.lat
                            ? `${bus.lastKnownLocation.lat.toFixed(4)}, ${bus.lastKnownLocation.lng.toFixed(4)}`
                            : 'Not updated'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === 'scanner' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">QR Attendance &amp; Journey Verification</h3>
                </div>
                {!activeTrip && (
                  <div className="alert-banner alert-warning">
                    Start an active trip from Overview before scanning student QR passes.
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                  <button
                    type="button"
                    className={`btn ${scanType === 'boarding' ? 'btn-teal' : 'btn-outline'}`}
                    onClick={() => setScanType('boarding')}
                  >
                    Boarding Scan ({activeTrip?.tripType || 'morning'})
                  </button>
                  <button
                    type="button"
                    className={`btn ${scanType === 'exit' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setScanType('exit')}
                  >
                    Exit Verification Scan
                  </button>
                </div>

                <QrScannerWidget onScanToken={handleScanToken} disabled={!activeTrip} />
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Live Verification Result &amp; Occupancy</h3>
                </div>
                {lastScanResult ? (
                  <div className={`alert-banner ${lastScanResult.success ? 'alert-success' : 'alert-danger'}`}>
                    {lastScanResult.message}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)' }}>Scan a student QR pass to verify boarding or exit.</p>
                )}

                {bus && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontWeight: 600 }}>
                      <span>Verified Bus Occupancy</span>
                      <span>{bus.currentOccupancy} / {bus.capacity} Seats</span>
                    </div>
                    <div style={{ height: 14, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.round((bus.currentOccupancy / bus.capacity) * 100))}%`,
                          height: '100%',
                          background: 'var(--teal-600)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'passengers' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Assigned Passengers &amp; Journey Stages</h3>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Roll No.</th>
                      <th>Student Name</th>
                      <th>Boarding Stop</th>
                      <th>Phone</th>
                      <th>Journey Stage</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.passengers || []).map((stu) => {
                      const journey = (dashboard?.journeys || []).find(
                        (j) => String(j.student?._id || j.student) === String(stu._id)
                      );
                      return (
                        <tr key={stu._id}>
                          <td>{stu.rollNumber}</td>
                          <td>{stu.user?.name}</td>
                          <td>{stu.boardingStop}</td>
                          <td>{stu.phone}</td>
                          <td>
                            <span className={`badge ${journey?.stage === 'Journey Completed' ? 'badge-success' : journey?.stage === 'Boarding Verified' || journey?.stage === 'Onboard' ? 'badge-teal' : 'badge-muted'}`}>
                              {journey?.stage || 'Not Boarded'}
                            </span>
                          </td>
                          <td>
                            {journey?.stage === 'Boarding Verified' && (
                              <button
                                type="button"
                                className="btn btn-teal btn-sm"
                                onClick={() => handleConfirmOnboard(journey._id)}
                              >
                                Confirm Onboard
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'gps' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Live GPS Telemetry</h3>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                  <button type="button" className="btn btn-teal" onClick={startLiveGps} disabled={!activeTrip}>
                    <FaBroadcastTower /> Share Browser GPS
                  </button>
                  {route?.stops?.[1] && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={!activeTrip}
                      onClick={() => pushGpsCoordinates(route.stops[1].lat, route.stops[1].lng, 36)}
                    >
                      Send Route Stop GPS
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={!activeTrip}
                    onClick={() => pushGpsCoordinates(12.9, 77.45, 40)}
                  >
                    Simulate Off-Route Ping
                  </button>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  GPS Status: <strong>{gpsStatus}</strong>
                  {currentCoords && ` (${currentCoords.lat.toFixed(4)}, ${currentCoords.lng.toFixed(4)})`}
                </div>

                <form onSubmit={handleManualDeviation} style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-color)' }}>
                  <label className="form-label">Report Manual Route Deviation</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="form-input"
                      placeholder="Reason (e.g. roadblock diversion)"
                      value={deviationReason}
                      onChange={(e) => setDeviationReason(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary" disabled={!activeTrip}>
                      Report
                    </button>
                  </div>
                </form>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Assigned Route Map</h3>
                </div>
                <BusMap
                  buses={bus ? [{ ...bus, busId: bus._id, route }] : []}
                  routes={route ? [route] : []}
                  height={350}
                />
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Report Vehicle Breakdown</h3>
                  <button type="button" className="btn btn-danger btn-sm" onClick={triggerSOS}>
                    <FaExclamationTriangle /> Emergency SOS
                  </button>
                </div>
                <form onSubmit={handleBreakdownSubmit}>
                  <div className="form-group">
                    <label className="form-label">Severity</label>
                    <select
                      className="form-select"
                      value={breakdownForm.severity}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, severity: e.target.value })}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location Landmark</label>
                    <input
                      className="form-input"
                      placeholder="e.g. Near Hebbal Flyover"
                      value={breakdownForm.address}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, address: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Breakdown Description</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      value={breakdownForm.description}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, description: e.target.value })}
                    />
                    {breakdownErrors.description && <span className="form-error">{breakdownErrors.description}</span>}
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <FaTools /> Submit Breakdown Report
                  </button>
                </form>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">My Breakdown Reports</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Bus</th><th>Description</th><th>Severity</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {breakdowns.map((b) => (
                        <tr key={b._id}>
                          <td>{b.bus?.busCode}</td>
                          <td>{b.description}</td>
                          <td><span className="badge badge-danger">{b.severity}</span></td>
                          <td><span className="badge badge-navy">{b.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inspection' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Pre-Trip Vehicle Inspection Checklist</h3>
                </div>
                <form onSubmit={handleInspectionSubmit}>
                  {Object.entries(inspectionChecklist).map(([key, item]) => (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
                      <label style={{ fontWeight: 600, textTransform: 'capitalize', minWidth: 150 }}>{key.replace(/([A-Z])/g, ' $1')}</label>
                      <select
                        className="form-select"
                        style={{ maxWidth: 140 }}
                        value={item.ok ? 'ok' : 'fail'}
                        onChange={(e) =>
                          setInspectionChecklist((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], ok: e.target.value === 'ok' },
                          }))
                        }
                      >
                        <option value="ok">OK / Passed</option>
                        <option value="fail">Issue Found</option>
                      </select>
                      <input
                        className="form-input"
                        placeholder="Notes"
                        value={item.notes}
                        onChange={(e) =>
                          setInspectionChecklist((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], notes: e.target.value },
                          }))
                        }
                      />
                    </div>
                  ))}
                  <div className="form-group" style={{ marginTop: 12 }}>
                    <label className="form-label">Overall Notes</label>
                    <input className="form-input" value={inspectionNotes} onChange={(e) => setInspectionNotes(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-teal">Submit Vehicle Inspection</button>
                </form>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Inspection History</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Date</th><th>Bus</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>
                      {inspections.map((ins) => (
                        <tr key={ins._id}>
                          <td>{new Date(ins.inspectedAt).toLocaleDateString()}</td>
                          <td>{ins.bus?.busCode}</td>
                          <td><span className={`badge ${ins.overallStatus === 'passed' ? 'badge-success' : 'badge-danger'}`}>{ins.overallStatus}</span></td>
                          <td>{ins.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'handover' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Driver Handover Verification</h3>
                </div>
                <form onSubmit={handleHandoverSubmit}>
                  <div className="form-group">
                    <label className="form-label">Incoming Driver</label>
                    <select
                      className="form-select"
                      value={handoverForm.incomingDriverId}
                      onChange={(e) => setHandoverForm({ ...handoverForm, incomingDriverId: e.target.value })}
                    >
                      <option value="">Select incoming driver...</option>
                      {allDrivers
                        .filter((d) => String(d._id) !== String(driver?._id))
                        .map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.user?.name} ({d.employeeId})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Condition</label>
                    <select
                      className="form-select"
                      value={handoverForm.vehicleCondition}
                      onChange={(e) => setHandoverForm({ ...handoverForm, vehicleCondition: e.target.value })}
                    >
                      <option value="good">Good</option>
                      <option value="minor_issues">Minor Issues</option>
                      <option value="needs_service">Needs Service</option>
                    </select>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Fuel Level</label>
                      <input className="form-input" value={handoverForm.fuelLevel} onChange={(e) => setHandoverForm({ ...handoverForm, fuelLevel: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Odometer (km)</label>
                      <input type="number" className="form-input" value={handoverForm.odometerReading} onChange={(e) => setHandoverForm({ ...handoverForm, odometerReading: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Handover Notes</label>
                    <textarea rows={2} className="form-textarea" value={handoverForm.notes} onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-primary">Record Handover</button>
                </form>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Handover History</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Bus</th><th>Incoming</th><th>Condition</th><th>Status</th></tr></thead>
                    <tbody>
                      {handovers.map((h) => (
                        <tr key={h._id}>
                          <td>{h.bus?.busCode}</td>
                          <td>{h.incomingDriver?.user?.name}</td>
                          <td>{h.vehicleCondition}</td>
                          <td><span className="badge badge-navy">{h.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><h3 className="card-title">Duty Hour Logs</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Trip</th><th>Start</th><th>End</th><th>Duration</th></tr></thead>
                    <tbody>
                      {(dashboard?.dutyHours || []).map((dh) => (
                        <tr key={dh._id}>
                          <td>{dh.trip?.tripCode || '-'}</td>
                          <td>{new Date(dh.dutyStartTime).toLocaleString()}</td>
                          <td>{dh.dutyEndTime ? new Date(dh.dutyEndTime).toLocaleString() : 'Active'}</td>
                          <td>{dh.totalWorkingHours} hrs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><h3 className="card-title">Trip History</h3></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Code</th><th>Type</th><th>Date</th><th>Boarded/Exited</th><th>Status</th></tr></thead>
                    <tbody>
                      {(dashboard?.trips || []).map((t) => (
                        <tr key={t._id}>
                          <td>{t.tripCode}</td>
                          <td style={{ textTransform: 'capitalize' }}>{t.tripType}</td>
                          <td>{t.scheduledDate}</td>
                          <td>{t.verifiedBoardedCount} / {t.totalExitedCount}</td>
                          <td><span className="badge badge-teal">{t.status}</span></td>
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
              <div className="card-header"><h3 className="card-title">Driver Notifications</h3></div>
              {notifications.map((n) => (
                <div key={n._id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border-color)', marginBottom: 10 }}>
                  <strong>{n.title}</strong>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
