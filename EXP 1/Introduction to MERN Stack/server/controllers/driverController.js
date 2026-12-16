const User = require('../models/User');
const Driver = require('../models/Driver');
const Student = require('../models/Student');
const Trip = require('../models/Trip');
const JourneyRecord = require('../models/JourneyRecord');
const DutyHour = require('../models/DutyHour');

exports.getAllDrivers = async (_req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate('user', 'name email username phone isActive')
      .populate({
        path: 'assignedBus',
        populate: { path: 'assignedRoute', select: 'routeCode routeName' },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: drivers.length, data: drivers });
  } catch (err) {
    return next(err);
  }
};

exports.getDriverById = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id)
      .populate('user', 'name email username phone isActive')
      .populate('assignedBus');
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    return res.status(200).json({ success: true, data: driver });
  } catch (err) {
    return next(err);
  }
};

exports.createDriver = async (req, res, next) => {
  try {
    const {
      name,
      email,
      username,
      password,
      phone,
      employeeId,
      licenseNumber,
      experienceYears,
    } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email or username already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      username,
      passwordHash: password,
      role: 'driver',
      phone,
    });

    const driver = await Driver.create({
      user: user._id,
      employeeId,
      licenseNumber,
      phone,
      experienceYears: experienceYears || 2,
    });

    const populated = await Driver.findById(driver._id).populate(
      'user',
      'name email username phone'
    );

    return res.status(201).json({
      success: true,
      message: 'Driver registered successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }

    const { name, phone, employeeId, licenseNumber, experienceYears, status } = req.body;

    if (name || phone) {
      await User.findByIdAndUpdate(driver.user, {
        ...(name && { name }),
        ...(phone && { phone }),
      });
    }

    if (employeeId !== undefined) driver.employeeId = employeeId;
    if (licenseNumber !== undefined) driver.licenseNumber = licenseNumber;
    if (phone !== undefined) driver.phone = phone;
    if (experienceYears !== undefined) driver.experienceYears = experienceYears;
    if (status !== undefined) driver.status = status;

    await driver.save();

    const updated = await Driver.findById(driver._id)
      .populate('user', 'name email username phone')
      .populate('assignedBus', 'busNumber busCode');

    return res.status(200).json({
      success: true,
      message: 'Driver updated successfully.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.deleteDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    await User.findByIdAndDelete(driver.user);
    await Driver.findByIdAndDelete(driver._id);
    return res.status(200).json({ success: true, message: 'Driver deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/drivers/me/dashboard
 */
exports.getMyDashboard = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id })
      .populate('user', 'name email username phone avatarUrl')
      .populate({
        path: 'assignedBus',
        populate: { path: 'assignedRoute' },
      });

    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found.' });
    }

    const trips = await Trip.find({ driver: driver._id })
      .populate('bus', 'busNumber busCode capacity currentOccupancy lastKnownLocation')
      .populate('route')
      .sort({ scheduledDate: -1, createdAt: -1 })
      .limit(25);

    const activeTrip = trips.find((t) => t.status === 'active') || null;

    let passengers = [];
    let journeys = [];
    if (driver.assignedBus) {
      passengers = await Student.find({ assignedBus: driver.assignedBus._id })
        .populate('user', 'name email phone')
        .populate('assignedRoute', 'routeCode routeName')
        .sort({ rollNumber: 1 });
    }

    if (activeTrip) {
      journeys = await JourneyRecord.find({ trip: activeTrip._id }).populate({
        path: 'student',
        populate: { path: 'user', select: 'name' },
      });
    }

    const dutyHours = await DutyHour.find({ driver: driver._id })
      .populate('bus', 'busNumber busCode')
      .populate('trip', 'tripCode tripType')
      .sort({ dutyStartTime: -1 })
      .limit(15);

    return res.status(200).json({
      success: true,
      data: {
        driver,
        assignedBus: driver.assignedBus,
        assignedRoute: driver.assignedBus?.assignedRoute || null,
        activeTrip,
        trips,
        passengers,
        journeys,
        dutyHours,
      },
    });
  } catch (err) {
    return next(err);
  }
};
