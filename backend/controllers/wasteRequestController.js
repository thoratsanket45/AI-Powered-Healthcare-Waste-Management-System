const WasteRequest = require('../models/WasteRequest');
const User = require('../models/User');
const { calculateEnvironmentalImpact } = require('../utils/environmentalCalculator');

// Active SSE subscribers per request ID
const sseClients = new Map();

function broadcastTrackingUpdate(requestDoc) {
  if (!requestDoc) return;
  const id = String(requestDoc._id);
  const clients = sseClients.get(id);
  if (!clients || clients.size === 0) return;

  const payload = `data: ${JSON.stringify({ request: requestDoc })}\n\n`;
  for (const clientRes of clients) {
    try {
      clientRes.write(payload);
    } catch {
      clients.delete(clientRes);
    }
  }
}

const STAGE_DEFAULTS = {
  requested: {
    label: 'Pickup Requested',
    etaMinutes: 15,
    progressPercent: 10,
    locationLabel: 'Awaiting Collector Assignment',
    lat: 19.0760,
    lng: 72.8777,
  },
  accepted: {
    label: 'Collector Assigned',
    etaMinutes: 12,
    progressPercent: 25,
    locationLabel: 'Dispatch Bay • Preparing Containment Unit',
    lat: 19.0725,
    lng: 72.8735,
  },
  en_route: {
    label: 'Collector En Route',
    etaMinutes: 5,
    progressPercent: 50,
    locationLabel: 'Approaching Hospital Pickup Zone',
    lat: 19.0748,
    lng: 72.8760,
  },
  picked_up: {
    label: 'Waste Picked Up',
    etaMinutes: 8,
    progressPercent: 70,
    locationLabel: 'Collected & Sealed from Department',
    lat: 19.0760,
    lng: 72.8777,
  },
  in_transit: {
    label: 'In Transit to Facility',
    etaMinutes: 4,
    progressPercent: 85,
    locationLabel: 'En Route to Certified Treatment Facility',
    lat: 19.0810,
    lng: 72.8830,
  },
  disposed: {
    label: 'Safely Disposed',
    etaMinutes: 0,
    progressPercent: 100,
    locationLabel: 'Certified Treatment Facility',
    lat: 19.0850,
    lng: 72.8880,
  },
};

