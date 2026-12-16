const mongoose = require('mongoose');

const JOURNEY_STAGES = [
  'Not Boarded',
  'Boarding Verified',
  'Onboard',
  'Exit Verified',
  'Journey Completed',
];

const journeyRecordSchema = new mongoose.Schema(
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
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    tripType: {
      type: String,
      enum: ['morning', 'evening'],
      required: true,
    },
    stage: {
      type: String,
      enum: JOURNEY_STAGES,
      default: 'Not Boarded',
      index: true,
    },
    boardingTime: { type: Date, default: null },
    onboardTime: { type: Date, default: null },
    exitTime: { type: Date, default: null },
    completionTime: { type: Date, default: null },
    isIncompleteAlert: {
      type: Boolean,
      default: false,
      index: true,
    },
    alertReason: {
      type: String,
      default: '',
    },
    flags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'JourneyRecords',
  }
);

journeyRecordSchema.index({ student: 1, trip: 1 }, { unique: true });

module.exports = mongoose.model('JourneyRecord', journeyRecordSchema);
module.exports.JOURNEY_STAGES = JOURNEY_STAGES;
