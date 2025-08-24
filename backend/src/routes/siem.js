const express = require('express');
const Joi = require('joi');
const Alert = require('../models/Alert');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');

const router = express.Router();

const alertQuerySchema = Joi.object({
  source: Joi.string().valid('splunk', 'qradar', 'webhook', 'manual'),
  severity: Joi.string().valid('low', 'medium', 'high', 'critical'),
  asset: Joi.string(),
  status: Joi.string().valid('open', 'acknowledged', 'resolved', 'false_positive'),
  from: Joi.date().iso(),
  to: Joi.date().iso(),
  q: Joi.string(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25)
});

// Get alerts
router.get('/alerts', requirePermissions(['siem:read']), async (req, res) => {
  try {
    const { error, value } = alertQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { source, severity, asset, status, from, to, q, page, limit } = value;

    // Build filter
    const filter = {};
    
    if (source) filter.source = source;
    if (severity) filter.severity = severity;
    if (asset) filter.asset = new RegExp(asset, 'i');
    if (status) filter.status = status;
    
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = from;
      if (to) filter.timestamp.$lte = to;
    }
    
    if (q) {
      filter.$or = [
        { message: new RegExp(q, 'i') },
        { asset: new RegExp(q, 'i') },
        { sourceIP: new RegExp(q, 'i') },
        { destIP: new RegExp(q, 'i') }
      ];
    }

    const skip = (page - 1) * limit;
    
    const [alerts, total] = await Promise.all([
      Alert.find(filter)
        .populate('acknowledgedBy', 'firstName lastName email')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit),
      Alert.countDocuments(filter)
    ]);

    res.json({
      data: alerts,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'ALERTS_FETCH_ERROR',
        message: 'Failed to fetch alerts'
      }
    });
  }
});

// Get single alert
router.get('/alerts/:id', requirePermissions(['siem:read']), async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('acknowledgedBy', 'firstName lastName email');
    
    if (!alert) {
      return res.status(404).json({
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    res.json(alert);

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'ALERT_FETCH_ERROR',
        message: 'Failed to fetch alert'
      }
    });
  }
});

// Acknowledge alert
router.post('/alerts/:id/acknowledge', requirePermissions(['siem:ack']), async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);
    
    if (!alert) {
      return res.status(404).json({
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    const previousStatus = alert.status;
    
    alert.status = 'acknowledged';
    alert.acknowledgedBy = req.user._id;
    alert.acknowledgedAt = new Date();
    
    await alert.save();

    await createAuditLog(
      req.user._id,
      'ALERT_ACKNOWLEDGED',
      'Alert',
      alert._id,
      { status: previousStatus },
      { status: 'acknowledged', acknowledgedBy: req.user._id },
      'info'
    );

    // Emit real-time update
    req.app.get('io').to('siem').emit('alert:updated', {
      id: alert._id,
      status: 'acknowledged',
      acknowledgedBy: {
        _id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName
      },
      acknowledgedAt: alert.acknowledgedAt
    });

    res.json({
      message: 'Alert acknowledged successfully',
      alert
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'ALERT_ACK_ERROR',
        message: 'Failed to acknowledge alert'
      }
    });
  }
});

// Update alert status
router.patch('/alerts/:id/status', requirePermissions(['siem:write']), async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['open', 'acknowledged', 'resolved', 'false_positive'].includes(status)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_STATUS',
          message: 'Invalid alert status'
        }
      });
    }

    const alert = await Alert.findById(req.params.id);
    
    if (!alert) {
      return res.status(404).json({
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    const previousStatus = alert.status;
    alert.status = status;
    
    if (status === 'acknowledged' && !alert.acknowledgedBy) {
      alert.acknowledgedBy = req.user._id;
      alert.acknowledgedAt = new Date();
    }
    
    await alert.save();

    await createAuditLog(
      req.user._id,
      'ALERT_STATUS_UPDATED',
      'Alert',
      alert._id,
      { status: previousStatus },
      { status },
      'info'
    );

    // Emit real-time update
    req.app.get('io').to('siem').emit('alert:updated', {
      id: alert._id,
      status,
      updatedBy: req.user._id
    });

    res.json({
      message: 'Alert status updated successfully',
      alert
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'ALERT_UPDATE_ERROR',
        message: 'Failed to update alert status'
      }
    });
  }
});

// Webhook endpoint for Splunk
router.post('/webhook/splunk', async (req, res) => {
  try {
    // Verify webhook signature in production
    const { results } = req.body;
    
    if (!results || !Array.isArray(results)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Invalid Splunk webhook payload'
        }
      });
    }

    const alerts = [];
    
    for (const result of results) {
      const normalizedAlert = {
        source: 'splunk',
        externalId: result.sid || result._serial,
        timestamp: new Date(result._time || Date.now()),
        severity: mapSplunkSeverity(result.urgency || result.severity),
        message: result.title || result.message || result.search,
        asset: result.host || result.src || result.dest || 'unknown',
        correlationId: result.incident_id || result.correlation_id,
        tags: result.tag ? [result.tag] : [],
        category: result.category || 'security',
        sourceIP: result.src,
        destIP: result.dest,
        protocol: result.protocol,
        port: result.dest_port ? parseInt(result.dest_port) : null,
        raw: result
      };

      alerts.push(normalizedAlert);
    }

    const savedAlerts = await Alert.insertMany(alerts);

    // Emit real-time updates
    const io = req.app.get('io');
    savedAlerts.forEach(alert => {
      io.to('siem').emit('alert:new', alert);
    });

    res.json({
      message: `Processed ${savedAlerts.length} alerts from Splunk`,
      processed: savedAlerts.length
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'WEBHOOK_ERROR',
        message: 'Failed to process Splunk webhook'
      }
    });
  }
});

// Webhook endpoint for QRadar
router.post('/webhook/qradar', async (req, res) => {
  try {
    const { offense } = req.body;
    
    if (!offense) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Invalid QRadar webhook payload'
        }
      });
    }

    const normalizedAlert = {
      source: 'qradar',
      externalId: offense.id?.toString(),
      timestamp: new Date(offense.start_time || Date.now()),
      severity: mapQRadarSeverity(offense.magnitude || offense.severity),
      message: offense.description || offense.offense_type,
      asset: offense.offense_source || offense.source_address_ids?.[0] || 'unknown',
      correlationId: offense.id?.toString(),
      tags: offense.categories || [],
      category: 'security',
      sourceIP: offense.source_address_ids?.[0],
      destIP: offense.destination_address_ids?.[0],
      raw: offense
    };

    const alert = await Alert.create(normalizedAlert);

    // Emit real-time update
    req.app.get('io').to('siem').emit('alert:new', alert);

    res.json({
      message: 'QRadar offense processed successfully',
      alert: alert._id
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'WEBHOOK_ERROR',
        message: 'Failed to process QRadar webhook'
      }
    });
  }
});

// Helper functions
const mapSplunkSeverity = (severity) => {
  const severityMap = {
    'informational': 'low',
    'low': 'low',
    'medium': 'medium',
    'high': 'high',
    'critical': 'critical',
    'info': 'low',
    'warn': 'medium',
    'error': 'high',
    'fatal': 'critical'
  };
  
  return severityMap[severity?.toLowerCase()] || 'medium';
};

const mapQRadarSeverity = (magnitude) => {
  if (magnitude >= 8) return 'critical';
  if (magnitude >= 6) return 'high';
  if (magnitude >= 4) return 'medium';
  return 'low';
};

module.exports = router;