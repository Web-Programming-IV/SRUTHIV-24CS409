const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'Driving license number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    licenseExpiry: {
      type: Date,
      default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 3),
    },
    phone: {
      type: String,
      required: [true, 'Driver phone number is required'],
      trim: true,
    },
    experienceYears: {
      type: Number,
      min: 0,
      default: 2,
    },
    assignedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['available', 'on_duty', 'off_duty', 'suspended'],
      default: 'available',
      index: true,
    },
    totalDutyHours: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'Drivers',
  }
);

module.exports = mongoose.model('Driver', driverSchema);
