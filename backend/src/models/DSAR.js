const mongoose = require('mongoose');

const dsarSchema = new mongoose.Schema({
  requester: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    country: {
      type: String,
      required: true
    },
    identifier: {
      type: String,
      required: true
    }
  },
  type: {
    type: String,
    required: true,
    enum: ['access', 'delete', 'rectify', 'export']
  },
  status: {
    type: String,
    enum: ['submitted', 'in_review', 'completed', 'rejected'],
    default: 'submitted'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  dueAt: {
    type: Date,
    required: true
  },
  linkedSystems: [String],
  notes: [{
    author: String,
    text: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  evidence: [String],
  onetrustId: String,
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  completedAt: Date,
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

dsarSchema.index({ status: 1 });
dsarSchema.index({ type: 1 });
dsarSchema.index({ submittedAt: -1 });
dsarSchema.index({ dueAt: 1 });
dsarSchema.index({ 'requester.email': 1 });

module.exports = mongoose.model('DSAR', dsarSchema);