const express = require('express');
const Joi = require('joi');
const Risk = require('../models/Risk');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');

const router = express.Router();

const riskSchema = Joi.object({
  title: Joi.string().trim().required(),
  description: Joi.string().required(),
  category: Joi.string().valid('Operational', 'Financial', 'Strategic', 'Compliance', 'Technology', 'Reputational').required(),
  ownerId: Joi.string().required(),
  likelihood: Joi.number().integer().min(1).max(5).required(),
  impact: Joi.number().integer().min(1).max(5).required(),
  status: Joi.string().valid('Open', 'In Progress', 'Mitigated', 'Accepted', 'Closed').default('Open'),
  tags: Joi.array().items(Joi.string())
});

const riskUpdateSchema = riskSchema.fork(['title', 'description', 'category', 'ownerId', 'likelihood', 'impact'], (schema) => schema.optional());

// Get risks
router.get('/risks', requirePermissions(['grc:read']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 25;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.owner) filter.ownerId = req.query.owner;
    if (req.query.q) {
      filter.$or = [
        { title: new RegExp(req.query.q, 'i') },
        { description: new RegExp(req.query.q, 'i') }
      ];
    }

    // Risk level filter
    if (req.query.riskLevel) {
      const levelRanges = {
        'Critical': { $gte: 20 },
        'High': { $gte: 15, $lt: 20 },
        'Medium': { $gte: 8, $lt: 15 },
        'Low': { $lt: 8 }
      };
      const range = levelRanges[req.query.riskLevel];
      if (range) {
        const expr = { $multiply: ['$likelihood', '$impact'] };
        if (range.$gte !== undefined && range.$lt !== undefined) {
          filter.$expr = { $and: [{ $gte: [expr, range.$gte] }, { $lt: [expr, range.$lt] }] };
        } else if (range.$gte !== undefined) {
          filter.$expr = { $gte: [expr, range.$gte] };
        } else if (range.$lt !== undefined) {
          filter.$expr = { $lt: [expr, range.$lt] };
        }
      }
    }

    const [risks, total] = await Promise.all([
      Risk.find(filter)
        .populate('ownerId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Risk.countDocuments(filter)
    ]);

    // Add computed fields
    const risksWithScore = risks.map(risk => ({
      ...risk.toObject(),
      score: risk.likelihood * risk.impact,
      riskLevel: risk.riskLevel
    }));

    res.json({
      data: risksWithScore,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISKS_FETCH_ERROR',
        message: 'Failed to fetch risks'
      }
    });
  }
});

// Get single risk
router.get('/risks/:id', requirePermissions(['grc:read']), async (req, res) => {
  try {
    const risk = await Risk.findById(req.params.id)
      .populate('ownerId', 'firstName lastName email')
      .populate('history.userId', 'firstName lastName email');

    if (!risk) {
      return res.status(404).json({
        error: {
          code: 'RISK_NOT_FOUND',
          message: 'Risk not found'
        }
      });
    }

    const riskWithScore = {
      ...risk.toObject(),
      score: risk.likelihood * risk.impact,
      riskLevel: risk.riskLevel
    };

    res.json(riskWithScore);

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISK_FETCH_ERROR',
        message: 'Failed to fetch risk'
      }
    });
  }
});

// Create risk
router.post('/risks', requirePermissions(['grc:write']), async (req, res) => {
  try {
    const { error, value } = riskSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const risk = new Risk(value);
    await risk.save();

    await createAuditLog(
      req.user._id,
      'RISK_CREATED',
      'Risk',
      risk._id,
      null,
      risk.toObject(),
      'info'
    );

    await risk.populate('ownerId', 'firstName lastName email');

    const riskWithScore = {
      ...risk.toObject(),
      score: risk.likelihood * risk.impact,
      riskLevel: risk.riskLevel
    };

    res.status(201).json({
      message: 'Risk created successfully',
      risk: riskWithScore
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISK_CREATE_ERROR',
        message: 'Failed to create risk'
      }
    });
  }
});

// Update risk
router.patch('/risks/:id', requirePermissions(['grc:write']), async (req, res) => {
  try {
    const { error, value } = riskUpdateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const risk = await Risk.findById(req.params.id);
    if (!risk) {
      return res.status(404).json({
        error: {
          code: 'RISK_NOT_FOUND',
          message: 'Risk not found'
        }
      });
    }

    const beforeData = risk.toObject();

    // Track changes in history
    const changes = [];
    Object.keys(value).forEach(key => {
      if (risk[key] !== value[key]) {
        changes.push({
          action: 'UPDATE',
          field: key,
          oldValue: risk[key],
          newValue: value[key],
          userId: req.user._id
        });
      }
    });

    // Update risk
    Object.assign(risk, value);
    if (changes.length > 0) {
      risk.history.push(...changes);
    }

    await risk.save();

    await createAuditLog(
      req.user._id,
      'RISK_UPDATED',
      'Risk',
      risk._id,
      beforeData,
      risk.toObject(),
      'info'
    );

    await risk.populate('ownerId', 'firstName lastName email');

    const riskWithScore = {
      ...risk.toObject(),
      score: risk.likelihood * risk.impact,
      riskLevel: risk.riskLevel
    };

    res.json({
      message: 'Risk updated successfully',
      risk: riskWithScore
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISK_UPDATE_ERROR',
        message: 'Failed to update risk'
      }
    });
  }
});

// Delete risk
router.delete('/risks/:id', requirePermissions(['grc:delete']), async (req, res) => {
  try {
    const risk = await Risk.findById(req.params.id);
    if (!risk) {
      return res.status(404).json({
        error: {
          code: 'RISK_NOT_FOUND',
          message: 'Risk not found'
        }
      });
    }

    await Risk.findByIdAndDelete(req.params.id);

    await createAuditLog(
      req.user._id,
      'RISK_DELETED',
      'Risk',
      risk._id,
      risk.toObject(),
      null,
      'warn'
    );

    res.json({
      message: 'Risk deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISK_DELETE_ERROR',
        message: 'Failed to delete risk'
      }
    });
  }
});

// Get risk statistics
router.get('/risks/stats/summary', requirePermissions(['grc:read']), async (req, res) => {
  try {
    const [
      totalRisks,
      openRisks,
      risksByCategory,
      risksByLevel,
      riskTrends
    ] = await Promise.all([
      Risk.countDocuments(),
      Risk.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
      Risk.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Risk.aggregate([
        {
          $addFields: {
            riskLevel: {
              $switch: {
                branches: [
                  { case: { $gte: [{ $multiply: ['$likelihood', '$impact'] }, 20] }, then: 'Critical' },
                  { case: { $gte: [{ $multiply: ['$likelihood', '$impact'] }, 15] }, then: 'High' },
                  { case: { $gte: [{ $multiply: ['$likelihood', '$impact'] }, 8] }, then: 'Medium' }
                ],
                default: 'Low'
              }
            }
          }
        },
        { $group: { _id: '$riskLevel', count: { $sum: 1 } } }
      ]),
      Risk.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({
      totalRisks,
      openRisks,
      risksByCategory,
      risksByLevel,
      riskTrends
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'RISK_STATS_ERROR',
        message: 'Failed to fetch risk statistics'
      }
    });
  }
});

module.exports = router;