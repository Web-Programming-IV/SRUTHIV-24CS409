const config = require('../config/env');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Trip = require('../models/Trip');
const Attendance = require('../models/Attendance');
const JourneyRecord = require('../models/JourneyRecord');
const { verifySignedQrPayload } = require('../services/qrService');
const { createNotification } = require('../services/notificationService');
const { emitEvent } = require('../services/socketService');

/**
 * POST /api/attendance/scan
 * Multi-layered QR attendance & journey verification.
 * Rejects frontend-only trust, checks HMAC signature, driver authorization,
 * active trip, attendance time window, student-bus assignment, bus capacity,
 * duplicate boarding, and invalid exit states.
 */
exports.scanQrAttendance = async (req, res, next) => {
  try {
    const { qrToken, tripId, scanType, latitude, longitude } = req.body;

    if (!['boarding', 'exit'].includes(scanType)) {
      return res.status(422).json({
        success: false,
        message: 'scanType must be either "boarding" or "exit".',
      });
    }

    // 1. Verify QR cryptographic signature and expiration
    const qrCheck = verifySignedQrPayload(qrToken);
    if (!qrCheck.valid) {
      return res.status(400).json({
        success: false,
        message: qrCheck.reason,
      });
    }

    // 2. Lookup student by non-guessable qrTokenId
    const student = await Student.findOne({ qrTokenId: qrCheck.tid })
      .populate('user', 'name email phone')
      .populate('assignedBus', 'busNumber busCode capacity');
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student QR credential not found or revoked.',
      });
    }

    if ((student.qrVersion || 1) !== (qrCheck.v || 1)) {
      return res.status(400).json({
        success: false,
        message: 'This QR code has been rotated/revoked. Student must present the latest QR code.',
      });
    }

    // 3. Verify driver & trip ownership
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(403).json({ success: false, message: 'Driver profile not found.' });
    }

    const trip = await Trip.findById(tripId).populate('bus').populate('route');
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found.' });
    }

    if (trip.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `Trip ${trip.tripCode} is not active (current status: ${trip.status}).`,
      });
    }

    if (String(trip.driver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized driver: You cannot record attendance for another driver’s trip.',
      });
    }

    if (!trip.bus || String(trip.bus.assignedDriver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized bus assignment: Driver is not assigned to this bus.',
      });
    }

    // 4. Validate attendance time window
    const now = new Date();
    if (
      config.strictTimeWindow &&
      (now < new Date(trip.attendanceWindowStart) || now > new Date(trip.attendanceWindowEnd))
    ) {
      await Attendance.create({
        student: student._id,
        trip: trip._id,
        bus: trip.bus._id,
        driver: driver._id,
        route: trip.route._id,
        tripType: trip.tripType,
        date: trip.scheduledDate,
        scanType,
        status: 'rejected',
        qrTokenUsed: qrCheck.tid,
        rejectionReason: 'Outside permitted attendance time window',
        location: { lat: latitude ?? null, lng: longitude ?? null },
      });

      return res.status(400).json({
        success: false,
        message: 'Scan rejected: Current time is outside the trip attendance time window.',
      });
    }

    // 5. Verify student-to-bus assignment
    if (!student.assignedBus || String(student.assignedBus._id) !== String(trip.bus._id)) {
      await Attendance.create({
        student: student._id,
        trip: trip._id,
        bus: trip.bus._id,
        driver: driver._id,
        route: trip.route._id,
        tripType: trip.tripType,
        date: trip.scheduledDate,
        scanType,
        status: 'rejected',
        qrTokenUsed: qrCheck.tid,
        rejectionReason: 'Unauthorized bus: Student is not assigned to this bus',
        location: { lat: latitude ?? null, lng: longitude ?? null },
      });

      await createNotification({
        targetRole: 'admin',
        title: 'Unauthorized Bus Boarding Attempt',
        message: `Student ${student.rollNumber} (${student.user?.name}) attempted to scan onto ${trip.bus.busNumber} without assignment.`,
        type: 'alert',
        metadata: { studentId: student._id, busId: trip.bus._id, tripId: trip._id },
      });

      return res.status(403).json({
        success: false,
        message: `Unauthorized bus scan: ${student.user?.name} (${student.rollNumber}) is not assigned to ${trip.bus.busNumber}.`,
      });
    }

    // 6. State-based Journey Verification
    let journey = await JourneyRecord.findOne({ student: student._id, trip: trip._id });
    if (!journey) {
      journey = await JourneyRecord.create({
        student: student._id,
        trip: trip._id,
        bus: trip.bus._id,
        route: trip.route._id,
        date: trip.scheduledDate,
        tripType: trip.tripType,
        stage: 'Not Boarded',
      });
    }

    if (scanType === 'boarding') {
      // Prevent duplicate boarding
      if (journey.stage !== 'Not Boarded') {
        await Attendance.create({
          student: student._id,
          trip: trip._id,
          bus: trip.bus._id,
          driver: driver._id,
          route: trip.route._id,
          tripType: trip.tripType,
          date: trip.scheduledDate,
          scanType: 'boarding',
          status: 'rejected',
          qrTokenUsed: qrCheck.tid,
          rejectionReason: `Duplicate boarding rejected (current stage: ${journey.stage})`,
          location: { lat: latitude ?? null, lng: longitude ?? null },
        });

        journey.flags = Array.from(new Set([...journey.flags, 'duplicate_boarding_attempt']));
        await journey.save();

        return res.status(409).json({
          success: false,
          message: `Duplicate boarding rejected: ${student.user?.name} is already in stage "${journey.stage}".`,
        });
      }

      // Check bus capacity limit
      const bus = await Bus.findById(trip.bus._id);
      if (bus.currentOccupancy >= bus.capacity) {
        await createNotification({
          targetRole: 'admin',
          title: `Bus ${bus.busCode} Capacity Limit Reached`,
          message: `Bus ${bus.busNumber} has reached maximum capacity (${bus.capacity}/${bus.capacity}).`,
          type: 'capacity',
          metadata: { busId: bus._id, tripId: trip._id },
        });
        emitEvent('capacity:alert', {
          busId: bus._id,
          busNumber: bus.busNumber,
          occupancy: bus.currentOccupancy,
          capacity: bus.capacity,
        });

        return res.status(400).json({
          success: false,
          message: `Capacity limit reached: Bus ${bus.busNumber} is full (${bus.currentOccupancy}/${bus.capacity}).`,
        });
      }

      // Record verified boarding attendance & update journey
      const attendance = await Attendance.create({
        student: student._id,
        trip: trip._id,
        bus: trip.bus._id,
        driver: driver._id,
        route: trip.route._id,
        tripType: trip.tripType,
        date: trip.scheduledDate,
        scanType: 'boarding',
        status: 'verified',
        verifiedAt: now,
        qrTokenUsed: qrCheck.tid,
        location: { lat: latitude ?? null, lng: longitude ?? null },
      });

      journey.stage = 'Boarding Verified';
      journey.boardingTime = now;
      journey.isIncompleteAlert = true;
      journey.alertReason = 'Awaiting exit verification';
      await journey.save();

      const updatedBus = await Bus.findByIdAndUpdate(
        bus._id,
        { $inc: { currentOccupancy: 1 } },
        { new: true }
      );
      const updatedTrip = await Trip.findByIdAndUpdate(
        trip._id,
        { $inc: { verifiedBoardedCount: 1, currentOnboardCount: 1 } },
        { new: true }
      );

      // Emit occupancy alert at >= 90% capacity
      const pct = Math.round((updatedBus.currentOccupancy / updatedBus.capacity) * 100);
      if (pct >= 90) {
        emitEvent('capacity:alert', {
          busId: updatedBus._id,
          busNumber: updatedBus.busNumber,
          occupancy: updatedBus.currentOccupancy,
          capacity: updatedBus.capacity,
          percentage: pct,
        });
      }

      emitEvent('occupancy:updated', {
        busId: updatedBus._id,
        tripId: updatedTrip._id,
        currentOccupancy: updatedBus.currentOccupancy,
        capacity: updatedBus.capacity,
        availableSeats: Math.max(0, updatedBus.capacity - updatedBus.currentOccupancy),
      });
      emitEvent('attendance:new', { attendance, journey, studentName: student.user?.name });

      return res.status(200).json({
        success: true,
        message: `Boarding verified for ${student.user?.name} (${student.rollNumber}).`,
        data: {
          attendance,
          journey,
          occupancy: {
            current: updatedBus.currentOccupancy,
            capacity: updatedBus.capacity,
            availableSeats: Math.max(0, updatedBus.capacity - updatedBus.currentOccupancy),
          },
        },
      });
    }

    // scanType === 'exit'
    if (!['Boarding Verified', 'Onboard'].includes(journey.stage)) {
      await Attendance.create({
        student: student._id,
        trip: trip._id,
        bus: trip.bus._id,
        driver: driver._id,
        route: trip.route._id,
        tripType: trip.tripType,
        date: trip.scheduledDate,
        scanType: 'exit',
        status: 'rejected',
        qrTokenUsed: qrCheck.tid,
        rejectionReason: `Invalid exit attempt (current stage: ${journey.stage})`,
        location: { lat: latitude ?? null, lng: longitude ?? null },
      });

      journey.flags = Array.from(new Set([...journey.flags, 'invalid_exit_attempt']));
      await journey.save();

      return res.status(400).json({
        success: false,
        message: `Invalid exit attempt: ${student.user?.name} is currently in stage "${journey.stage}".`,
      });
    }

    const exitAttendance = await Attendance.create({
      student: student._id,
      trip: trip._id,
      bus: trip.bus._id,
      driver: driver._id,
      route: trip.route._id,
      tripType: trip.tripType,
      date: trip.scheduledDate,
      scanType: 'exit',
      status: 'verified',
      verifiedAt: now,
      qrTokenUsed: qrCheck.tid,
      location: { lat: latitude ?? null, lng: longitude ?? null },
    });

    journey.stage = 'Exit Verified';
    journey.exitTime = now;
    journey.isIncompleteAlert = false;
    journey.alertReason = '';
    // Complete journey immediately after exit verification
    journey.stage = 'Journey Completed';
    journey.completionTime = now;
    await journey.save();

    const busBefore = await Bus.findById(trip.bus._id);
    const nextOccupancy = Math.max(0, (busBefore?.currentOccupancy || 1) - 1);
    const updatedBus = await Bus.findByIdAndUpdate(
      trip.bus._id,
      { $set: { currentOccupancy: nextOccupancy } },
      { new: true }
    );

    const updatedTrip = await Trip.findByIdAndUpdate(
      trip._id,
      {
        $set: { currentOnboardCount: Math.max(0, (trip.currentOnboardCount || 1) - 1) },
        $inc: { totalExitedCount: 1 },
      },
      { new: true }
    );

    emitEvent('occupancy:updated', {
      busId: updatedBus._id,
      tripId: updatedTrip._id,
      currentOccupancy: updatedBus.currentOccupancy,
      capacity: updatedBus.capacity,
      availableSeats: Math.max(0, updatedBus.capacity - updatedBus.currentOccupancy),
    });
    emitEvent('journey:updated', { journey, studentName: student.user?.name });

    return res.status(200).json({
      success: true,
      message: `Exit verified & journey completed for ${student.user?.name} (${student.rollNumber}).`,
      data: {
        attendance: exitAttendance,
        journey,
        occupancy: {
          current: updatedBus.currentOccupancy,
          capacity: updatedBus.capacity,
          availableSeats: Math.max(0, updatedBus.capacity - updatedBus.currentOccupancy),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/attendance/journey/:journeyId/onboard
 * Transitions a student journey from "Boarding Verified" to "Onboard".
 */
exports.confirmOnboard = async (req, res, next) => {
  try {
    const journey = await JourneyRecord.findById(req.params.journeyId).populate({
      path: 'student',
      populate: { path: 'user', select: 'name' },
    });

    if (!journey) {
      return res.status(404).json({ success: false, message: 'Journey record not found.' });
    }

    if (journey.stage !== 'Boarding Verified') {
      return res.status(400).json({
        success: false,
        message: `Cannot mark Onboard from stage "${journey.stage}".`,
      });
    }

    journey.stage = 'Onboard';
    journey.onboardTime = new Date();
    await journey.save();

    emitEvent('journey:updated', { journey });

    return res.status(200).json({
      success: true,
      message: `${journey.student?.user?.name || 'Student'} marked Onboard.`,
      data: journey,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getAttendanceRecords = async (req, res, next) => {
  try {
    const { date, tripType, busId, status, scanType } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (tripType) filter.tripType = tripType;
    if (busId) filter.bus = busId;
    if (status) filter.status = status;
    if (scanType) filter.scanType = scanType;

    if (req.user.role === 'student') {
      const stu = await Student.findOne({ user: req.user._id });
      if (stu) filter.student = stu._id;
    } else if (req.user.role === 'driver') {
      const drv = await Driver.findOne({ user: req.user._id });
      if (drv) filter.driver = drv._id;
    }

    const records = await Attendance.find(filter)
      .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
      .populate('bus', 'busNumber busCode')
      .populate('route', 'routeCode routeName')
      .populate('trip', 'tripCode tripType scheduledDate')
      .sort({ verifiedAt: -1 })
      .limit(200);

    return res.status(200).json({ success: true, count: records.length, data: records });
  } catch (err) {
    return next(err);
  }
};

exports.getJourneyRecords = async (req, res, next) => {
  try {
    const { incomplete, tripId, date, tripType, stage } = req.query;
    const filter = {};
    if (tripId) filter.trip = tripId;
    if (date) filter.date = date;
    if (tripType) filter.tripType = tripType;
    if (stage) filter.stage = stage;
    if (incomplete === 'true') filter.isIncompleteAlert = true;

    if (req.user.role === 'student') {
      const stu = await Student.findOne({ user: req.user._id });
      if (stu) filter.student = stu._id;
    }

    const journeys = await JourneyRecord.find(filter)
      .populate({ path: 'student', populate: { path: 'user', select: 'name phone' } })
      .populate('bus', 'busNumber busCode capacity')
      .populate('route', 'routeCode routeName')
      .populate('trip', 'tripCode tripType status scheduledDate')
      .sort({ updatedAt: -1 })
      .limit(200);

    return res.status(200).json({ success: true, count: journeys.length, data: journeys });
  } catch (err) {
    return next(err);
  }
};

exports.getOccupancyReport = async (_req, res, next) => {
  try {
    const buses = await Bus.find().populate('assignedRoute', 'routeCode routeName');
    const busOccupancy = buses.map((b) => ({
      busId: b._id,
      busCode: b.busCode,
      busNumber: b.busNumber,
      routeName: b.assignedRoute?.routeName || 'Unassigned',
      capacity: b.capacity,
      currentOccupancy: b.currentOccupancy,
      availableSeats: Math.max(0, b.capacity - b.currentOccupancy),
      occupancyPercent: Math.round((b.currentOccupancy / b.capacity) * 100),
      status: b.status,
    }));

    const tripSummary = await Trip.aggregate([
      {
        $group: {
          _id: '$tripType',
          totalTrips: { $sum: 1 },
          totalBoarded: { $sum: '$verifiedBoardedCount' },
          totalExited: { $sum: '$totalExitedCount' },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: {
        busOccupancy,
        tripSummary,
      },
    });
  } catch (err) {
    return next(err);
  }
};
