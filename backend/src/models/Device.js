const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  vendor: {
    type: String,
    required: true,
    enum: ['crowdstrike', 'sentinelone', 'defender', 'carbon_black']
  },
  deviceId: {
    type: String,
    required: true
  },
  hostname: {
    type: String,
    required: true
  },
  ip: String,
  os: {
    type: String,
    required: true
  },
  osVersion: String,
  status: {
    type: String,
    enum: ['healthy', 'isolated', 'offline', 'compromised', 'unknown'],
    default: 'unknown'
  },
  lastSeenAt: {
    type: Date,
    default: Date.now
  },
  geo: {
    lat: Number,
    lng: Number,
    city: String,
    country: String
  },
  tags: [String],
  agentVersion: String,
  domain: String,
  user: String,
  threatCount: {
    type: Number,
    default: 0
  },
  riskScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  policies: [String],
  lastPolicyUpdate: Date,
  isolated: {
    type: Boolean,
    default: false
  },
  isolatedAt: Date,
  isolatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

deviceSchema.index({ vendor: 1, deviceId: 1 }, { unique: true });
deviceSchema.index({ status: 1 });
deviceSchema.index({ lastSeenAt: -1 });
deviceSchema.index({ hostname: 1 });
deviceSchema.index({ ip: 1 });

module.exports = mongoose.model('Device', deviceSchema);