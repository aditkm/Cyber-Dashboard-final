const mongoose = require('mongoose');

const consentSchema = new mongoose.Schema({
  subjectId: {
    type: String,
    required: true
  },
  subjectEmail: {
    type: String,
    required: true
  },
  channel: {
    type: String,
    required: true,
    enum: ['web', 'mobile_app', 'email', 'phone']
  },
  purpose: {
    type: String,
    required: true
  },
  granted: {
    type: Boolean,
    required: true
  },
  grantedAt: {
    type: Date,
    required: true
  },
  revokedAt: Date,
  version: {
    type: String,
    default: '1.0'
  },
  ipAddress: String,
  userAgent: String,
  legalBasis: String,
  processingCategories: [String],
  dataRetentionPeriod: String
}, {
  timestamps: true
});

consentSchema.index({ subjectId: 1 });
consentSchema.index({ subjectEmail: 1 });
consentSchema.index({ purpose: 1 });
consentSchema.index({ granted: 1 });
consentSchema.index({ grantedAt: -1 });

module.exports = mongoose.model('Consent', consentSchema);