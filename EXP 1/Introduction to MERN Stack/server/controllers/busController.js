const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const Route = require('../models/Route');

exports.getAllBuses = async (_req, res, next) => {
  try {
    const buses = await Bus.find()
      .populate({
        path: 'assignedDriver',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('assignedRoute', 'routeCode routeName origin destination stops')
      .sort({ busCode: 1 });

    return res.status(200).json({ success: true, count: buses.length, data: buses });
  } catch (err) {
    return next(err);
  }
};

exports.getBusById = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id)
      .populate({
        path: 'assignedDriver',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('assignedRoute');

    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });
    return res.status(200).json({ success: true, data: bus });
  } catch (err) {
    return next(err);
  }
};

exports.createBus = async (req, res, next) => {
  try {
    const { busNumber, busCode, model, capacity, assignedDriver, assignedRoute, status } = req.body;

    const bus = await Bus.create({
      busNumber,
      busCode,
      model,
      capacity,
      assignedDriver: assignedDriver || null,
      assignedRoute: assignedRoute || null,
      status: status || 'active',
    });

    if (assignedDriver) {
      await Driver.findByIdAndUpdate(assignedDriver, { assignedBus: bus._id });
    }

    const populated = await Bus.findById(bus._id)
      .populate({ path: 'assignedDriver', populate: { path: 'user', select: 'name' } })
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(201).json({
      success: true,
      message: 'Bus added successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    const { busNumber, busCode, model, capacity, status } = req.body;
    if (busNumber !== undefined) bus.busNumber = busNumber;
    if (busCode !== undefined) bus.busCode = busCode;
    if (model !== undefined) bus.model = model;
    if (capacity !== undefined) bus.capacity = capacity;
    if (status !== undefined) bus.status = status;

    await bus.save();
    return res.status(200).json({ success: true, message: 'Bus updated successfully.', data: bus });
  } catch (err) {
    return next(err);
  }
};

exports.assignDriver = async (req, res, next) => {
  try {
    const { driverId } = req.body;
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    // Clear previous driver's assignedBus reference
    if (bus.assignedDriver) {
      await Driver.findByIdAndUpdate(bus.assignedDriver, { assignedBus: null });
    }

    if (!driverId) {
      bus.assignedDriver = null;
      await bus.save();
      return res.status(200).json({ success: true, message: 'Driver unassigned from bus.', data: bus });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found.' });
    if (driver.status === 'suspended') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign a suspended driver to a bus.',
      });
    }

    // Prevent silent duplicate assignment to another bus
    if (driver.assignedBus && String(driver.assignedBus) !== String(bus._id)) {
      await Bus.findByIdAndUpdate(driver.assignedBus, { assignedDriver: null });
    }

    bus.assignedDriver = driver._id;
    driver.assignedBus = bus._id;

    await Promise.all([bus.save(), driver.save()]);

    const populated = await Bus.findById(bus._id)
      .populate({ path: 'assignedDriver', populate: { path: 'user', select: 'name email phone' } })
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(200).json({
      success: true,
      message: 'Driver assigned to bus successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.assignRoute = async (req, res, next) => {
  try {
    const { routeId } = req.body;
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    if (routeId) {
      const route = await Route.findById(routeId);
      if (!route) return res.status(404).json({ success: false, message: 'Route not found.' });
      bus.assignedRoute = route._id;
    } else {
      bus.assignedRoute = null;
    }

    await bus.save();
    const populated = await Bus.findById(bus._id)
      .populate({ path: 'assignedDriver', populate: { path: 'user', select: 'name' } })
      .populate('assignedRoute', 'routeCode routeName');

    return res.status(200).json({
      success: true,
      message: 'Route assigned to bus successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

exports.deleteBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });

    if (bus.assignedDriver) {
      await Driver.findByIdAndUpdate(bus.assignedDriver, { assignedBus: null });
    }
    await Bus.findByIdAndDelete(bus._id);
    return res.status(200).json({ success: true, message: 'Bus deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};
