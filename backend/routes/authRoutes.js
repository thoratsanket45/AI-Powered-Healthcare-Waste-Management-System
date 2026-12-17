const express = require('express');
const {
  register,
  login,
  getProfile,
  getActiveHospitals,
  sendRegisterOtp,
  sendResetOtp,
  resetPasswordWithOtp,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/hospitals', getActiveHospitals);
router.post('/send-register-otp', sendRegisterOtp);
router.post('/send-reset-otp', sendResetOtp);
router.post('/reset-password-otp', resetPasswordWithOtp);
router.post('/change-password', protect, changePassword);
router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);

module.exports = router;
