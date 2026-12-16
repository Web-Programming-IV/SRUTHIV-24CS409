const crypto = require('crypto');
const User = require('../models/User');
const Student = require('../models/Student');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Attendance = require('../models/Attendance');
const JourneyRecord = require('../models/JourneyRecord');
const { generateSignedQrPayload, generateQrDataUrl } = require('../services/qrService');

exports.getAllStudents = async (req, res, next) => {
  try {
    const { busId, routeId, search } = req.query;
    const filter = {};
    if (busId) filter.assignedBus = busId;
    if (routeId) filter.assignedRoute = routeId;

    let students = await Student.find(filter)
      .populate('user', 'name email username phone isActive')
      .populate('assignedBus', 'busNumber busCode capacity currentOccupancy status')
      .populate('assignedRoute', 'routeCode routeName origin destination')
      .sort({ createdAt: -1 });

    if (search) {
      const q = search.toLowerCase();
      students = students.filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(q) ||
          (s.user?.name || '').toLowerCase().includes(q) ||
          (s.department || '').toLowerCase().includes(q)
      );
    }

    return res.status(200).json({ success: true, count: students.length, data: students });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email username phone isActive')
      .populate('assignedBus')
      .populate('assignedRoute');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    return res.status(200).json({ success: true, data: student });
  } catch (err) {
    return next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const {
      name,
      email,
      username,
      password,
      phone,
      rollNumber,
      department,
      year,
      guardianPhone,
      assignedBus,
      assignedRoute,
      boardingStop,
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
      role: 'student',
      phone,
    });

    const student = await Student.create({
      user: user._id,
      rollNumber,
      department,
      year: year || 1,
      phone,
      guardianPhone: guardianPhone || '',
      assignedBus: assignedBus || null,
      assignedRoute: assignedRoute || null,
      boardingStop: boardingStop || 'Main Gate',
    });

    const populated = await Student.findById(student._id)
      .populate('user', 'name email username phone')
      .populate('assignedBus', 'busNumber busCode')
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const {
      name,
      phone,
      rollNumber,
      department,
      year,
      guardianPhone,
      assignedBus,
      assignedRoute,
      boardingStop,
      status,
    } = req.body;

    if (name || phone) {
      await User.findByIdAndUpdate(student.user, {
        ...(name && { name }),
        ...(phone && { phone }),
      });
    }

    if (rollNumber !== undefined) student.rollNumber = rollNumber;
    if (department !== undefined) student.department = department;
    if (year !== undefined) student.year = year;
    if (phone !== undefined) student.phone = phone;
    if (guardianPhone !== undefined) student.guardianPhone = guardianPhone;
    if (assignedBus !== undefined) student.assignedBus = assignedBus || null;
    if (assignedRoute !== undefined) student.assignedRoute = assignedRoute || null;
    if (boardingStop !== undefined) student.boardingStop = boardingStop;
    if (status !== undefined) student.status = status;

    await student.save();

    const updated = await Student.findById(student._id)
      .populate('user', 'name email username phone')
      .populate('assignedBus', 'busNumber busCode capacity')
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.assignBusAndRoute = async (req, res, next) => {
  try {
    const { busId, routeId, boardingStop } = req.body;
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    if (busId) {
      const bus = await Bus.findById(busId);
      if (!bus) return res.status(404).json({ success: false, message: 'Assigned bus not found.' });
      student.assignedBus = bus._id;
      if (!routeId && bus.assignedRoute) {
        student.assignedRoute = bus.assignedRoute;
      }
    } else if (busId === null) {
      student.assignedBus = null;
    }

    if (routeId) {
      const route = await Route.findById(routeId);
      if (!route) return res.status(404).json({ success: false, message: 'Assigned route not found.' });
      student.assignedRoute = route._id;
    }

    if (boardingStop) student.boardingStop = boardingStop;

    await student.save();

    const populated = await Student.findById(student._id)
      .populate('user', 'name email username phone')
      .populate('assignedBus', 'busNumber busCode capacity')
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(200).json({
      success: true,
      message: 'Student bus and route assignment updated.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    await User.findByIdAndDelete(student.user);
    await Student.findByIdAndDelete(student._id);
    return res.status(200).json({ success: true, message: 'Student deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/students/me/dashboard
 * Returns full student dashboard payload: profile, bus, driver, route, today's trip, journeys, and attendance history.
 */
exports.getMyDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id })
      .populate('user', 'name email username phone')
      .populate({
        path: 'assignedBus',
        populate: {
          path: 'assignedDriver',
          populate: { path: 'user', select: 'name phone email' },
        },
      })
      .populate('assignedRoute');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    let todaysTrips = [];
    if (student.assignedBus) {
      todaysTrips = await Trip.find({
        bus: student.assignedBus._id,
        scheduledDate: today,
      })
        .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
        .populate('route', 'routeCode routeName')
        .sort({ tripType: 1 });
    }

    const [journeys, attendanceHistory] = await Promise.all([
      JourneyRecord.find({ student: student._id })
        .populate('bus', 'busNumber busCode')
        .populate('route', 'routeCode routeName')
        .populate('trip', 'tripCode tripType status scheduledDate')
        .sort({ createdAt: -1 })
        .limit(20),
      Attendance.find({ student: student._id })
        .populate('bus', 'busNumber busCode')
        .populate('trip', 'tripCode tripType scheduledDate')
        .sort({ verifiedAt: -1 })
        .limit(30),
    ]);

    const todayJourneys = journeys.filter((j) => j.date === today);
    const morningJourney = todayJourneys.find((j) => j.tripType === 'morning') || null;
    const eveningJourney = todayJourneys.find((j) => j.tripType === 'evening') || null;

    return res.status(200).json({
      success: true,
      data: {
        student,
        todaysTrips,
        morningJourney,
        eveningJourney,
        journeys,
        attendanceHistory,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/students/me/qr
 * Generates a fresh signed QR token + QR PNG data URL without PII.
 */
exports.getMyQrCode = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const tokenString = generateSignedQrPayload(student);
    const qrDataUrl = await generateQrDataUrl(tokenString);

    return res.status(200).json({
      success: true,
      data: {
        qrToken: tokenString,
        qrDataUrl,
        qrVersion: student.qrVersion,
        expiresInMinutes: 30,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/students/me/qr/rotate
 * Invalidates old QR tokens by rotating qrTokenId & incrementing qrVersion.
 */
exports.rotateMyQrCode = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    student.qrTokenId = crypto.randomBytes(16).toString('hex');
    student.qrVersion = (student.qrVersion || 1) + 1;
    await student.save();

    const tokenString = generateSignedQrPayload(student);
    const qrDataUrl = await generateQrDataUrl(tokenString);

    return res.status(200).json({
      success: true,
      message: 'QR credential rotated securely.',
      data: {
        qrToken: tokenString,
        qrDataUrl,
        qrVersion: student.qrVersion,
      },
    });
  } catch (err) {
    return next(err);
  }
};
