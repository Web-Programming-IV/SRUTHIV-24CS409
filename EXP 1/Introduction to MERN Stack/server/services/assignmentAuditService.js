const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const Student = require('../models/Student');
const Trip = require('../models/Trip');

/**
 * Audits bus, driver, student, and active trip records to detect unauthorized or conflicting assignments.
 */
async function detectUnauthorizedAssignments() {
  const issues = [];

  const [buses, drivers, students, activeTrips] = await Promise.all([
    Bus.find().populate({ path: 'assignedDriver', populate: { path: 'user', select: 'name email' } }).populate('assignedRoute'),
    Driver.find().populate('user', 'name email isActive').populate('assignedBus'),
    Student.find({ assignedBus: { $ne: null } }).populate('user', 'name').populate('assignedBus').populate('assignedRoute'),
    Trip.find({ status: 'active' }).populate('bus').populate({ path: 'driver', populate: { path: 'user', select: 'name' } }),
  ]);

  // 1. Check driver assigned to multiple buses or mismatch between Bus.assignedDriver and Driver.assignedBus
  const driverBusMap = new Map();
  for (const bus of buses) {
    if (bus.assignedDriver) {
      const dId = String(bus.assignedDriver._id);
      if (!driverBusMap.has(dId)) driverBusMap.set(dId, []);
      driverBusMap.get(dId).push(bus);

      if (bus.assignedDriver.assignedBus && String(bus.assignedDriver.assignedBus) !== String(bus._id)) {
        issues.push({
          severity: 'high',
          type: 'ASSIGNMENT_MISMATCH',
          message: `Bus ${bus.busNumber} references driver ${bus.assignedDriver.user?.name || dId}, whose profile points to a different bus.`,
          busId: bus._id,
          driverId: bus.assignedDriver._id,
        });
      }

      if (bus.assignedDriver.status === 'suspended') {
        issues.push({
          severity: 'critical',
          type: 'SUSPENDED_DRIVER_ASSIGNED',
          message: `Suspended driver ${bus.assignedDriver.user?.name || dId} is assigned to active bus ${bus.busNumber}.`,
          busId: bus._id,
          driverId: bus.assignedDriver._id,
        });
      }
    }
  }

  for (const [dId, assignedBuses] of driverBusMap.entries()) {
    if (assignedBuses.length > 1) {
      issues.push({
        severity: 'high',
        type: 'DUPLICATE_DRIVER_ASSIGNMENT',
        message: `Driver ${assignedBuses[0].assignedDriver?.user?.name || dId} is assigned to multiple buses: ${assignedBuses.map((b) => b.busNumber).join(', ')}.`,
        driverId: dId,
      });
    }
  }

  // 2. Check driver records pointing to a bus that does not point back
  for (const driver of drivers) {
    if (driver.assignedBus && String(driver.assignedBus.assignedDriver || '') !== String(driver._id)) {
      issues.push({
        severity: 'medium',
        type: 'ORPHAN_DRIVER_BUS_LINK',
        message: `Driver ${driver.user?.name || driver.employeeId} points to Bus ${driver.assignedBus.busNumber}, which is not reciprocated.`,
        driverId: driver._id,
        busId: driver.assignedBus._id,
      });
    }
  }

  // 3. Check students whose assignedRoute differs from their assignedBus's assignedRoute
  for (const student of students) {
    if (
      student.assignedBus &&
      student.assignedBus.assignedRoute &&
      student.assignedRoute &&
      String(student.assignedBus.assignedRoute) !== String(student.assignedRoute._id)
    ) {
      issues.push({
        severity: 'medium',
        type: 'STUDENT_ROUTE_BUS_MISMATCH',
        message: `Student ${student.rollNumber} (${student.user?.name}) is assigned to Route ${student.assignedRoute.routeCode}, while Bus ${student.assignedBus.busNumber} runs a different route.`,
        studentId: student._id,
        busId: student.assignedBus._id,
      });
    }
  }

  // 4. Check active trips running with unauthorized driver or inactive/maintenance bus
  for (const trip of activeTrips) {
    if (trip.bus && String(trip.bus.assignedDriver || '') !== String(trip.driver?._id || '')) {
      issues.push({
        severity: 'critical',
        type: 'UNAUTHORIZED_ACTIVE_TRIP',
        message: `Active trip ${trip.tripCode} on Bus ${trip.bus.busNumber} is operated by unauthorized driver ${trip.driver?.user?.name || 'Unknown'}.`,
        tripId: trip._id,
        busId: trip.bus._id,
      });
    }
  }

  return issues;
}

module.exports = { detectUnauthorizedAssignments };
