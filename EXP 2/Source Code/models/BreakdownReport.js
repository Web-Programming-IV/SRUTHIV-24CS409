const mongoose = require('mongoose');

const breakdownReportSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
      index: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
    },
    description: {
      type: String,
      required: [true, 'Breakdown description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'high',
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      address: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['reported', 'acknowledged', 'resolved'],
      default: 'reported',
      index: true,
    },
    adminNotes: {
      type: String,
      default: '',
    },
    reportedAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'BreakdownReports',
  }
);

module.exports = mongoose.model('BreakdownReport', breakdownReportSchema);
