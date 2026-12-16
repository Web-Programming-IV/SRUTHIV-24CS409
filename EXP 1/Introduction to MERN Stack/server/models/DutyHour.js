const mongoose = require('mongoose');

const dutyHourSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
      index: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
    },
    dutyStartTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dutyEndTime: {
      type: Date,
      default: null,
    },
    totalWorkingHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    tripDurationMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
      index: true,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'DutyHours',
  }
);

module.exports = mongoose.model('DutyHour', dutyHourSchema);
