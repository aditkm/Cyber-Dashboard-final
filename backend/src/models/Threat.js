const mongoose = require('mongoose');

const threatSchema = new mongoose.Schema({
  vendor: {
    type: String,
    required: true,
    enum: ['crowdstrike', 'sentinelone', 'defender', 'carbon_black']
  },
  threatId: {
    type: String,
    required: true
  },
  deviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device'
  },
  severity: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical']
  },
  type: String,
  status: {
    type: String,
    enum: ['open', 'mitigated', 'false_positive'],
    default: 'open'
  },
  indicators: [mongoose.Schema.Types.Mixed],
  detectedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: Date,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  description: String,
  mitigation: String,
  confidence: Number,
  tags: [String],
  raw: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

threatSchema.index({ vendor: 1, threatId: 1 }, { unique: true });
threatSchema.index({ deviceId: 1 });
threatSchema.index({ severity: 1 });
threatSchema.index({ status: 1 });
threatSchema.index({ detectedAt: -1 });

module.exports = mongoose.model('Threat', threatSchema);