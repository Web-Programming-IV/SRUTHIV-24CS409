const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    order: { type: Number, required: true },
    estimatedTime: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    routeCode: {
      type: String,
      required: [true, 'Route code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    routeName: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true,
    },
    origin: {
      type: String,
      required: [true, 'Origin is required'],
      trim: true,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
    },
    stops: {
      type: [stopSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length >= 2,
        message: 'A route must have at least 2 stops',
      },
    },
    pathCoordinates: {
      type: [[Number]], // [lat, lng] pairs for Leaflet polyline & deviation checks
      default: [],
    },
    distanceKm: {
      type: Number,
      min: 0.5,
      default: 10,
    },
    morningStartTime: {
      type: String,
      default: '07:30',
    },
    eveningStartTime: {
      type: String,
      default: '16:30',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'Routes',
  }
);

module.exports = mongoose.model('Route', routeSchema);
