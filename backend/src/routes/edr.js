const express = require('express');
const Joi = require('joi');
const Device = require('../models/Device');
const Threat = require('../models/Threat');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const router = express.Router();

const deviceQuerySchema = Joi.object({
  status: Joi.string().valid('healthy', 'isolated', 'offline', 'compromised', 'unknown'),
  vendor: Joi.string().valid('crowdstrike', 'sentinelone', 'defender', 'carbon_black'),
  q: Joi.string(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25)
});

const threatQuerySchema = Joi.object({
  status: Joi.string().valid('open', 'mitigated', 'false_positive'),
  severity: Joi.string().valid('low', 'medium', 'high', 'critical'),
  vendor: Joi.string().valid('crowdstrike', 'sentinelone', 'defender', 'carbon_black'),
  from: Joi.date().iso(),
  to: Joi.date().iso(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25)
});

// Get devices
router.get('/devices', requirePermissions(['edr:read']), async (req, res) => {
  try {
    const { error, value } = deviceQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { status, vendor, q, page, limit } = value;

    // Build filter
    const filter = {};
    if (status) filter.status = status;
    if (vendor) filter.vendor = vendor;
    if (q) {
      filter.$or = [
        { hostname: new RegExp(q, 'i') },
        { ip: new RegExp(q, 'i') },
        { user: new RegExp(q, 'i') }
      ];
    }

    const skip = (page - 1) * limit;
    
    const [devices, total] = await Promise.all([
      Device.find(filter)
        .populate('isolatedBy', 'firstName lastName email')
        .sort({ lastSeenAt: -1 })
        .skip(skip)
        .limit(limit),
      Device.countDocuments(filter)
    ]);

    res.json({
      data: devices,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Devices fetch error:', error);
    res.status(500).json({
      error: {
        code: 'DEVICES_FETCH_ERROR',
        message: 'Failed to fetch devices'
      }
    });
  }
});

// Get single device
router.get('/devices/:id', requirePermissions(['edr:read']), async (req, res) => {
  try {
    const device = await Device.findById(req.params.id)
      .populate('isolatedBy', 'firstName lastName email');
    
    if (!device) {
      return res.status(404).json({
        error: {
          code: 'DEVICE_NOT_FOUND',
          message: 'Device not found'
        }
      });
    }

    res.json(device);

  } catch (error) {
    logger.error('Device fetch error:', error);
    res.status(500).json({
      error: {
        code: 'DEVICE_FETCH_ERROR',
        message: 'Failed to fetch device'
      }
    });
  }
});

// Isolate device
router.post('/devices/:id/isolate', requirePermissions(['edr:act']), async (req, res) => {
  try {
    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({
        error: {
          code: 'DEVICE_NOT_FOUND',
          message: 'Device not found'
        }
      });
    }

    if (device.isolated) {
      return res.status(400).json({
        error: {
          code: 'DEVICE_ALREADY_ISOLATED',
          message: 'Device is already isolated'
        }
      });
    }

    const beforeData = device.toObject();

    // Update device status
    device.isolated = true;
    device.isolatedAt = new Date();
    device.isolatedBy = req.user._id;
    device.status = 'isolated';
    
    await device.save();

    // TODO: Call vendor API to actually isolate the device
    // await isolateDeviceVendorAPI(device.vendor, device.deviceId);

    await createAuditLog(
      req.user._id,
      'DEVICE_ISOLATED',
      'Device',
      device._id,
      beforeData,
      device.toObject(),
      'warn'
    );

    // Emit real-time update
    req.app.get('io').to('edr').emit('device:isolated', {
      id: device._id,
      hostname: device.hostname,
      isolatedBy: req.user._id,
      isolatedAt: device.isolatedAt
    });

    res.json({
      message: 'Device isolated successfully',
      device
    });

  } catch (error) {
    logger.error('Device isolate error:', error);
    res.status(500).json({
      error: {
        code: 'DEVICE_ISOLATE_ERROR',
        message: 'Failed to isolate device'
      }
    });
  }
});

// Release device from isolation
router.post('/devices/:id/release', requirePermissions(['edr:act']), async (req, res) => {
  try {
    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({
        error: {
          code: 'DEVICE_NOT_FOUND',
          message: 'Device not found'
        }
      });
    }

    if (!device.isolated) {
      return res.status(400).json({
        error: {
          code: 'DEVICE_NOT_ISOLATED',
          message: 'Device is not isolated'
        }
      });
    }

    const beforeData = device.toObject();

    // Update device status
    device.isolated = false;
    device.isolatedAt = null;
    device.isolatedBy = null;
    device.status = 'healthy';
    
    await device.save();

    // TODO: Call vendor API to actually release the device
    // await releaseDeviceVendorAPI(device.vendor, device.deviceId);

    await createAuditLog(
      req.user._id,
      'DEVICE_RELEASED',
      'Device',
      device._id,
      beforeData,
      device.toObject(),
      'info'
    );

    // Emit real-time update
    req.app.get('io').to('edr').emit('device:released', {
      id: device._id,
      hostname: device.hostname,
      releasedBy: req.user._id,
      releasedAt: new Date()
    });

    res.json({
      message: 'Device released successfully',
      device
    });

  } catch (error) {
    logger.error('Device release error:', error);
    res.status(500).json({
      error: {
        code: 'DEVICE_RELEASE_ERROR',
        message: 'Failed to release device'
      }
    });
  }
});

