const Route = require('../models/Route');

exports.getAllRoutes = async (_req, res, next) => {
  try {
    const routes = await Route.find().sort({ routeCode: 1 });
    return res.status(200).json({ success: true, count: routes.length, data: routes });
  } catch (err) {
    return next(err);
  }
};

exports.getRouteById = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: 'Route not found.' });
    return res.status(200).json({ success: true, data: route });
  } catch (err) {
    return next(err);
  }
};

exports.createRoute = async (req, res, next) => {
  try {
    const {
      routeCode,
      routeName,
      origin,
      destination,
      stops,
      pathCoordinates,
      distanceKm,
      morningStartTime,
      eveningStartTime,
    } = req.body;

    const computedPath =
      Array.isArray(pathCoordinates) && pathCoordinates.length >= 2
        ? pathCoordinates
        : (stops || []).map((s) => [Number(s.lat), Number(s.lng)]);

    const route = await Route.create({
      routeCode,
      routeName,
      origin,
      destination,
      stops,
      pathCoordinates: computedPath,
      distanceKm: distanceKm || 12,
      morningStartTime: morningStartTime || '07:30',
      eveningStartTime: eveningStartTime || '16:30',
    });

    return res.status(201).json({
      success: true,
      message: 'Route created successfully.',
      data: route,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateRoute = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: 'Route not found.' });

    const updatable = [
      'routeCode',
      'routeName',
      'origin',
      'destination',
      'stops',
      'pathCoordinates',
      'distanceKm',
      'morningStartTime',
      'eveningStartTime',
      'isActive',
    ];
    for (const key of updatable) {
      if (req.body[key] !== undefined) route[key] = req.body[key];
    }

    if (req.body.stops && !req.body.pathCoordinates) {
      route.pathCoordinates = req.body.stops.map((s) => [Number(s.lat), Number(s.lng)]);
    }

    await route.save();
    return res.status(200).json({
      success: true,
      message: 'Route updated successfully.',
      data: route,
    });
  } catch (err) {
    return next(err);
  }
};

exports.deleteRoute = async (req, res, next) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: 'Route not found.' });
    return res.status(200).json({ success: true, message: 'Route deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};
