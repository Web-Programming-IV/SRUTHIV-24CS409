const BreakdownReport = require('../models/BreakdownReport');
const EmergencyAlert = require('../models/EmergencyAlert');
const VehicleInspection = require('../models/VehicleInspection');
const DriverHandover = require('../models/DriverHandover');
const DutyHour = require('../models/DutyHour');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const { createNotification } = require('../services/notificationService');
const { emitEvent } = require('../services/socketService');

// --- A. Breakdown Reporting ---
exports.createBreakdownReport = async (req, res, next) => {
  try {
    const { busId, tripId, description, severity = 'high', latitude, longitude, address } = req.body;
    const driver = await Driver.findOne({ user: req.user._id }).populate('user', 'name');
    if (!driver) return res.status(403).json({ success: false, message: 'Driver profile not found.' });

    const targetBusId = busId || driver.assignedBus;
    const bus = await Bus.findById(targetBusId);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    const report = await BreakdownReport.create({
      bus: bus._id,
      driver: driver._id,
      trip: tripId || null,
      description,
      severity,
      location: {
        lat: latitude ?? bus.lastKnownLocation?.lat ?? null,
        lng: longitude ?? bus.lastKnownLocation?.lng ?? null,
        address: address || '',
      },
    });

    if (severity === 'critical' || severity === 'high') {
      bus.status = 'breakdown';
      await bus.save();
    }

    await createNotification({
      targetRole: 'admin',
      title: `Breakdown Reported: ${bus.busNumber}`,
      message: `Driver ${driver.user?.name}: ${description}`,
      type: 'alert',
      metadata: { reportId: report._id, busId: bus._id },
    });

    emitEvent('breakdown:new', { report, busNumber: bus.busNumber });

    return res.status(201).json({
      success: true,
      message: 'Breakdown report submitted and admin notified.',
      data: report,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getBreakdownReports = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      if (driver) filter.driver = driver._id;
    }
    const reports = await BreakdownReport.find(filter)
      .populate('bus', 'busNumber busCode status')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .populate('trip', 'tripCode tripType')
      .sort({ reportedAt: -1 });
    return res.status(200).json({ success: true, count: reports.length, data: reports });
  } catch (err) {
    return next(err);
  }
};

exports.updateBreakdownStatus = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;
    const report = await BreakdownReport.findById(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Breakdown report not found.' });

    if (status) report.status = status;
    if (adminNotes !== undefined) report.adminNotes = adminNotes;
    if (status === 'resolved') {
      report.resolvedAt = new Date();
      await Bus.findByIdAndUpdate(report.bus, { status: 'active' });
    }
    await report.save();
    return res.status(200).json({ success: true, message: 'Breakdown report updated.', data: report });
  } catch (err) {
    return next(err);
  }
};