// Get threats
router.get('/threats', requirePermissions(['edr:read']), async (req, res) => {
  try {
    const { error, value } = threatQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { status, severity, vendor, from, to, page, limit } = value;

    // Build filter
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (vendor) filter.vendor = vendor;
    
    if (from || to) {
      filter.detectedAt = {};
      if (from) filter.detectedAt.$gte = from;
      if (to) filter.detectedAt.$lte = to;
    }

    const skip = (page - 1) * limit;
    
    const [threats, total] = await Promise.all([
      Threat.find(filter)
        .populate('deviceId', 'hostname ip os')
        .sort({ detectedAt: -1 })
        .skip(skip)
        .limit(limit),
      Threat.countDocuments(filter)
    ]);

    res.json({
      data: threats,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Threats fetch error:', error);
    res.status(500).json({
      error: {
        code: 'THREATS_FETCH_ERROR',
        message: 'Failed to fetch threats'
      }
    });
  }
});

// Get single threat
router.get('/threats/:id', requirePermissions(['edr:read']), async (req, res) => {
  try {
    const threat = await Threat.findById(req.params.id)
      .populate('deviceId', 'hostname ip os vendor');
    
    if (!threat) {
      return res.status(404).json({
        error: {
          code: 'THREAT_NOT_FOUND',
          message: 'Threat not found'
        }
      });
    }

    res.json(threat);

  } catch (error) {
    logger.error('Threat fetch error:', error);
    res.status(500).json({
      error: {
        code: 'THREAT_FETCH_ERROR',
        message: 'Failed to fetch threat'
      }
    });
  }
});

// Update threat status
router.patch('/threats/:id', requirePermissions(['edr:write']), async (req, res) => {
  try {
    const updateSchema = Joi.object({
      status: Joi.string().valid('open', 'mitigated', 'false_positive').required()
    });

    const { error, value } = updateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const threat = await Threat.findById(req.params.id);
    if (!threat) {
      return res.status(404).json({
        error: {
          code: 'THREAT_NOT_FOUND',
          message: 'Threat not found'
        }
      });
    }

    const beforeData = threat.toObject();

    threat.status = value.status;
    if (value.status === 'mitigated') {
      threat.resolvedAt = new Date();
    }
    
    await threat.save();

    await createAuditLog(
      req.user._id,
      'THREAT_STATUS_UPDATED',
      'Threat',
      threat._id,
      beforeData,
      threat.toObject(),
      'info'
    );

    // Emit real-time update
    req.app.get('io').to('edr').emit('threat:updated', {
      id: threat._id,
      status: threat.status,
      updatedBy: req.user._id
    });

    res.json({
      message: 'Threat status updated successfully',
      threat
    });

  } catch (error) {
    logger.error('Threat update error:', error);
    res.status(500).json({
      error: {
        code: 'THREAT_UPDATE_ERROR',
        message: 'Failed to update threat'
      }
    });
  }
});

// Webhook endpoint for SentinelOne
router.post('/webhook/sentinelone', async (req, res) => {
  try {
    // TODO: Verify webhook signature
    const { data } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Invalid SentinelOne webhook payload'
        }
      });
    }

    const processedThreats = [];
    
    for (const item of data) {
      try {
        const normalizedThreat = normalizeSentinelOneThreat(item);
        if (normalizedThreat) {
          processedThreats.push(normalizedThreat);
        }
      } catch (error) {
        logger.error('Failed to process SentinelOne threat:', error);
      }
    }

    if (processedThreats.length > 0) {
      await Threat.insertMany(processedThreats, { ordered: false });
      
      // Emit real-time updates
      const io = req.app.get('io');
      processedThreats.forEach(threat => {
        io.to('edr').emit('threat:new', threat);
      });
    }

    res.json({
      message: `Processed ${processedThreats.length} threats from SentinelOne`,
      processed: processedThreats.length
    });

  } catch (error) {
    logger.error('SentinelOne webhook error:', error);
    res.status(500).json({
      error: {
        code: 'WEBHOOK_ERROR',
        message: 'Failed to process SentinelOne webhook'
      }
    });
  }
});

