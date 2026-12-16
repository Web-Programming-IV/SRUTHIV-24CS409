const mongoose = require('mongoose');

const driverHandoverSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
      index: true,
    },
    outgoingDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    incomingDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    vehicleCondition: {
      type: String,
      enum: ['good', 'minor_issues', 'needs_service'],
      default: 'good',
    },
    fuelLevel: {
      type: String,
      default: '75%',
      trim: true,
    },
    odometerReading: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    handoverTime: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'flagged'],
      default: 'pending',
      index: true,
    },
    verifiedByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'DriverHandovers',
  }
);

module.exports = mongoose.model('DriverHandover', driverHandoverSchema);
