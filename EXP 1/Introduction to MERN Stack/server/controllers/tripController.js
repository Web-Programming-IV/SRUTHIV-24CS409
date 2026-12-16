const Trip = require('../models/Trip');
const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const Route = require('../models/Route');
const Student = require('../models/Student');
const JourneyRecord = require('../models/JourneyRecord');
const DutyHour = require('../models/DutyHour');
const { createNotification } = require('../services/notificationService');
const { emitEvent } = require('../services/socketService');

function buildAttendanceWindow(scheduledDate, scheduledStartTime, windowHours = 4) {
  const [hh = '07', mm = '30'] = (scheduledStartTime || '07:30').split(':');
  const start = new Date(`${scheduledDate}T${hh.padStart(2, '0')}:${mm.padStart(2, '0')}:00`);
  if (Number.isNaN(start.getTime())) {
    const now = new Date();
    return {
      attendanceWindowStart: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      attendanceWindowEnd: new Date(now.getTime() + 4 * 60 * 60 * 1000),
    };
  }
  return {
    attendanceWindowStart: new Date(start.getTime() - 60 * 60 * 1000),
    attendanceWindowEnd: new Date(start.getTime() + windowHours * 60 * 60 * 1000),
  };
}

exports.getTrips = async (req, res, next) => {
  try {
    const { status, tripType, date, busId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (tripType) filter.tripType = tripType;
    if (date) filter.scheduledDate = date;
    if (busId) filter.bus = busId;

    const trips = await Trip.find(filter)
      .populate('bus', 'busNumber busCode capacity currentOccupancy status')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .populate('route', 'routeCode routeName origin destination')
      .sort({ scheduledDate: -1, createdAt: -1 });

    return res.status(200).json({ success: true, count: trips.length, data: trips });
  } catch (err) {
    return next(err);
  }
};

exports.createTrip = async (req, res, next) => {
  try {
    const {
      tripCode,
      busId,
      driverId,
      routeId,
      tripType,
      scheduledDate,
      scheduledStartTime,
      attendanceWindowStart,
      attendanceWindowEnd,
      notes,
    } = req.body;

    const [bus, driver, route] = await Promise.all([
      Bus.findById(busId),
      Driver.findById(driverId),
      Route.findById(routeId),
    ]);

    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found.' });
    if (!route) return res.status(404).json({ success: false, message: 'Route not found.' });

    // Validate driver-to-bus authorization on scheduling
    if (bus.assignedDriver && String(bus.assignedDriver) !== String(driver._id)) {
      return res.status(400).json({
        success: false,
        message: 'Unauthorized driver-bus pairing: bus is assigned to a different driver.',
      });
    }

    const dateStr = scheduledDate || new Date().toISOString().slice(0, 10);
    const timeStr =
      scheduledStartTime || (tripType === 'morning' ? route.morningStartTime : route.eveningStartTime);
    const defaultWin = buildAttendanceWindow(dateStr, timeStr);

    const trip = await Trip.create({
      tripCode:
        tripCode ||
        `TRP-${bus.busCode}-${tripType.toUpperCase().slice(0, 3)}-${dateStr.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
      bus: bus._id,
      driver: driver._id,
      route: route._id,
      tripType,
      scheduledDate: dateStr,
      scheduledStartTime: timeStr,
      attendanceWindowStart: attendanceWindowStart ? new Date(attendanceWindowStart) : defaultWin.attendanceWindowStart,
      attendanceWindowEnd: attendanceWindowEnd ? new Date(attendanceWindowEnd) : defaultWin.attendanceWindowEnd,
      notes: notes || '',
    });

    const populated = await Trip.findById(trip._id)
      .populate('bus', 'busNumber busCode capacity')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name' } })
      .populate('route', 'routeCode routeName');

    return res.status(201).json({
      success: true,
      message: `${tripType} trip scheduled successfully.`,
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/trips/:id/start
 * Strict backend validation before starting a trip:
 * - Only the assigned driver can start the trip
 * - Driver must match Bus.assignedDriver (prevents operating unauthorized bus)
 * - Bus must be active (not maintenance/breakdown)
 * - Prevent duplicate active trips on the same bus or by the same driver
 */
exports.startTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('bus').populate('route');
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(403).json({ success: false, message: 'Driver profile not found.' });
    }

    if (String(trip.driver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You are not the assigned driver for this trip.',
      });
    }

    if (!trip.bus || String(trip.bus.assignedDriver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized bus operation: You are not assigned to this bus.',
      });
    }

    if (trip.bus.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `Cannot start trip: Bus is currently marked as ${trip.bus.status}.`,
      });
    }

    if (trip.status === 'active') {
      return res.status(409).json({
        success: false,
        message: 'This trip is already active.',
      });
    }

    if (trip.status !== 'scheduled') {
      return res.status(400).json({
        success: false,
        message: `Cannot start a trip with status "${trip.status}".`,
      });
    }

    // Check duplicate active trips for driver or bus
    const existingActive = await Trip.findOne({
      status: 'active',
      $or: [{ driver: driver._id }, { bus: trip.bus._id }],
    });
    if (existingActive) {
      return res.status(409).json({
        success: false,
        message: `Duplicate active trip prevented: Trip ${existingActive.tripCode} is already active.`,
      });
    }

    const now = new Date();
    trip.status = 'active';
    trip.startedAt = now;
    // Ensure live started trip has an active attendance window covering the trip duration
    if (now < trip.attendanceWindowStart) {
      trip.attendanceWindowStart = new Date(now.getTime() - 5 * 60 * 1000);
    }
    if (now > trip.attendanceWindowEnd) {
      trip.attendanceWindowEnd = new Date(now.getTime() + 4 * 60 * 60 * 1000);
    }
    await trip.save();

    // Reset bus live occupancy for new trip & update driver status
    await Bus.findByIdAndUpdate(trip.bus._id, { currentOccupancy: 0 });
    await Driver.findByIdAndUpdate(driver._id, { status: 'on_duty' });

    // Start DutyHour tracking
    await DutyHour.create({
      driver: driver._id,
      bus: trip.bus._id,
      trip: trip._id,
      dutyStartTime: now,
      status: 'active',
    });

    // Initialize Not Boarded JourneyRecords for all students assigned to this bus
    const assignedStudents = await Student.find({ assignedBus: trip.bus._id, status: 'active' });
    if (assignedStudents.length > 0) {
      const bulkOps = assignedStudents.map((stu) => ({
        updateOne: {
          filter: { student: stu._id, trip: trip._id },
          update: {
            $setOnInsert: {
              student: stu._id,
              trip: trip._id,
              bus: trip.bus._id,
              route: trip.route._id,
              date: trip.scheduledDate,
              tripType: trip.tripType,
              stage: 'Not Boarded',
            },
          },
          upsert: true,
        },
      }));
      await JourneyRecord.bulkWrite(bulkOps);
    }

    await createNotification({
      targetRole: 'student',
      title: `Bus ${trip.bus.busCode} Trip Started`,
      message: `${trip.tripType.toUpperCase()} trip (${trip.tripCode}) on route ${trip.route.routeName} has started.`,
      type: 'info',
      metadata: { tripId: trip._id, busId: trip.bus._id },
    });

    emitEvent('trip:started', { tripId: trip._id, busId: trip.bus._id, tripCode: trip.tripCode });

    const populated = await Trip.findById(trip._id)
      .populate('bus')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .populate('route');

    return res.status(200).json({
      success: true,
      message: 'Trip started successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/trips/:id/end
 * Ends an active trip, closes duty hours, resets occupancy, and flags incomplete journeys.
 */
exports.endTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('bus').populate('route');
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      if (!driver || String(trip.driver) !== String(driver._id)) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized: You cannot end another driver’s trip.',
        });
      }
    }

    if (trip.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Only active trips can be ended.',
      });
    }

    const now = new Date();
    trip.status = 'completed';
    trip.endedAt = now;
    trip.currentOnboardCount = 0;
    await trip.save();

    await Bus.findByIdAndUpdate(trip.bus._id, { currentOccupancy: 0 });
    await Driver.findByIdAndUpdate(trip.driver, { status: 'available' });

    // Close active DutyHour record
    const activeDuty = await DutyHour.findOne({ trip: trip._id, status: 'active' });
    if (activeDuty) {
      const durationMs = Math.max(0, now - new Date(activeDuty.dutyStartTime));
      const minutes = Math.round(durationMs / 60000);
      const hours = Number((durationMs / 3600000).toFixed(2));
      activeDuty.dutyEndTime = now;
      activeDuty.tripDurationMinutes = minutes;
      activeDuty.totalWorkingHours = hours;
      activeDuty.status = 'completed';
      await activeDuty.save();

      await Driver.findByIdAndUpdate(trip.driver, { $inc: { totalDutyHours: hours } });
    }

    // Identify students who boarded/onboard without exit verification
    const unresolved = await JourneyRecord.find({
      trip: trip._id,
      stage: { $in: ['Boarding Verified', 'Onboard'] },
    }).populate({ path: 'student', populate: { path: 'user', select: 'name' } });

    if (unresolved.length > 0) {
      await JourneyRecord.updateMany(
        {
          trip: trip._id,
          stage: { $in: ['Boarding Verified', 'Onboard'] },
        },
        {
          $set: {
            isIncompleteAlert: true,
            alertReason: 'Trip ended with boarding verified but no exit verification',
          },
          $addToSet: { flags: 'missing_exit_verification' },
        }
      );

      await createNotification({
        targetRole: 'admin',
        title: `Incomplete Journeys Detected (${unresolved.length})`,
        message: `Trip ${trip.tripCode} (${trip.bus.busNumber}) ended with ${unresolved.length} student(s) missing exit verification.`,
        type: 'journey',
        metadata: { tripId: trip._id, count: unresolved.length },
      });
    }

    emitEvent('trip:ended', {
      tripId: trip._id,
      busId: trip.bus._id,
      incompleteCount: unresolved.length,
    });

    return res.status(200).json({
      success: true,
      message: 'Trip ended and recorded in trip history.',
      data: {
        trip,
        incompleteJourneysFlagged: unresolved.length,
      },
    });
  } catch (err) {
    return next(err);
  }
};
