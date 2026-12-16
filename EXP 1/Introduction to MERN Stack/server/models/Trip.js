const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    tripCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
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
      index: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
      index: true,
    },
    tripType: {
      type: String,
      enum: ['morning', 'evening'],
      required: true,
      index: true,
    },
    scheduledDate: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    scheduledStartTime: {
      type: String, // HH:mm
      default: '07:30',
    },
    attendanceWindowStart: {
      type: Date,
      required: true,
    },
    attendanceWindowEnd: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    verifiedBoardedCount: { type: Number, default: 0, min: 0 },
    currentOnboardCount: { type: Number, default: 0, min: 0 },
    totalExitedCount: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'Trips',
  }
);

tripSchema.index({ bus: 1, status: 1 });
tripSchema.index({ driver: 1, status: 1 });

module.exports = mongoose.model('Trip', tripSchema);
