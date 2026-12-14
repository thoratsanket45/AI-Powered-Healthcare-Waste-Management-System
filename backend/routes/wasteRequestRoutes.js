const express = require('express');
const { 
  createRequest, 
  getMyRequests, 
  getRequestById,
  getPendingRequests,
  assignRequest,
  updateTracking,
  streamRequestTracking,
  completeRequest
} = require('../controllers/wasteRequestController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// Routes for medical staff
router.post('/create', protect, restrictTo('medical_staff'), createRequest);
router.get('/my-requests', protect, restrictTo('medical_staff'), getMyRequests);

// Routes for disposal staff
router.get('/pending', protect, restrictTo('disposal_staff'), getPendingRequests);
router.put('/:id/assign', protect, restrictTo('disposal_staff'), assignRequest);
router.put('/:id/tracking', protect, restrictTo('disposal_staff'), updateTracking);
router.put('/:id/complete', protect, restrictTo('disposal_staff'), completeRequest);

// Real-time SSE stream for live Uber-like tracking
router.get('/:id/stream', protect, streamRequestTracking);

// This should come AFTER all specific routes
router.get('/:id', protect, getRequestById);

module.exports = router;