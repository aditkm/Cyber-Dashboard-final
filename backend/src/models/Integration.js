const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'splunk', 'qradar', 'servicenow', 'okta', 'crowdstrike', 'sentinelone',
      'qualys', 'tenable', 'onetrust', 'bigid', 'webhook'
    ]
  },
  baseUrl: {
    type: String,
    required: true
  },
  authType: {
    type: String,
    required: true,
    enum: ['apiKey', 'oauth', 'basic', 'bearer']
  },
  credentials: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  config: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'error'],
    default: 'inactive'
  },
  enabled: {
    type: Boolean,
    default: true
  },
  rateLimitPolicy: {
    type: String,
    default: '100/min'
  },
  lastSyncAt: Date,
  lastErrorAt: Date,
  lastError: String,
  syncStats: {
    totalSyncs: {
      type: Number,
      default: 0
    },
    successfulSyncs: {
      type: Number,
      default: 0
    },
    failedSyncs: {
      type: Number,
      default: 0
    },
    lastSyncDuration: Number,
    recordsSynced: {
      type: Number,
      default: 0
    }
  },
  webhookSecret: String,
  webhookUrl: String,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

integrationSchema.index({ type: 1 });
integrationSchema.index({ status: 1 });
integrationSchema.index({ enabled: 1 });
integrationSchema.index({ lastSyncAt: -1 });

// Don't return credentials in JSON
integrationSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.credentials;
  return obj;
};

module.exports = mongoose.model('Integration', integrationSchema);