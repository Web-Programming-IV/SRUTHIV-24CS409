const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
    },
    tripType: {
      type: String,
      enum: ['morning', 'evening'],
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    scanType: {
      type: String,
      enum: ['boarding', 'exit'],
      required: true,
    },
    status: {
      type: String,
      enum: ['verified', 'rejected'],
      required: true,
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: Date.now,
    },
    qrTokenUsed: {
      type: String,
      default: '',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
  },
  {
    timestamps: true,
    collection: 'Attendance',
  }
);

attendanceSchema.index({ student: 1, trip: 1, scanType: 1, status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
