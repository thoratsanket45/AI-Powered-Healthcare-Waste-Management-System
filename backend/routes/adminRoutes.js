const express = require('express');
const { protect, restrictTo } = require('../middleware/auth');
const {
  getHospitals,
  createHospital,
  toggleHospitalStatus,
  createHospitalAdmin,
  getGlobalAnalytics,
  getAuditLogs,
  getPendingHospitalAdmins,
  decideHospitalAdminRequest,
  getHospitalUsers,
  createHospitalUser,
  updateHospitalUser,
  getHospitalRequests,
  getPendingMedicalStaff,
  decideMedicalStaffRequest,
  getDisposalStaff,
  createDisposalStaff,
  updateDisposalStaff,
  getAllDisposalRequests,
} = require('../controllers/adminController');

const router = express.Router();

// Super Admin routes
router.get('/hospitals', protect, restrictTo('super_admin'), getHospitals);
router.post('/hospitals', protect, restrictTo('super_admin'), createHospital);
router.patch('/hospitals/:id/status', protect, restrictTo('super_admin'), toggleHospitalStatus);
router.post('/hospital-admins', protect, restrictTo('super_admin'), createHospitalAdmin);
router.get('/analytics', protect, restrictTo('super_admin'), getGlobalAnalytics);
router.get('/audit-logs', protect, restrictTo('super_admin'), getAuditLogs);
router.get('/pending-hospital-admins', protect, restrictTo('super_admin'), getPendingHospitalAdmins);
router.patch('/pending-hospital-admins/:id/decision', protect, restrictTo('super_admin'), decideHospitalAdminRequest);

// Hospital Admin routes
router.get('/hospital/users', protect, restrictTo('hospital_admin', 'super_admin'), getHospitalUsers);
router.post('/hospital/users', protect, restrictTo('hospital_admin', 'super_admin'), createHospitalUser);
router.patch('/hospital/users/:id', protect, restrictTo('hospital_admin', 'super_admin'), updateHospitalUser);
router.get('/hospital/requests', protect, restrictTo('hospital_admin', 'super_admin'), getHospitalRequests);
router.get('/hospital/pending-medical-staff', protect, restrictTo('hospital_admin', 'super_admin'), getPendingMedicalStaff);
router.patch('/hospital/pending-medical-staff/:id/decision', protect, restrictTo('hospital_admin', 'super_admin'), decideMedicalStaffRequest);

// Disposal Staff Supervisor routes
router.get('/disposal/staff', protect, restrictTo('disposal_supervisor', 'super_admin'), getDisposalStaff);
router.post('/disposal/staff', protect, restrictTo('disposal_supervisor', 'super_admin'), createDisposalStaff);
router.patch('/disposal/staff/:id', protect, restrictTo('disposal_supervisor', 'super_admin'), updateDisposalStaff);
router.get('/disposal/requests', protect, restrictTo('disposal_supervisor', 'super_admin'), getAllDisposalRequests);

module.exports = router;