// Create a new waste request
exports.createRequest = async (req, res) => {
  try {
    const {
      wasteType,
      quantity,
      unit,
      department,
      urgency,
      instructions
    } = req.body;

    if (!wasteType || !quantity || !unit || !department || !urgency) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (wasteType, quantity, unit, department, urgency)'
      });
    }

    const now = new Date();
    const wasteRequest = new WasteRequest({
      createdBy: req.user.id,
      wasteType,
      quantity,
      unit,
      department,
      urgency,
      instructions,
      trackingStage: 'requested',
      etaMinutes: STAGE_DEFAULTS.requested.etaMinutes,
      progressPercent: STAGE_DEFAULTS.requested.progressPercent,
      currentLocation: {
        label: `${department || 'Hospital'} Waste Station`,
        lat: STAGE_DEFAULTS.requested.lat,
        lng: STAGE_DEFAULTS.requested.lng,
        updatedAt: now,
      },
      trackingHistory: [
        {
          stage: 'requested',
          label: STAGE_DEFAULTS.requested.label,
          note: `Submitted from ${department || 'Medical Department'}`,
          timestamp: now,
        },
      ],
    });

    await wasteRequest.save();

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      requestId: wasteRequest.requestId,
      request: {
        id: wasteRequest._id,
        requestId: wasteRequest.requestId,
        wasteType: wasteRequest.wasteType,
        quantity: wasteRequest.quantity,
        unit: wasteRequest.unit,
        department: wasteRequest.department,
        urgency: wasteRequest.urgency,
        instructions: wasteRequest.instructions,
        status: wasteRequest.status,
        trackingStage: wasteRequest.trackingStage,
        etaMinutes: wasteRequest.etaMinutes,
        progressPercent: wasteRequest.progressPercent,
        currentLocation: wasteRequest.currentLocation,
        trackingHistory: wasteRequest.trackingHistory,
        createdAt: wasteRequest.createdAt
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get all waste requests for the logged-in medical staff
exports.getMyRequests = async (req, res) => {
  try {
    const requests = await WasteRequest.find({ createdBy: req.user.id })
      .sort({ createdAt: -1 });

    const transformedRequests = requests.map(request => ({
      id: request._id,
      _id: request._id,
      requestId: request.requestId,
      wasteType: request.wasteType,
      quantity: request.quantity,
      unit: request.unit,
      department: request.department,
      urgency: request.urgency,
      instructions: request.instructions,
      status: request.status,
      trackingStage: request.trackingStage || (request.status === 'completed' ? 'disposed' : request.status === 'processing' ? 'accepted' : 'requested'),
      assignedStaffName: request.assignedStaffName,
      vehicleId: request.vehicleId,
      etaMinutes: request.etaMinutes,
      progressPercent: request.progressPercent,
      currentLocation: request.currentLocation,
      trackingHistory: request.trackingHistory,
      createdBy: request.createdBy.toString(),
      createdAt: request.createdAt,
      assignedTo: request.assignedTo ? request.assignedTo.toString() : undefined,
      completedAt: request.completedAt,
      disposalMethod: request.disposalMethod,
      disposalLocation: request.disposalLocation,
      environmentalImpact: request.environmentalImpact
    }));

    res.json({
      success: true,
      count: requests.length,
      requests: transformedRequests
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get a specific waste request by ID
exports.getRequestById = async (req, res) => {
  try {
    const request = await WasteRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Waste request not found'
      });
    }

    const isCreator = request.createdBy.toString() === req.user.id;
    const isAssigned = request.assignedTo && request.assignedTo.toString() === req.user.id;
    const isPrivilegedRole = ['disposal_staff', 'disposal_supervisor', 'hospital_admin', 'super_admin'].includes(
      req.user.userType
    );

    if (!isCreator && !isAssigned && !isPrivilegedRole) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this request'
      });
    }

    res.json({
      success: true,
      request
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get pending, in-progress, and completed waste requests for disposal staff dashboard
exports.getPendingRequests = async (req, res) => {
  try {
    const requests = await WasteRequest.find({ status: { $in: ['pending', 'processing', 'completed'] } })
      .populate('createdBy', 'firstName lastName email hospitalName department')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Assign a waste request to disposal staff (change status to processing, stage to accepted)
exports.assignRequest = async (req, res) => {
  try {
    const request = await WasteRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Waste request not found'
      });
    }

    const staffUser = await User.findById(req.user.id).select('firstName lastName');
    const staffName = staffUser
      ? `${staffUser.firstName || ''} ${staffUser.lastName || ''}`.trim()
      : 'Disposal Specialist';

    const now = new Date();
    const stageInfo = STAGE_DEFAULTS.accepted;

    request.status = 'processing';
    request.assignedTo = req.user.id;
    request.assignedStaffName = staffName;
    request.vehicleId = request.vehicleId || 'MED-UNIT-04';
    request.trackingStage = 'accepted';
    request.etaMinutes = stageInfo.etaMinutes;
    request.progressPercent = stageInfo.progressPercent;
    request.currentLocation = {
      label: stageInfo.locationLabel,
      lat: stageInfo.lat,
      lng: stageInfo.lng,
      updatedAt: now,
    };
    request.trackingHistory = request.trackingHistory || [];
    request.trackingHistory.push({
      stage: 'accepted',
      label: stageInfo.label,
      note: `Assigned to ${staffName} (${request.vehicleId})`,
      timestamp: now,
    });

    await request.save();
    broadcastTrackingUpdate(request);

    res.json({
      success: true,
      message: 'Request assigned successfully',
      request
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Update live Uber-like tracking stage and/or GPS coordinates
exports.updateTracking = async (req, res) => {
  try {
    const {
      trackingStage,
      locationLabel,
      etaMinutes,
      progressPercent,
      lat,
      lng,
      speedKmh,
      heading,
      distanceRemainingKm,
      note
    } = req.body;

    if (!trackingStage || !STAGE_DEFAULTS[trackingStage]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tracking stage'
      });
    }

    const request = await WasteRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Waste request not found'
      });
    }

    if (request.assignedTo && request.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update tracking for this request'
      });
    }

    const defaults = STAGE_DEFAULTS[trackingStage];
    const now = new Date();

    request.trackingStage = trackingStage;
    request.etaMinutes = typeof etaMinutes === 'number' ? etaMinutes : defaults.etaMinutes;
    request.progressPercent = typeof progressPercent === 'number' ? progressPercent : defaults.progressPercent;

    if (trackingStage === 'disposed') {
      request.status = 'completed';
      request.completedAt = now;
    } else if (trackingStage !== 'requested') {
      request.status = 'processing';
    }

    request.currentLocation = {
      label: locationLabel || (trackingStage === 'en_route' ? `En route to ${request.department}` : defaults.locationLabel),
      lat: typeof lat === 'number' ? lat : defaults.lat,
      lng: typeof lng === 'number' ? lng : defaults.lng,
      speedKmh: typeof speedKmh === 'number' ? speedKmh : (trackingStage === 'en_route' || trackingStage === 'in_transit' ? 34 : 0),
      heading: typeof heading === 'number' ? heading : 45,
      distanceRemainingKm: typeof distanceRemainingKm === 'number' ? distanceRemainingKm : (trackingStage === 'disposed' ? 0 : 1.5),
      updatedAt: now,
    };

    // Only append to history when stage changes or an explicit note is provided
    const lastEvent = request.trackingHistory?.[request.trackingHistory.length - 1];
    if (!lastEvent || lastEvent.stage !== trackingStage || note) {
      request.trackingHistory = request.trackingHistory || [];
      request.trackingHistory.push({
        stage: trackingStage,
        label: defaults.label,
        note: note || request.currentLocation.label,
        timestamp: now,
      });
    }

    await request.save();
    broadcastTrackingUpdate(request);

    res.json({
      success: true,
      message: 'Tracking updated successfully',
      request
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Complete a waste request (change status to completed, stage to disposed)
exports.completeRequest = async (req, res) => {
  try {
    const { disposalMethod, disposalLocation } = req.body;

    if (!disposalMethod || !disposalLocation) {
      return res.status(400).json({
        success: false,
        message: 'Please provide disposal method and location'
      });
    }

    const request = await WasteRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Waste request not found'
      });
    }

    if (request.assignedTo && request.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to complete this request'
      });
    }

    const now = new Date();
    request.status = 'completed';
    request.disposalMethod = disposalMethod;
    request.disposalLocation = disposalLocation;
    request.completedAt = now;
    request.trackingStage = 'disposed';
    request.etaMinutes = 0;
    request.progressPercent = 100;
    request.currentLocation = {
      label: disposalLocation,
      lat: STAGE_DEFAULTS.disposed.lat,
      lng: STAGE_DEFAULTS.disposed.lng,
      updatedAt: now,
    };
    request.trackingHistory = request.trackingHistory || [];
    request.trackingHistory.push({
      stage: 'disposed',
      label: STAGE_DEFAULTS.disposed.label,
      note: `${disposalMethod} at ${disposalLocation}`,
      timestamp: now,
    });

    request.environmentalImpact = calculateEnvironmentalImpact({
      wasteType: request.wasteType,
      quantity: request.quantity,
      unit: request.unit,
      disposalMethod,
      urgency: request.urgency,
      createdAt: request.createdAt,
      completedAt: now,
    });

    await request.save();
    broadcastTrackingUpdate(request);

    res.json({
      success: true,
      message: 'Request completed successfully',
      request
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Real-time Server-Sent Events (SSE) stream for live vehicle telemetry
exports.streamRequestTracking = async (req, res) => {
  try {
    const request = await WasteRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Waste request not found' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const id = String(request._id);
    if (!sseClients.has(id)) {
      sseClients.set(id, new Set());
    }
    sseClients.get(id).add(res);

    // Send initial snapshot
    res.write(`data: ${JSON.stringify({ request })}\n\n`);

    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      const clients = sseClients.get(id);
      if (clients) {
        clients.delete(res);
        if (clients.size === 0) sseClients.delete(id);
      }
    });
  } catch (error) {
    console.error('SSE stream error:', error);
    res.status(500).end();
  }
};
