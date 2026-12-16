const GPSLocation = require('../models/GPSLocation');
const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const Student = require('../models/Student');
const Trip = require('../models/Trip');
const { evaluateRouteDeviation } = require('../services/gpsService');
const { createNotification } = require('../services/notificationService');
const { emitEvent } = require('../services/socketService');

exports.updateLocation = async (req, res, next) => {
  try {
    const { tripId, latitude, longitude, speed = 0, heading = 0, accuracy = 10 } = req.body;

    const driver = await Driver.findOne({ user: req.user._id }).populate('user', 'name');
    if (!driver) {
      return res.status(403).json({ success: false, message: 'Driver profile not found.' });
    }

    const trip = await Trip.findById(tripId).populate('bus').populate('route');
    if (!trip || trip.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Live GPS updates require an active trip.',
      });
    }

    if (String(trip.driver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You cannot share GPS for another driver’s trip.',
      });
    }

    const deviation = evaluateRouteDeviation(Number(latitude), Number(longitude), trip.route);

    const gps = await GPSLocation.create({
      trip: trip._id,
      bus: trip.bus._id,
      driver: driver._id,
      latitude: Number(latitude),
      longitude: Number(longitude),
      speed: Number(speed) || 0,
      heading: Number(heading) || 0,
      accuracy: Number(accuracy) || 10,
      isDeviation: deviation.isDeviation,
      deviationDistanceMeters: deviation.deviationDistanceMeters,
      recordedAt: new Date(),
    });

    await Bus.findByIdAndUpdate(trip.bus._id, {
      lastKnownLocation: {
        lat: Number(latitude),
        lng: Number(longitude),
        speed: Number(speed) || 0,
        updatedAt: gps.recordedAt,
      },
    });

    const payload = {
      busId: trip.bus._id,
      busNumber: trip.bus.busNumber,
      busCode: trip.bus.busCode,
      tripId: trip._id,
      routeName: trip.route?.routeName,
      latitude: gps.latitude,
      longitude: gps.longitude,
      speed: gps.speed,
      isDeviation: gps.isDeviation,
      deviationDistanceMeters: gps.deviationDistanceMeters,
      recordedAt: gps.recordedAt,
    };

    emitEvent('gps:updated', payload);

    if (deviation.isDeviation) {
      await createNotification({
        targetRole: 'admin',
        title: `Route Deviation Alert: ${trip.bus.busCode}`,
        message: `Bus ${trip.bus.busNumber} (Driver: ${driver.user?.name}) deviated ${deviation.deviationDistanceMeters}m from route ${trip.route?.routeName}.`,
        type: 'deviation',
        metadata: payload,
      });
      emitEvent('route:deviation', payload);
    }

    return res.status(200).json({
      success: true,
      message: deviation.isDeviation
        ? `Location updated (Route deviation detected: ${deviation.deviationDistanceMeters}m).`
        : 'Live GPS location updated.',
      data: gps,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getLiveLocations = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'student') {
      const stu = await Student.findOne({ user: req.user._id });
      if (!stu?.assignedBus) {
        return res.status(200).json({ success: true, data: [] });
      }
      filter = { _id: stu.assignedBus };
    } else if (req.user.role === 'driver') {
      const drv = await Driver.findOne({ user: req.user._id });
      if (!drv?.assignedBus) {
        return res.status(200).json({ success: true, data: [] });
      }
      filter = { _id: drv.assignedBus };
    }

    const buses = await Bus.find(filter)
      .populate({ path: 'assignedDriver', populate: { path: 'user', select: 'name phone' } })
      .populate('assignedRoute');

    const activeTrips = await Trip.find({ status: 'active' }).select('bus tripCode tripType startedAt');
    const activeTripByBus = new Map(activeTrips.map((t) => [String(t.bus), t]));

    const result = buses.map((b) => ({
      busId: b._id,
      busCode: b.busCode,
      busNumber: b.busNumber,
      capacity: b.capacity,
      currentOccupancy: b.currentOccupancy,
      status: b.status,
      driverName: b.assignedDriver?.user?.name || 'Unassigned',
      driverPhone: b.assignedDriver?.user?.phone || '',
      route: b.assignedRoute,
      lastKnownLocation: b.lastKnownLocation,
      activeTrip: activeTripByBus.get(String(b._id)) || null,
    }));

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

exports.getRouteDeviations = async (_req, res, next) => {
  try {
    const deviations = await GPSLocation.find({ isDeviation: true })
      .populate('bus', 'busNumber busCode')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name' } })
      .populate('trip', 'tripCode tripType')
      .sort({ recordedAt: -1 })
      .limit(100);

    return res.status(200).json({ success: true, count: deviations.length, data: deviations });
  } catch (err) {
    return next(err);
  }
};

exports.reportManualDeviation = async (req, res, next) => {
  try {
    const { tripId, latitude, longitude, reason } = req.body;
    const driver = await Driver.findOne({ user: req.user._id }).populate('user', 'name');
    if (!driver) return res.status(403).json({ success: false, message: 'Driver profile not found.' });

    const trip = await Trip.findById(tripId).populate('bus').populate('route');
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    const lat = Number(latitude ?? trip.bus?.lastKnownLocation?.lat ?? trip.route?.stops?.[0]?.lat ?? 12.9716);
    const lng = Number(longitude ?? trip.bus?.lastKnownLocation?.lng ?? trip.route?.stops?.[0]?.lng ?? 77.5946);

    const record = await GPSLocation.create({
      trip: trip._id,
      bus: trip.bus._id,
      driver: driver._id,
      latitude: lat,
      longitude: lng,
      isDeviation: true,
      deviationDistanceMeters: 650,
      recordedAt: new Date(),
    });

    await createNotification({
      targetRole: 'admin',
      title: `Driver Reported Route Deviation (${trip.bus.busCode})`,
      message: `${driver.user?.name} reported deviation on ${trip.route?.routeName}: ${reason || 'Traffic / roadblock diversion'}`,
      type: 'deviation',
      metadata: { tripId: trip._id, busId: trip.bus._id, reason },
    });

    return res.status(201).json({
      success: true,
      message: 'Route deviation report submitted to transport admin.',
      data: record,
    });
  } catch (err) {
    return next(err);
  }
};
