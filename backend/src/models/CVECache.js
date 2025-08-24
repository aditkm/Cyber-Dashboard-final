const mongoose = require('mongoose');

const cveCacheSchema = new mongoose.Schema({
  cveId: {
    type: String,
    required: true,
    unique: true
  },
  cvss: {
    score: Number,
    version: String,
    vector: String,
    exploitabilityScore: Number,
    impactScore: Number
  },
  summary: String,
  cwe: String,
  references: [String],
  publishedDate: Date,
  lastModifiedDate: Date,
  source: {
    type: String,
    default: 'cve.circl.lu'
  },
  lastFetchedAt: {
    type: Date,
    default: Date.now
  },
  vendorAdvisories: [{
    vendor: String,
    advisory: String,
    url: String
  }],
  exploitAvailable: {
    type: Boolean,
    default: false
  },
  patchAvailable: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

cveCacheSchema.index({ cveId: 1 });
cveCacheSchema.index({ lastFetchedAt: 1 });
cveCacheSchema.index({ 'cvss.score': -1 });

// TTL index to automatically remove stale entries after 30 days
cveCacheSchema.index({ lastFetchedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('CVECache', cveCacheSchema);