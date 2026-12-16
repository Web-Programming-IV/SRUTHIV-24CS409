const mongoose = require('mongoose');

const checkItemSchema = new mongoose.Schema(
  {
    ok: { type: Boolean, required: true, default: true },
    notes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const vehicleInspectionSchema = new mongoose.Schema(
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
    checklist: {
      brakes: { type: checkItemSchema, required: true },
      tyres: { type: checkItemSchema, required: true },
      lights: { type: checkItemSchema, required: true },
      mirrors: { type: checkItemSchema, required: true },
      fuel: { type: checkItemSchema, required: true },
      firstAidKit: { type: checkItemSchema, required: true },
      emergencyEquipment: { type: checkItemSchema, required: true },
    },
    overallStatus: {
      type: String,
      enum: ['passed', 'needs_attention', 'failed'],
      required: true,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    inspectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'VehicleInspections',
  }
);

module.exports = mongoose.model('VehicleInspection', vehicleInspectionSchema);
