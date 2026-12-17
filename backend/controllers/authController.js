const crypto = require('crypto');
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const OtpVerification = require('../models/OtpVerification');
const { sendOtpEmail } = require('../services/emailService');
const { generateToken } = require('../config/jwt');

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

// Send 6-digit OTP for email verification during registration
exports.sendRegisterOtp = async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OtpVerification.deleteMany({ email, purpose: 'register' });
    await OtpVerification.create({
      email,
      purpose: 'register',
      otpHash: hashOtp(otp),
      expiresAt,
    });

    const emailResult = await sendOtpEmail(email, otp, 'register');

    res.json({
      success: true,
      message: emailResult.devPreview
        ? 'SMTP not configured — OTP logged to server console (dev preview).'
        : 'Verification OTP sent to your email.',
      ...(emailResult.devPreview ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to send verification OTP', error: error.message });
  }
};

// Send 6-digit OTP for password reset / change
exports.sendResetOtp = async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OtpVerification.deleteMany({ email, purpose: 'reset_password' });
    await OtpVerification.create({
      email,
      purpose: 'reset_password',
      otpHash: hashOtp(otp),
      expiresAt,
    });

    const emailResult = await sendOtpEmail(email, otp, 'reset_password');

    res.json({
      success: true,
      message: emailResult.devPreview
        ? 'SMTP not configured — OTP logged to server console (dev preview).'
        : 'Password reset OTP sent to your email.',
      ...(emailResult.devPreview ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to send reset OTP', error: error.message });
  }
};

// Verify OTP and update password
exports.resetPasswordWithOtp = async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const { otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, OTP, and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const record = await OtpVerification.findOne({ email, purpose: 'reset_password' });
    if (!record || record.expiresAt < new Date() || record.otpHash !== hashOtp(otp)) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.password = newPassword;
    user.isEmailVerified = true;
    await user.save();

    await OtpVerification.deleteMany({ email, purpose: 'reset_password' });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to reset password', error: error.message });
  }
};

// Public list of active hospitals for registration dropdown
exports.getActiveHospitals = async (req, res) => {
  try {
    const hospitals = await Hospital.find({ status: 'active' })
      .select('_id name code')
      .sort({ name: 1 });
    res.json({ success: true, hospitals });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Register user (OTP verification disabled for now)
exports.register = async (req, res) => {
  try {
    const { email, password, firstName, lastName, userType, department, hospitalId, hospitalName } = req.body;

    // Validate required fields
    if (!email || !password || !firstName || !lastName || !userType) {
      return res.status(400).json({
        message: 'Email, password, firstName, lastName, and userType are required'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    let resolvedHospitalId = hospitalId || undefined;
    let resolvedHospitalName = hospitalName || undefined;
    if (hospitalId) {
      const hosp = await Hospital.findById(hospitalId);
      if (!hosp || hosp.status !== 'active') {
        return res.status(400).json({ message: 'Selected hospital is invalid or suspended' });
      }
      resolvedHospitalId = hosp._id;
      resolvedHospitalName = hosp.name;
    }

    const requiresApproval = userType === 'medical_staff' || userType === 'hospital_admin';

    // Create new user
    const user = await User.create({
      email: normalizedEmail,
      password,
      firstName,
      lastName,
      userType,
      department,
      hospitalId: resolvedHospitalId,
      hospitalName: resolvedHospitalName,
      isEmailVerified: true,
      approvalStatus: requiresApproval ? 'pending' : 'approved',
      isActive: !requiresApproval,
    });

    if (requiresApproval) {
      const approverLabel = userType === 'medical_staff' ? 'Hospital Admin' : 'Super Admin';
      return res.status(201).json({
        success: true,
        pendingApproval: true,
        message: `Your registration request has been sent to the ${approverLabel} for approval. You will receive an email once approved.`,
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          userType: user.userType,
          department: user.department,
          hospitalName: user.hospitalName,
          approvalStatus: user.approvalStatus,
        }
      });
    }

    // Generate token for roles that do not require manual approval
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      pendingApproval: false,
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        userType: user.userType,
        department: user.department,
        hospitalName: user.hospitalName,
        approvalStatus: user.approvalStatus,
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password, userType } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Verify role matches if userType was specified
    if (userType && user.userType !== userType) {
      const roleLabels = {
        super_admin: 'Super Admin',
        hospital_admin: 'Hospital Admin',
        medical_staff: 'Medical Staff',
        disposal_supervisor: 'Disposal Staff Supervisor',
        disposal_staff: 'Disposal Staff',
      };
      return res.status(403).json({
        message: `This account is registered as ${roleLabels[user.userType] || user.userType}`
      });
    }

    // Enforce admin approval status
    if (user.approvalStatus === 'pending') {
      const approver = user.userType === 'medical_staff' ? 'Hospital Admin' : 'Super Admin';
      return res.status(403).json({
        message: `Your account is pending ${approver} approval. You will receive an email once approved.`
      });
    }
    if (user.approvalStatus === 'rejected') {
      return res.status(403).json({
        message: 'Your registration request was rejected. Please contact your administrator.'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        userType: user.userType,
        department: user.department,
        hospitalName: user.hospitalName,
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Change password directly for logged-in user (no OTP required)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to update password', error: error.message });
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};