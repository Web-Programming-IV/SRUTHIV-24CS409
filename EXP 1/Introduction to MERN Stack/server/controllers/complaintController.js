const Complaint = require('../models/Complaint');
const Student = require('../models/Student');
const { createNotification } = require('../services/notificationService');

exports.createComplaint = async (req, res, next) => {
  try {
    const { busId, category, subject, description, priority } = req.body;
    let studentId = null;
    let resolvedBusId = busId || null;

    if (req.user.role === 'student') {
      const stu = await Student.findOne({ user: req.user._id });
      if (stu) {
        studentId = stu._id;
        if (!resolvedBusId) resolvedBusId = stu.assignedBus;
      }
    }

    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      role: req.user.role,
      student: studentId,
      bus: resolvedBusId,
      category: category || 'other',
      subject,
      description,
      priority: priority || 'medium',
    });

    await createNotification({
      targetRole: 'admin',
      title: `New ${req.user.role} complaint: ${subject}`,
      message: description.slice(0, 140),
      type: 'warning',
      metadata: { complaintId: complaint._id },
    });

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      data: complaint,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getComplaints = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== 'admin') {
      filter.submittedBy = req.user._id;
    }

    const complaints = await Complaint.find(filter)
      .populate('submittedBy', 'name email role')
      .populate('bus', 'busNumber busCode')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: complaints.length, data: complaints });
  } catch (err) {
    return next(err);
  }
};

exports.updateComplaint = async (req, res, next) => {
  try {
    const { status, adminResponse } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (status) complaint.status = status;
    if (adminResponse !== undefined) complaint.adminResponse = adminResponse;
    if (status === 'resolved' || status === 'closed') {
      complaint.resolvedAt = new Date();
    }

    await complaint.save();

    await createNotification({
      recipient: complaint.submittedBy,
      title: `Complaint Updated: ${complaint.subject}`,
      message: `Status: ${complaint.status}${adminResponse ? ` — ${adminResponse}` : ''}`,
      type: 'info',
      metadata: { complaintId: complaint._id },
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint updated successfully.',
      data: complaint,
    });
  } catch (err) {
    return next(err);
  }
};
