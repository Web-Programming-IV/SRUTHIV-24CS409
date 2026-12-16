const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    busCode: {
      type: String,
      required: [true, 'Bus code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Bus model is required'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Seat capacity is required'],
      min: [5, 'Capacity must be at least 5'],
      max: [120, 'Capacity cannot exceed 120'],
    },
    assignedDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
      index: true,
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'maintenance', 'breakdown', 'inactive'],
      default: 'active',
      index: true,
    },
    currentOccupancy: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastKnownLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      speed: { type: Number, default: 0 },
      updatedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
    collection: 'Buses',
  }
);

module.exports = mongoose.model('Bus', busSchema);
