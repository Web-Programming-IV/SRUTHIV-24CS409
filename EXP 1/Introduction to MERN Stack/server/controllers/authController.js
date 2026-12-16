const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const Student = require('../models/Student');
const Driver = require('../models/Driver');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: user.role,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };
}

/**
 * POST /api/auth/register
 * Registers a Student or Driver user along with their role profile.
 */
exports.register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      username,
      password,
      role = 'student',
      phone,
      rollNumber,
      department,
      year,
      guardianPhone,
      boardingStop,
      employeeId,
      licenseNumber,
      experienceYears,
    } = req.body;

    if (!['student', 'driver'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Self-registration is permitted only for Student or Driver accounts.',
      });
    }

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or username already exists.',
      });
    }

    if (role === 'student') {
      if (!rollNumber || !department) {
        return res.status(422).json({
          success: false,
          message: 'Roll number and department are required for student registration.',
        });
      }
      const dupRoll = await Student.findOne({ rollNumber: rollNumber.toUpperCase() });
      if (dupRoll) {
        return res.status(409).json({
          success: false,
          message: 'A student with this roll number is already registered.',
        });
      }
    }

    if (role === 'driver') {
      if (!employeeId || !licenseNumber) {
        return res.status(422).json({
          success: false,
          message: 'Employee ID and driving license number are required for driver registration.',
        });
      }
      const dupDriver = await Driver.findOne({
        $or: [
          { employeeId: employeeId.toUpperCase() },
          { licenseNumber: licenseNumber.toUpperCase() },
        ],
      });
      if (dupDriver) {
        return res.status(409).json({
          success: false,
          message: 'A driver with this employee ID or license number already exists.',
        });
      }
    }

    const user = await User.create({
      name,
      email,
      username,
      passwordHash: password,
      role,
      phone,
    });

    let profile = null;
    if (role === 'student') {
      profile = await Student.create({
        user: user._id,
        rollNumber,
        department,
        year: year || 1,
        phone,
        guardianPhone: guardianPhone || '',
        boardingStop: boardingStop || 'Main Gate',
      });
    } else if (role === 'driver') {
      profile = await Driver.create({
        user: user._id,
        employeeId,
        licenseNumber,
        phone,
        experienceYears: experienceYears || 1,
      });
    }

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully.`,
      token,
      user: sanitizeUser(user),
      profile,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/login
 * Authenticates via email or username + password.
 */
exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const lookup = (identifier || '').trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: lookup }, { username: lookup }],
    }).select('+passwordHash');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/username or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact transport admin.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    let profile = null;
    if (user.role === 'student') {
      profile = await Student.findOne({ user: user._id })
        .populate('assignedBus')
        .populate('assignedRoute');
    } else if (user.role === 'driver') {
      profile = await Driver.findOne({ user: user._id }).populate({
        path: 'assignedBus',
        populate: { path: 'assignedRoute' },
      });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
      profile,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res, next) => {
  try {
    let profile = null;
    if (req.user.role === 'student') {
      profile = await Student.findOne({ user: req.user._id })
        .populate({
          path: 'assignedBus',
          populate: { path: 'assignedDriver', populate: { path: 'user', select: 'name phone email' } },
        })
        .populate('assignedRoute');
    } else if (req.user.role === 'driver') {
      profile = await Driver.findOne({ user: req.user._id }).populate({
        path: 'assignedBus',
        populate: { path: 'assignedRoute' },
      });
    }

    return res.status(200).json({
      success: true,
      user: req.user,
      profile,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email address.',
      });
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetToken = hashed;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password reset token generated (valid for 15 minutes).',
      // Returned in dev/demo mode so mini-project reviewers can test reset flow without SMTP
      resetToken: config.nodeEnv !== 'production' ? rawToken : undefined,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetToken: hashed,
      resetTokenExpires: { $gt: new Date() },
    }).select('+passwordHash +resetToken +resetTokenExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token.',
      });
    }

    user.passwordHash = newPassword;
    user.resetToken = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. You may now log in.',
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/logout
 */
exports.logout = async (_req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};
