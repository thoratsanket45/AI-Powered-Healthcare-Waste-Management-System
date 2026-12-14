const mongoose = require('mongoose');

const otpVerificationSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: {
    type: String,
    required: true,
    enum: ['register', 'reset_password'],
  },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  createdAt: { type: Date, default: Date.now },
});

otpVerificationSchema.index({ email: 1, purpose: 1 });

module.exports = mongoose.model('OtpVerification', otpVerificationSchema);
