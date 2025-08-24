const express = require('express');
const Joi = require('joi');
const AuditLog = require('../models/AuditLog');
const { requirePermissions } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

const auditQuerySchema = Joi.object({
  actor: Joi.string(),
  entityType: Joi.string().valid('User', 'Risk', 'Policy', 'Audit', 'Alert', 'Device', 'Threat', 'Vulnerability', 'DSAR', 'Consent', 'DataAsset'),
  action: Joi.string(),
  severity: Joi.string().valid('info', 'warn', 'critical'),
  from: Joi.date().iso(),
  to: Joi.date().iso(),
  q: Joi.string(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25)
});

// Get audit logs
router.get('/logs', requirePermissions(['audit:read']), async (req, res) => {
  try {
    const { error, value } = auditQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { actor, entityType, action, severity, from, to, q, page, limit } = value;

    // Build filter
    const filter = {};
    
    if (actor) filter.actorEmail = new RegExp(actor, 'i');
    if (entityType) filter.entityType = entityType;
    if (action) filter.action = new RegExp(action, 'i');
    if (severity) filter.severity = severity;
    
    if (from || to) {
      filter.at = {};
      if (from) filter.at.$gte = from;
      if (to) filter.at.$lte = to;
    }
    
    if (q) {
      filter.$or = [
        { actorEmail: new RegExp(q, 'i') },
        { action: new RegExp(q, 'i') },
        { entityType: new RegExp(q, 'i') },
        { details: new RegExp(q, 'i') }
      ];
    }

    const skip = (page - 1) * limit;
    
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actorId', 'firstName lastName email')
        .sort({ at: -1 })
        .skip(skip)
        .limit(limit),
      AuditLog.countDocuments(filter)
    ]);

    res.json({
      data: logs,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Audit logs fetch error:', error);
    res.status(500).json({
      error: {
        code: 'AUDIT_LOGS_FETCH_ERROR',
        message: 'Failed to fetch audit logs'
      }
    });
  }
});

// Get single audit log
router.get('/logs/:id', requirePermissions(['audit:read']), async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id)
      .populate('actorId', 'firstName lastName email');
    
    if (!log) {
      return res.status(404).json({
        error: {
          code: 'AUDIT_LOG_NOT_FOUND',
          message: 'Audit log not found'
        }
      });
    }

    res.json(log);

  } catch (error) {
    logger.error('Audit log fetch error:', error);
    res.status(500).json({
      error: {
        code: 'AUDIT_LOG_FETCH_ERROR',
        message: 'Failed to fetch audit log'
      }
    });
  }
});

// Export audit logs
router.get('/export', requirePermissions(['audit:export']), async (req, res) => {
  try {
    const { error, value } = auditQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { actor, entityType, action, severity, from, to, q } = value;

    // Build filter (same as above but without pagination)
    const filter = {};
    
    if (actor) filter.actorEmail = new RegExp(actor, 'i');
    if (entityType) filter.entityType = entityType;
    if (action) filter.action = new RegExp(action, 'i');
    if (severity) filter.severity = severity;
    
    if (from || to) {
      filter.at = {};
      if (from) filter.at.$gte = from;
      if (to) filter.at.$lte = to;
    }
    
    if (q) {
      filter.$or = [
        { actorEmail: new RegExp(q, 'i') },
        { action: new RegExp(q, 'i') },
        { entityType: new RegExp(q, 'i') },
        { details: new RegExp(q, 'i') }
      ];
    }

    const logs = await AuditLog.find(filter)
      .populate('actorId', 'firstName lastName email')
      .sort({ at: -1 })
      .limit(10000); // Limit to prevent memory issues

    // Convert to CSV format
    const csvHeaders = [
      'Timestamp',
      'Actor',
      'Action',
      'Entity Type',
      'Entity ID',
      'Severity',
      'IP Address',
      'Details'
    ];

    const csvRows = logs.map(log => [
      log.at.toISOString(),
      log.actorEmail || 'System',
      log.action,
      log.entityType,
      log.entityId,
      log.severity,
      log.ip || '',
      log.details || ''
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);

  } catch (error) {
    logger.error('Audit logs export error:', error);
    res.status(500).json({
      error: {
        code: 'AUDIT_EXPORT_ERROR',
        message: 'Failed to export audit logs'
      }
    });
  }
});

// Get audit statistics
router.get('/stats', requirePermissions(['audit:read']), async (req, res) => {
  try {
    const { from, to } = req.query;
    
    const dateFilter = {};
    if (from || to) {
      dateFilter.at = {};
      if (from) dateFilter.at.$gte = new Date(from);
      if (to) dateFilter.at.$lte = new Date(to);
    }

    const [
      totalLogs,
      criticalLogs,
      warningLogs,
      logsByAction,
      logsByEntity,
      logsByActor
    ] = await Promise.all([
      AuditLog.countDocuments(dateFilter),
      AuditLog.countDocuments({ ...dateFilter, severity: 'critical' }),
      AuditLog.countDocuments({ ...dateFilter, severity: 'warn' }),
      AuditLog.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$action', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      AuditLog.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$entityType', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      AuditLog.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$actorEmail', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
    ]);

    res.json({
      totalLogs,
      criticalLogs,
      warningLogs,
      logsByAction,
      logsByEntity,
      logsByActor
    });

  } catch (error) {
    logger.error('Audit stats error:', error);
    res.status(500).json({
      error: {
        code: 'AUDIT_STATS_ERROR',
        message: 'Failed to fetch audit statistics'
      }
    });
  }
});

module.exports = router;