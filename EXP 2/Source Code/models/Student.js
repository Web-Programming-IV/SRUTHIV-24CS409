const mongoose = require('mongoose');
const crypto = require('crypto');

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    year: {
      type: Number,
      min: 1,
      max: 6,
      default: 1,
    },
    phone: {
      type: String,
      required: [true, 'Student phone number is required'],
      trim: true,
    },
    guardianPhone: {
      type: String,
      trim: true,
    },
    assignedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null,
      index: true,
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
      index: true,
    },
    boardingStop: {
      type: String,
      trim: true,
      default: 'Main Gate',
    },
    // Non-guessable opaque token ID embedded in QR payloads (never PII)
    qrTokenId: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(16).toString('hex'),
    },
    qrVersion: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'graduated'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    collection: 'Students',
  }
);

module.exports = mongoose.model('Student', studentSchema);
