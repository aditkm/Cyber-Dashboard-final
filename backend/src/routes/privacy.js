const express = require('express');
const Joi = require('joi');
const DSAR = require('../models/DSAR');
const Consent = require('../models/Consent');
const DataAsset = require('../models/DataAsset');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const router = express.Router();

const dsarSchema = Joi.object({
  requester: Joi.object({
    name: Joi.string().required(),
    email: Joi.string().email().required(),
    country: Joi.string().required(),
    identifier: Joi.string().required()
  }).required(),
  type: Joi.string().valid('access', 'delete', 'rectify', 'export').required(),
  linkedSystems: Joi.array().items(Joi.string()).default([]),
  notes: Joi.array().items(Joi.object({
    author: Joi.string().required(),
    text: Joi.string().required(),
    timestamp: Joi.date().default(Date.now)
  })).default([])
});

const consentSchema = Joi.object({
  subjectId: Joi.string().required(),
  subjectEmail: Joi.string().email().required(),
  channel: Joi.string().valid('web', 'mobile_app', 'email', 'phone').required(),
  purpose: Joi.string().required(),
  granted: Joi.boolean().required(),
  version: Joi.string().default('1.0')
});

const dataAssetSchema = Joi.object({
  name: Joi.string().required(),
  owner: Joi.string().required(),
  dataTypes: Joi.array().items(Joi.string()).required(),
  systems: Joi.array().items(Joi.string()).required(),
  riskLevel: Joi.string().valid('low', 'medium', 'high', 'critical').required(),
  retention: Joi.string().required(),
  tags: Joi.array().items(Joi.string()).default([])
});

// DSAR Routes

// Get DSARs
router.get('/dsar', requirePermissions(['privacy:read']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 25;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.from || req.query.to) {
      filter.submittedAt = {};
      if (req.query.from) filter.submittedAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.submittedAt.$lte = new Date(req.query.to);
    }
    if (req.query.q) {
      filter.$or = [
        { 'requester.name': new RegExp(req.query.q, 'i') },
        { 'requester.email': new RegExp(req.query.q, 'i') },
        { 'requester.identifier': new RegExp(req.query.q, 'i') }
      ];
    }

    const [dsars, total] = await Promise.all([
      DSAR.find(filter)
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit),
      DSAR.countDocuments(filter)
    ]);

    res.json({
      data: dsars,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('DSARs fetch error:', error);
    res.status(500).json({
      error: {
        code: 'DSARS_FETCH_ERROR',
        message: 'Failed to fetch DSARs'
      }
    });
  }
});

// Create DSAR
router.post('/dsar', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const { error, value } = dsarSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    // Calculate due date (30 days for GDPR)
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + 30);

    const dsar = new DSAR({
      ...value,
      status: 'submitted',
      submittedAt: new Date(),
      dueAt
    });

    await dsar.save();

    await createAuditLog(
      req.user._id,
      'DSAR_CREATED',
      'DSAR',
      dsar._id,
      null,
      dsar.toObject(),
      'info'
    );

    res.status(201).json({
      message: 'DSAR created successfully',
      dsar
    });

  } catch (error) {
    logger.error('DSAR create error:', error);
    res.status(500).json({
      error: {
        code: 'DSAR_CREATE_ERROR',
        message: 'Failed to create DSAR'
      }
    });
  }
});

// Update DSAR
router.patch('/dsar/:id', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const updateSchema = Joi.object({
      status: Joi.string().valid('submitted', 'in_review', 'completed', 'rejected'),
      linkedSystems: Joi.array().items(Joi.string()),
      notes: Joi.array().items(Joi.object({
        author: Joi.string().required(),
        text: Joi.string().required(),
        timestamp: Joi.date().default(Date.now)
      }))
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

    const dsar = await DSAR.findById(req.params.id);
    if (!dsar) {
      return res.status(404).json({
        error: {
          code: 'DSAR_NOT_FOUND',
          message: 'DSAR not found'
        }
      });
    }

    const beforeData = dsar.toObject();

    Object.assign(dsar, value);
    await dsar.save();

    await createAuditLog(
      req.user._id,
      'DSAR_UPDATED',
      'DSAR',
      dsar._id,
      beforeData,
      dsar.toObject(),
      'info'
    );

    res.json({
      message: 'DSAR updated successfully',
      dsar
    });

  } catch (error) {
    logger.error('DSAR update error:', error);
    res.status(500).json({
      error: {
        code: 'DSAR_UPDATE_ERROR',
        message: 'Failed to update DSAR'
      }
    });
  }
});

// Consent Routes

