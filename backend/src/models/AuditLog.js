const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  actorEmail: String, // Denormalized for performance
  action: {
    type: String,
    required: true
  },
  entityType: {
    type: String,
    required: true,
    enum: ['User', 'Risk', 'Policy', 'Audit', 'Alert', 'Device', 'Threat', 'Vulnerability', 'DSAR', 'Consent']
  },
  entityId: {
    type: String,
    required: true
  },
  before: mongoose.Schema.Types.Mixed,
  after: mongoose.Schema.Types.Mixed,
  severity: {
    type: String,
    enum: ['info', 'warn', 'critical'],
    default: 'info'
  },
  ip: String,
  userAgent: String,
  requestId: String,
  module: String,
  details: String
}, {
  timestamps: { createdAt: 'at', updatedAt: false }
});

auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ entityType: 1 });
auditLogSchema.index({ at: -1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);