// --- B. Emergency SOS ---
exports.triggerSOS = async (req, res, next) => {
  try {
    const { busId, tripId, alertType = 'sos', message, latitude, longitude, address } = req.body;
    const driver = await Driver.findOne({ user: req.user._id }).populate('user', 'name phone');
    if (!driver) return res.status(403).json({ success: false, message: 'Driver profile not found.' });

    const bus = await Bus.findById(busId || driver.assignedBus);
    if (!bus) return res.status(404).json({ success: false, message: 'Assigned bus not found.' });

    const alert = await EmergencyAlert.create({
      bus: bus._id,
      driver: driver._id,
      trip: tripId || null,
      alertType,
      message: message || `EMERGENCY SOS from ${bus.busNumber} (${driver.user?.name})!`,
      location: {
        lat: latitude ?? bus.lastKnownLocation?.lat ?? null,
        lng: longitude ?? bus.lastKnownLocation?.lng ?? null,
        address: address || '',
      },
    });

    const populated = await EmergencyAlert.findById(alert._id)
      .populate('bus', 'busNumber busCode')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .populate('trip', 'tripCode tripType');

    await createNotification({
      targetRole: 'admin',
      title: `EMERGENCY SOS: ${bus.busNumber}`,
      message: populated.message,
      type: 'sos',
      metadata: { alertId: alert._id, busId: bus._id },
    });

    emitEvent('sos:alert', populated);

    return res.status(201).json({
      success: true,
      message: 'Emergency SOS alert transmitted to Admin!',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getSOSAlerts = async (_req, res, next) => {
  try {
    const alerts = await EmergencyAlert.find()
      .populate('bus', 'busNumber busCode')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .populate('trip', 'tripCode tripType')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: alerts.length, data: alerts });
  } catch (err) {
    return next(err);
  }
};

exports.resolveSOSAlert = async (req, res, next) => {
  try {
    const { status = 'resolved' } = req.body;
    const alert = await EmergencyAlert.findById(req.params.id);
    if (!alert) return res.status(404).json({ success: false, message: 'Emergency alert not found.' });

    alert.status = status;
    alert.acknowledgedBy = req.user._id;
    if (status === 'resolved') alert.resolvedAt = new Date();
    await alert.save();

    emitEvent('sos:updated', alert);

    return res.status(200).json({ success: true, message: 'Emergency alert updated.', data: alert });
  } catch (err) {
    return next(err);
  }
};

// --- C. Vehicle Inspection Checklist ---
exports.createInspection = async (req, res, next) => {
  try {
    const { busId, tripId, checklist, notes } = req.body;
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(403).json({ success: false, message: 'Driver profile not found.' });

    const bus = await Bus.findById(busId || driver.assignedBus);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    const items = Object.values(checklist || {});
    const failedCount = items.filter((item) => item && item.ok === false).length;
    const overallStatus =
      failedCount === 0 ? 'passed' : failedCount <= 2 ? 'needs_attention' : 'failed';

    const inspection = await VehicleInspection.create({
      bus: bus._id,
      driver: driver._id,
      trip: tripId || null,
      checklist,
      overallStatus,
      notes: notes || '',
    });

    if (overallStatus === 'failed') {
      await createNotification({
        targetRole: 'admin',
        title: `Vehicle Inspection Failed: ${bus.busCode}`,
        message: `Bus ${bus.busNumber} failed pre-trip inspection (${failedCount} issues).`,
        type: 'warning',
        metadata: { inspectionId: inspection._id, busId: bus._id },
      });
    }

    return res.status(201).json({
      success: true,
      message: `Vehicle inspection submitted (${overallStatus}).`,
      data: inspection,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getInspections = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      if (driver) filter.driver = driver._id;
    }
    const inspections = await VehicleInspection.find(filter)
      .populate('bus', 'busNumber busCode')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name' } })
      .sort({ inspectedAt: -1 });
    return res.status(200).json({ success: true, count: inspections.length, data: inspections });
  } catch (err) {
    return next(err);
  }
};

// --- D. Driver Handover Verification ---
exports.createHandover = async (req, res, next) => {
  try {
    const { busId, incomingDriverId, vehicleCondition, fuelLevel, odometerReading, notes } = req.body;
    const outgoingDriver = await Driver.findOne({ user: req.user._id });
    if (!outgoingDriver) {
      return res.status(403).json({ success: false, message: 'Driver profile not found.' });
    }

    const targetBusId = busId || outgoingDriver.assignedBus;
    const [bus, incomingDriver] = await Promise.all([
      Bus.findById(targetBusId),
      Driver.findById(incomingDriverId),
    ]);

    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });
    if (!incomingDriver) {
      return res.status(404).json({ success: false, message: 'Incoming driver not found.' });
    }
    if (String(bus.assignedDriver) !== String(outgoingDriver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized handover: You are not the currently assigned driver for this bus.',
      });
    }

    const handover = await DriverHandover.create({
      bus: bus._id,
      outgoingDriver: outgoingDriver._id,
      incomingDriver: incomingDriver._id,
      vehicleCondition: vehicleCondition || 'good',
      fuelLevel: fuelLevel || '75%',
      odometerReading: Number(odometerReading) || 0,
      notes: notes || '',
    });

    await createNotification({
      targetRole: 'admin',
      title: `Driver Handover Logged: ${bus.busCode}`,
      message: `Handover initiated for ${bus.busNumber} (Condition: ${handover.vehicleCondition}).`,
      type: 'info',
      metadata: { handoverId: handover._id },
    });

    return res.status(201).json({
      success: true,
      message: 'Driver handover recorded and pending verification.',
      data: handover,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getHandovers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      if (driver) {
        filter.$or = [{ outgoingDriver: driver._id }, { incomingDriver: driver._id }];
      }
    }

    const handovers = await DriverHandover.find(filter)
      .populate('bus', 'busNumber busCode')
      .populate({ path: 'outgoingDriver', populate: { path: 'user', select: 'name employeeId' } })
      .populate({ path: 'incomingDriver', populate: { path: 'user', select: 'name employeeId' } })
      .sort({ handoverTime: -1 });
    return res.status(200).json({ success: true, count: handovers.length, data: handovers });
  } catch (err) {
    return next(err);
  }
};

exports.verifyHandover = async (req, res, next) => {
  try {
    const { status = 'verified', transferBusAssignment = false } = req.body;
    const handover = await DriverHandover.findById(req.params.id);
    if (!handover) return res.status(404).json({ success: false, message: 'Handover record not found.' });

    handover.status = status;
    handover.verifiedByAdmin = req.user._id;
    await handover.save();

    if (status === 'verified' && transferBusAssignment) {
      await Driver.findByIdAndUpdate(handover.outgoingDriver, { assignedBus: null });
      await Driver.findByIdAndUpdate(handover.incomingDriver, { assignedBus: handover.bus });
      await Bus.findByIdAndUpdate(handover.bus, { assignedDriver: handover.incomingDriver });
    }

    return res.status(200).json({
      success: true,
      message: `Driver handover marked as ${status}.`,
      data: handover,
    });
  } catch (err) {
    return next(err);
  }
};

// --- E. Duty Hours ---
exports.getDutyHours = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      if (driver) filter.driver = driver._id;
    }

    const records = await DutyHour.find(filter)
      .populate({ path: 'driver', populate: { path: 'user', select: 'name' } })
      .populate('bus', 'busNumber busCode')
      .populate('trip', 'tripCode tripType scheduledDate')
      .sort({ dutyStartTime: -1 });

    return res.status(200).json({ success: true, count: records.length, data: records });
  } catch (err) {
    return next(err);
  }
};
