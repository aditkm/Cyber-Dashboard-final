const mongoose = require('mongoose');

const dataAssetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  owner: {
    type: String,
    required: true
  },
  dataTypes: [{
    type: String,
    required: true
  }],
  systems: [{
    type: String,
    required: true
  }],
  riskLevel: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical']
  },
  retention: {
    type: String,
    required: true
  },
  tags: [String],
  description: String,
  location: String,
  encryptionStatus: {
    type: String,
    enum: ['encrypted', 'partially_encrypted', 'not_encrypted'],
    default: 'not_encrypted'
  },
  accessControls: String,
  backupFrequency: String,
  lastAudited: Date,
  auditedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  complianceFrameworks: [String],
  dataFlows: [{
    source: String,
    destination: String,
    purpose: String,
    frequency: String
  }]
}, {
  timestamps: true
});

dataAssetSchema.index({ name: 1 });
dataAssetSchema.index({ owner: 1 });
dataAssetSchema.index({ riskLevel: 1 });
dataAssetSchema.index({ dataTypes: 1 });
dataAssetSchema.index({ lastAudited: -1 });

module.exports = mongoose.model('DataAsset', dataAssetSchema);