const mongoose = require('mongoose');

const trackingEventSchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: ['requested', 'accepted', 'en_route', 'picked_up', 'in_transit', 'disposed'],
      required: true,
    },
    label: { type: String, required: true },
    note: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const wasteRequestSchema = new mongoose.Schema({
  requestId: { type: String, unique: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wasteType: {
    type: String,
    required: true,
    enum: ['biohazardous', 'pharmaceutical', 'chemical', 'general']
  },
  quantity: { type: Number, required: true },
  unit: { type: String, required: true },
  department: { type: String, required: true },
  urgency: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical']
  },
  instructions: { type: String },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'processing', 'completed'],
    default: 'pending'
  },
  trackingStage: {
    type: String,
    enum: ['requested', 'accepted', 'en_route', 'picked_up', 'in_transit', 'disposed'],
    default: 'requested'
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedStaffName: { type: String },
  vehicleId: { type: String },
  etaMinutes: { type: Number, default: 15 },
  progressPercent: { type: Number, default: 10 },
  currentLocation: {
    label: { type: String },
    lat: { type: Number },
    lng: { type: Number },
    speedKmh: { type: Number },
    heading: { type: Number },
    distanceRemainingKm: { type: Number },
    updatedAt: { type: Date }
  },
  trackingHistory: {
    type: [trackingEventSchema],
    default: []
  },
  disposalMethod: { type: String },
  disposalLocation: { type: String },
  completedAt: { type: Date },
  environmentalImpact: {
    carbonFootprint: { type: Number },
    costEstimate: { type: Number },
    recyclingPotential: { type: Number },
    ecoScore: { type: Number },
    slaMet: { type: Boolean },
    weightKg: { type: Number }
  },
  createdAt: { type: Date, default: Date.now }
});

// Generate unique request ID before saving
wasteRequestSchema.pre('save', async function(next) {
  if (this.isNew && !this.requestId) {
    const year = new Date().getFullYear();
    const prefix = `HWM-${year}-`;
    const latest = await mongoose
      .model('WasteRequest')
      .findOne({ requestId: new RegExp(`^${prefix}\\d+$`) })
      .sort({ requestId: -1 })
      .select('requestId')
      .lean();

    const lastNum = latest ? parseInt(latest.requestId.slice(prefix.length), 10) : 0;
    let candidate = `${prefix}${String(lastNum + 1).padStart(3, '0')}`;

    const exists = await mongoose.model('WasteRequest').exists({ requestId: candidate });
    if (exists) {
      const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      candidate = `${prefix}${String(lastNum + 1).padStart(3, '0')}-${suffix}`;
    }
    this.requestId = candidate;
  }
  next();
});

module.exports = mongoose.model('WasteRequest', wasteRequestSchema);