// Get consents
router.get('/consent', requirePermissions(['privacy:read']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 25;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;
    if (req.query.purpose) filter.purpose = new RegExp(req.query.purpose, 'i');
    if (req.query.channel) filter.channel = req.query.channel;
    if (req.query.granted !== undefined) filter.granted = req.query.granted === 'true';
    if (req.query.q) {
      filter.$or = [
        { subjectEmail: new RegExp(req.query.q, 'i') },
        { purpose: new RegExp(req.query.q, 'i') }
      ];
    }

    const [consents, total] = await Promise.all([
      Consent.find(filter)
        .sort({ grantedAt: -1 })
        .skip(skip)
        .limit(limit),
      Consent.countDocuments(filter)
    ]);

    res.json({
      data: consents,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Consents fetch error:', error);
    res.status(500).json({
      error: {
        code: 'CONSENTS_FETCH_ERROR',
        message: 'Failed to fetch consents'
      }
    });
  }
});

// Create consent
router.post('/consent', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const { error, value } = consentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const consent = new Consent({
      ...value,
      grantedAt: new Date(),
      revokedAt: value.granted ? null : new Date()
    });

    await consent.save();

    await createAuditLog(
      req.user._id,
      'CONSENT_RECORDED',
      'Consent',
      consent._id,
      null,
      consent.toObject(),
      'info'
    );

    res.status(201).json({
      message: 'Consent recorded successfully',
      consent
    });

  } catch (error) {
    logger.error('Consent create error:', error);
    res.status(500).json({
      error: {
        code: 'CONSENT_CREATE_ERROR',
        message: 'Failed to record consent'
      }
    });
  }
});

// Update consent
router.patch('/consent/:id', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const updateSchema = Joi.object({
      granted: Joi.boolean().required()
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

    const consent = await Consent.findById(req.params.id);
    if (!consent) {
      return res.status(404).json({
        error: {
          code: 'CONSENT_NOT_FOUND',
          message: 'Consent not found'
        }
      });
    }

    const beforeData = consent.toObject();

    consent.granted = value.granted;
    consent.revokedAt = value.granted ? null : new Date();
    await consent.save();

    await createAuditLog(
      req.user._id,
      value.granted ? 'CONSENT_GRANTED' : 'CONSENT_REVOKED',
      'Consent',
      consent._id,
      beforeData,
      consent.toObject(),
      'info'
    );

    res.json({
      message: 'Consent updated successfully',
      consent
    });

  } catch (error) {
    logger.error('Consent update error:', error);
    res.status(500).json({
      error: {
        code: 'CONSENT_UPDATE_ERROR',
        message: 'Failed to update consent'
      }
    });
  }
});

// Data Assets Routes

// Get data assets
router.get('/assets', requirePermissions(['privacy:read']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 25;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.owner) filter.owner = new RegExp(req.query.owner, 'i');
    if (req.query.riskLevel) filter.riskLevel = req.query.riskLevel;
    if (req.query.q) {
      filter.$or = [
        { name: new RegExp(req.query.q, 'i') },
        { owner: new RegExp(req.query.q, 'i') },
        { dataTypes: { $in: [new RegExp(req.query.q, 'i')] } }
      ];
    }

    const [assets, total] = await Promise.all([
      DataAsset.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      DataAsset.countDocuments(filter)
    ]);

    res.json({
      data: assets,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Data assets fetch error:', error);
    res.status(500).json({
      error: {
        code: 'ASSETS_FETCH_ERROR',
        message: 'Failed to fetch data assets'
      }
    });
  }
});

// Create data asset
router.post('/assets', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const { error, value } = dataAssetSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const asset = new DataAsset({
      ...value,
      lastAudited: new Date()
    });

    await asset.save();

    await createAuditLog(
      req.user._id,
      'DATA_ASSET_CREATED',
      'DataAsset',
      asset._id,
      null,
      asset.toObject(),
      'info'
    );

    res.status(201).json({
      message: 'Data asset created successfully',
      asset
    });

  } catch (error) {
    logger.error('Data asset create error:', error);
    res.status(500).json({
      error: {
        code: 'ASSET_CREATE_ERROR',
        message: 'Failed to create data asset'
      }
    });
  }
});

// Update data asset
router.patch('/assets/:id', requirePermissions(['privacy:write']), async (req, res) => {
  try {
    const { error, value } = dataAssetSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const asset = await DataAsset.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({
        error: {
          code: 'ASSET_NOT_FOUND',
          message: 'Data asset not found'
        }
      });
    }

    const beforeData = asset.toObject();

    Object.assign(asset, value);
    await asset.save();

    await createAuditLog(
      req.user._id,
      'DATA_ASSET_UPDATED',
      'DataAsset',
      asset._id,
      beforeData,
      asset.toObject(),
      'info'
    );

    res.json({
      message: 'Data asset updated successfully',
      asset
    });

  } catch (error) {
    logger.error('Data asset update error:', error);
    res.status(500).json({
      error: {
        code: 'ASSET_UPDATE_ERROR',
        message: 'Failed to update data asset'
      }
    });
  }
});

module.exports = router;