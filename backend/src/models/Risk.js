const mongoose = require('mongoose');

const riskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Operational', 'Financial', 'Strategic', 'Compliance', 'Technology', 'Reputational']
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  likelihood: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  impact: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Mitigated', 'Accepted', 'Closed'],
    default: 'Open'
  },
  tags: [String],
  attachments: [{
    filename: String,
    originalName: String,
    size: Number,
    uploadedAt: Date,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  history: [{
    action: String,
    field: String,
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    timestamp: {
      type: Date,
      default: Date.now
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  serviceNowId: String,
  lastSyncAt: Date
}, {
  timestamps: true
});

riskSchema.virtual('score').get(function() {
  return this.likelihood * this.impact;
});

riskSchema.virtual('riskLevel').get(function() {
  const score = this.score;
  if (score >= 20) return 'Critical';
  if (score >= 15) return 'High';
  if (score >= 8) return 'Medium';
  return 'Low';
});

riskSchema.index({ status: 1 });
riskSchema.index({ ownerId: 1 });
riskSchema.index({ category: 1 });
riskSchema.index({ likelihood: 1, impact: 1 });

module.exports = mongoose.model('Risk', riskSchema);