const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Attendance = require('../models/Attendance');
const JourneyRecord = require('../models/JourneyRecord');
const BreakdownReport = require('../models/BreakdownReport');
const EmergencyAlert = require('../models/EmergencyAlert');
const Complaint = require('../models/Complaint');
const { detectUnauthorizedAssignments } = require('../services/assignmentAuditService');

exports.getOverview = async (_req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const [
      totalStudents,
      totalDrivers,
      totalBuses,
      totalRoutes,
      activeTripsCount,
      todayAttendanceCount,
      incompleteJourneysCount,
      activeSOSCount,
      openBreakdownsCount,
      openComplaintsCount,
      buses,
      assignmentIssues,
      attendanceByDay,
    ] = await Promise.all([
      Student.countDocuments(),
      Driver.countDocuments(),
      Bus.countDocuments(),
      Route.countDocuments(),
      Trip.countDocuments({ status: 'active' }),
      Attendance.countDocuments({ date: today, status: 'verified' }),
      JourneyRecord.countDocuments({
        $or: [{ isIncompleteAlert: true }, { stage: { $in: ['Boarding Verified', 'Onboard'] } }],
      }),
      EmergencyAlert.countDocuments({ status: 'active' }),
      BreakdownReport.countDocuments({ status: { $ne: 'resolved' } }),
      Complaint.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Bus.find().populate('assignedRoute', 'routeCode routeName'),
      detectUnauthorizedAssignments(),
      Attendance.aggregate([
        { $match: { status: 'verified' } },
        {
          $group: {
            _id: { date: '$date', scanType: '$scanType' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),
    ]);

    const totalCapacity = buses.reduce((acc, b) => acc + (b.capacity || 0), 0);
    const totalOccupied = buses.reduce((acc, b) => acc + (b.currentOccupancy || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          totalStudents,
          totalDrivers,
          totalBuses,
          totalRoutes,
          activeTripsCount,
          todayAttendanceCount,
          incompleteJourneysCount,
          activeSOSCount,
          openBreakdownsCount,
          openComplaintsCount,
          unauthorizedIssuesCount: assignmentIssues.length,
        },
        occupancy: {
          totalCapacity,
          totalOccupied,
          occupancyPercent: totalCapacity ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
          buses: buses.map((b) => ({
            _id: b._id,
            busCode: b.busCode,
            busNumber: b.busNumber,
            routeName: b.assignedRoute?.routeName || 'Unassigned',
            capacity: b.capacity,
            currentOccupancy: b.currentOccupancy,
            status: b.status,
          })),
        },
        assignmentIssues,
        attendanceByDay,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.auditAssignments = async (_req, res, next) => {
  try {
    const issues = await detectUnauthorizedAssignments();
    return res.status(200).json({
      success: true,
      count: issues.length,
      data: issues,
    });
  } catch (err) {
    return next(err);
  }
};

exports.generateReports = async (req, res, next) => {
  try {
    const { date, tripType } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (tripType) filter.tripType = tripType;

    const [attendance, journeys, trips] = await Promise.all([
      Attendance.find(filter)
        .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
        .populate('bus', 'busNumber busCode')
        .sort({ verifiedAt: -1 }),
      JourneyRecord.find(filter)
        .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
        .populate('bus', 'busNumber busCode')
        .sort({ updatedAt: -1 }),
      Trip.find({
        ...(date && { scheduledDate: date }),
        ...(tripType && { tripType }),
      })
        .populate('bus', 'busNumber busCode capacity')
        .populate('route', 'routeCode routeName')
        .sort({ scheduledDate: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      generatedAt: new Date().toISOString(),
      data: {
        summary: {
          totalVerifiedScans: attendance.filter((a) => a.status === 'verified').length,
          totalRejectedScans: attendance.filter((a) => a.status === 'rejected').length,
          completedJourneys: journeys.filter((j) => j.stage === 'Journey Completed').length,
          incompleteJourneys: journeys.filter((j) => j.isIncompleteAlert).length,
          totalTrips: trips.length,
        },
        attendance,
        journeys,
        trips,
      },
    });
  } catch (err) {
    return next(err);
  }
};