// Webhook endpoint for CrowdStrike
router.post('/webhook/crowdstrike', async (req, res) => {
  try {
    // TODO: Verify webhook signature
    const { resources } = req.body;
    
    if (!resources || !Array.isArray(resources)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Invalid CrowdStrike webhook payload'
        }
      });
    }

    const processedThreats = [];
    
    for (const resource of resources) {
      try {
        const normalizedThreat = normalizeCrowdStrikeThreat(resource);
        if (normalizedThreat) {
          processedThreats.push(normalizedThreat);
        }
      } catch (error) {
        logger.error('Failed to process CrowdStrike threat:', error);
      }
    }

    if (processedThreats.length > 0) {
      await Threat.insertMany(processedThreats, { ordered: false });
      
      // Emit real-time updates
      const io = req.app.get('io');
      processedThreats.forEach(threat => {
        io.to('edr').emit('threat:new', threat);
      });
    }

    res.json({
      message: `Processed ${processedThreats.length} threats from CrowdStrike`,
      processed: processedThreats.length
    });

  } catch (error) {
    logger.error('CrowdStrike webhook error:', error);
    res.status(500).json({
      error: {
        code: 'WEBHOOK_ERROR',
        message: 'Failed to process CrowdStrike webhook'
      }
    });
  }
});

// Helper functions
function normalizeSentinelOneThreat(raw) {
  return {
    vendor: 'sentinelone',
    threatId: raw.id || raw.threatId,
    deviceId: raw.agentId,
    severity: mapSentinelOneSeverity(raw.threatLevel || raw.severity),
    type: raw.threatName || raw.classification,
    status: 'open',
    indicators: raw.indicators || [],
    detectedAt: new Date(raw.createdAt || raw.detectedAt || Date.now()),
    raw
  };
}

function normalizeCrowdStrikeThreat(raw) {
  return {
    vendor: 'crowdstrike',
    threatId: raw.detection_id || raw.id,
    deviceId: raw.device?.device_id,
    severity: mapCrowdStrikeSeverity(raw.max_severity || raw.severity),
    type: raw.behaviors?.[0]?.tactic || raw.threat_type,
    status: 'open',
    indicators: raw.behaviors || [],
    detectedAt: new Date(raw.first_behavior || raw.created_timestamp || Date.now()),
    raw
  };
}

function mapSentinelOneSeverity(level) {
  const severityMap = {
    'low': 'low',
    'medium': 'medium',
    'high': 'high',
    'critical': 'critical'
  };
  return severityMap[level?.toLowerCase()] || 'medium';
}

function mapCrowdStrikeSeverity(severity) {
  if (severity >= 80) return 'critical';
  if (severity >= 60) return 'high';
  if (severity >= 40) return 'medium';
  return 'low';
}

module.exports = router;