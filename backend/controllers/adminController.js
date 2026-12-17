const Hospital = require('../models/Hospital');
const User = require('../models/User');
const WasteRequest = require('../models/WasteRequest');
const AuditLog = require('../models/AuditLog');
const { sendAccountApprovalEmail } = require('../services/emailService');

async function logAudit(req, action, targetType, targetId, details) {
  try {
    await AuditLog.create({
      action,
      actorId: req.user?._id,
      actorName: req.user ? `${req.user.firstName} ${req.user.lastName}`.trim() : 'System',
      actorRole: req.user?.userType,
      targetType,
      targetId: targetId ? String(targetId) : undefined,
      details,
    });
  } catch (err) {
    console.warn('Audit log write failed:', err.message);
  }
}

// ================= SUPER ADMIN =================

exports.getHospitals = async (req, res) => {
  try {
    const hospitals = await Hospital.find().sort({ createdAt: -1 });
    res.json({ success: true, hospitals });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createHospital = async (req, res) => {
  try {
    const { name, code, address } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Hospital name and code are required' });
    }
    const hospital = await Hospital.create({
      name,
      code,
      address: address || '',
      createdBy: req.user._id,
    });
    await logAudit(req, 'CREATE_HOSPITAL', 'Hospital', hospital._id, `Created hospital ${hospital.name} (${hospital.code})`);
    res.status(201).json({ success: true, hospital });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.toggleHospitalStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or suspended' });
    }
    const hospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }
    await logAudit(req, 'UPDATE_HOSPITAL_STATUS', 'Hospital', hospital._id, `Set ${hospital.name} status to ${status}`);
    res.json({ success: true, hospital });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createHospitalAdmin = async (req, res) => {
  try {
    const { email, password, firstName, lastName, hospitalId, hospitalName } = req.body;
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, message: 'All admin fields are required' });
    }
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }
    const admin = await User.create({
      email,
      password,
      firstName,
      lastName,
      userType: 'hospital_admin',
      hospitalId: hospitalId || undefined,
      hospitalName: hospitalName || 'General Hospital',
      department: 'Administration',
    });
    await logAudit(req, 'CREATE_HOSPITAL_ADMIN', 'User', admin._id, `Created Hospital Admin ${admin.email}`);
    res.status(201).json({
      success: true,
      user: {
        id: admin._id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        userType: admin.userType,
        hospitalName: admin.hospitalName,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getGlobalAnalytics = async (req, res) => {
  try {
    const [totalHospitals, activeHospitals, totalUsers, totalRequests, completedRequests] = await Promise.all([
      Hospital.countDocuments(),
      Hospital.countDocuments({ status: 'active' }),
      User.countDocuments(),
      WasteRequest.countDocuments(),
      WasteRequest.countDocuments({ status: 'completed' }),
    ]);
    res.json({
      success: true,
      analytics: { totalHospitals, activeHospitals, totalUsers, totalRequests, completedRequests },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPendingHospitalAdmins = async (req, res) => {
  try {
    const requests = await User.find({
      userType: 'hospital_admin',
      approvalStatus: 'pending',
    })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.decideHospitalAdminRequest = async (req, res) => {
  try {
    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be approved or rejected' });
    }

    const user = await User.findOne({ _id: req.params.id, userType: 'hospital_admin' });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pending Hospital Admin request not found' });
    }

    user.approvalStatus = decision;
    user.isActive = decision === 'approved';
    await user.save();

    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    await logAudit(
      req,
      decision === 'approved' ? 'APPROVE_HOSPITAL_ADMIN' : 'REJECT_HOSPITAL_ADMIN',
      'User',
      user._id,
      `${decision.toUpperCase()} Hospital Admin request for ${user.email}`
    );

    try {
      await sendAccountApprovalEmail(user.email, fullName, 'Hospital Admin', user.hospitalName, decision === 'approved');
    } catch (emailErr) {
      console.warn('Approval email send failed:', emailErr.message);
    }

    res.json({
      success: true,
      message: `Hospital Admin request ${decision}. Confirmation email sent to ${user.email}.`,
      user: {
        _id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        hospitalName: user.hospitalName,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ================= HOSPITAL ADMIN =================

exports.getHospitalUsers = async (req, res) => {
  try {
    const filter = req.user.hospitalId ? { hospitalId: req.user.hospitalId } : {};
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createHospitalUser = async (req, res) => {
  try {
    const { email, password, firstName, lastName, userType, department } = req.body;
    if (!email || !password || !firstName || !lastName || !userType) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    const newUser = await User.create({
      email,
      password,
      firstName,
      lastName,
      userType,
      department: department || 'General',
      hospitalId: req.user.hospitalId,
      hospitalName: req.user.hospitalName,
    });
    await logAudit(req, 'CREATE_HOSPITAL_USER', 'User', newUser._id, `Created ${userType} ${newUser.email}`);
    res.status(201).json({ success: true, user: newUser });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateHospitalUser = async (req, res) => {
  try {
    const { department, userType, isActive } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { ...(department !== undefined && { department }), ...(userType !== undefined && { userType }), ...(isActive !== undefined && { isActive }) },
      { new: true }
    ).select('-password');
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    await logAudit(req, 'UPDATE_HOSPITAL_USER', 'User', updated._id, `Updated user ${updated.email}`);
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getHospitalRequests = async (req, res) => {
  try {
    let filter = {};
    if (req.user.userType === 'hospital_admin' && req.user.hospitalId) {
      const hospitalUsers = await User.find({ hospitalId: req.user.hospitalId }).select('_id');
      const userIds = hospitalUsers.map((u) => u._id);
      filter = { createdBy: { $in: userIds } };
    }
    const requests = await WasteRequest.find(filter)
      .populate('createdBy', 'firstName lastName email hospitalName department')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPendingMedicalStaff = async (req, res) => {
  try {
    const filter = {
      userType: 'medical_staff',
      approvalStatus: 'pending',
    };
    if (req.user.userType === 'hospital_admin' && req.user.hospitalId) {
      filter.hospitalId = req.user.hospitalId;
    }
    const requests = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.decideMedicalStaffRequest = async (req, res) => {
  try {
    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be approved or rejected' });
    }

    const user = await User.findOne({ _id: req.params.id, userType: 'medical_staff' });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pending Medical Staff request not found' });
    }

    if (
      req.user.userType === 'hospital_admin' &&
      req.user.hospitalId &&
      user.hospitalId &&
      String(user.hospitalId) !== String(req.user.hospitalId)
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to approve staff for another hospital' });
    }

    user.approvalStatus = decision;
    user.isActive = decision === 'approved';
    await user.save();

    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    await logAudit(
      req,
      decision === 'approved' ? 'APPROVE_MEDICAL_STAFF' : 'REJECT_MEDICAL_STAFF',
      'User',
      user._id,
      `${decision.toUpperCase()} Medical Staff request for ${user.email}`
    );

    try {
      await sendAccountApprovalEmail(user.email, fullName, 'Medical Staff', user.hospitalName, decision === 'approved');
    } catch (emailErr) {
      console.warn('Approval email send failed:', emailErr.message);
    }

    res.json({
      success: true,
      message: `Medical Staff request ${decision}. Confirmation email sent to ${user.email}.`,
      user: {
        _id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        department: user.department,
        hospitalName: user.hospitalName,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ================= DISPOSAL SUPERVISOR =================

exports.getDisposalStaff = async (req, res) => {
  try {
    const staff = await User.find({ userType: { $in: ['disposal_staff', 'disposal_supervisor'] } })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ success: true, staff });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createDisposalStaff = async (req, res) => {
  try {
    const { email, password, firstName, lastName, department } = req.body;
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    const staff = await User.create({
      email,
      password,
      firstName,
      lastName,
      userType: 'disposal_staff',
      department: department || 'Waste Management',
    });
    await logAudit(req, 'CREATE_DISPOSAL_STAFF', 'User', staff._id, `Added disposal staff ${staff.email}`);
    res.status(201).json({ success: true, staff });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateDisposalStaff = async (req, res) => {
  try {
    const { isActive, department } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { ...(isActive !== undefined && { isActive }), ...(department !== undefined && { department }) },
      { new: true }
    ).select('-password');
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }
    await logAudit(req, 'UPDATE_DISPOSAL_STAFF', 'User', updated._id, `Updated disposal staff ${updated.email}`);
    res.json({ success: true, staff: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllDisposalRequests = async (req, res) => {
  try {
    const requests = await WasteRequest.find()
      .populate('createdBy', 'firstName lastName email hospitalName department')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
