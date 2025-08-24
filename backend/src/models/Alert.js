const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  source: {
    type: String,
    required: true,
    enum: ['splunk', 'qradar', 'webhook', 'manual']
  },
  externalId: String,
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  severity: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical']
  },
  message: {
    type: String,
    required: true
  },
  asset: {
    type: String,
    required: true
  },
  correlationId: String,
  tags: [String],
  acknowledgedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  acknowledgedAt: Date,
  status: {
    type: String,
    enum: ['open', 'acknowledged', 'resolved', 'false_positive'],
    default: 'open'
  },
  category: String,
  subcategory: String,
  sourceIP: String,
  destIP: String,
  protocol: String,
  port: Number,
  raw: mongoose.Schema.Types.Mixed,
  enrichment: {
    geoLocation: {
      country: String,
      city: String,
      coordinates: {
        lat: Number,
        lng: Number
      }
    },
    threatIntel: {
      reputation: String,
      confidence: Number,
      lastSeen: Date
    }
  }
}, {
  timestamps: true
});

alertSchema.index({ timestamp: -1 });
alertSchema.index({ severity: 1 });
alertSchema.index({ source: 1 });
alertSchema.index({ asset: 1 });
alertSchema.index({ status: 1 });
alertSchema.index({ correlationId: 1 });

module.exports = mongoose.model('Alert', alertSchema);