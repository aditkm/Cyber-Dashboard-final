const express = require('express');
const Joi = require('joi');
const Integration = require('../models/Integration');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const router = express.Router();

const integrationSchema = Joi.object({
  name: Joi.string().required(),
  type: Joi.string().valid(
    'splunk', 'qradar', 'servicenow', 'okta', 'crowdstrike', 'sentinelone',
    'qualys', 'tenable', 'onetrust', 'bigid', 'webhook'
  ).required(),
  baseUrl: Joi.string().uri().required(),
  authType: Joi.string().valid('apiKey', 'oauth', 'basic', 'bearer').required(),
  config: Joi.object().default({}),
  rateLimitPolicy: Joi.string().default('100/min'),
  enabled: Joi.boolean().default(true)
});

const integrationUpdateSchema = integrationSchema.fork(['name', 'type', 'baseUrl', 'authType'], (schema) => schema.optional());

// Get integrations
router.get('/', requirePermissions(['integrations:read']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 25;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.q) {
      filter.$or = [
        { name: new RegExp(req.query.q, 'i') },
        { type: new RegExp(req.query.q, 'i') }
      ];
    }

    const [integrations, total] = await Promise.all([
      Integration.find(filter)
        .select('-credentials') // Don't return sensitive credentials
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Integration.countDocuments(filter)
    ]);

    res.json({
      data: integrations,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Integrations fetch error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATIONS_FETCH_ERROR',
        message: 'Failed to fetch integrations'
      }
    });
  }
});

// Get single integration
router.get('/:id', requirePermissions(['integrations:read']), async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id)
      .select('-credentials'); // Don't return sensitive credentials
    
    if (!integration) {
      return res.status(404).json({
        error: {
          code: 'INTEGRATION_NOT_FOUND',
          message: 'Integration not found'
        }
      });
    }

    res.json(integration);

  } catch (error) {
    logger.error('Integration fetch error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_FETCH_ERROR',
        message: 'Failed to fetch integration'
      }
    });
  }
});

// Create integration
router.post('/', requirePermissions(['integrations:write']), async (req, res) => {
  try {
    const { error, value } = integrationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    // Extract credentials from request body
    const { credentials, ...integrationData } = req.body;

    const integration = new Integration({
      ...value,
      credentials: credentials || {},
      status: 'inactive',
      createdBy: req.user._id
    });

    await integration.save();

    await createAuditLog(
      req.user._id,
      'INTEGRATION_CREATED',
      'Integration',
      integration._id,
      null,
      { ...integration.toObject(), credentials: '[REDACTED]' },
      'info'
    );

    // Return without credentials
    const responseData = integration.toObject();
    delete responseData.credentials;

    res.status(201).json({
      message: 'Integration created successfully',
      integration: responseData
    });

  } catch (error) {
    logger.error('Integration create error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_CREATE_ERROR',
        message: 'Failed to create integration'
      }
    });
  }
});

// Update integration
router.patch('/:id', requirePermissions(['integrations:write']), async (req, res) => {
  try {
    const { error, value } = integrationUpdateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const integration = await Integration.findById(req.params.id);
    if (!integration) {
      return res.status(404).json({
        error: {
          code: 'INTEGRATION_NOT_FOUND',
          message: 'Integration not found'
        }
      });
    }

    const beforeData = { ...integration.toObject(), credentials: '[REDACTED]' };

    // Extract credentials from request body if provided
    const { credentials, ...updateData } = req.body;
    
    Object.assign(integration, value);
    if (credentials) {
      integration.credentials = { ...integration.credentials, ...credentials };
    }
    integration.updatedBy = req.user._id;

    await integration.save();

    await createAuditLog(
      req.user._id,
      'INTEGRATION_UPDATED',
      'Integration',
      integration._id,
      beforeData,
      { ...integration.toObject(), credentials: '[REDACTED]' },
      'info'
    );

    // Return without credentials
    const responseData = integration.toObject();
    delete responseData.credentials;

    res.json({
      message: 'Integration updated successfully',
      integration: responseData
    });

  } catch (error) {
    logger.error('Integration update error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_UPDATE_ERROR',
        message: 'Failed to update integration'
      }
    });
  }
});

// Delete integration
router.delete('/:id', requirePermissions(['integrations:write']), async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) {
      return res.status(404).json({
        error: {
          code: 'INTEGRATION_NOT_FOUND',
          message: 'Integration not found'
        }
      });
    }

    await Integration.findByIdAndDelete(req.params.id);

    await createAuditLog(
      req.user._id,
      'INTEGRATION_DELETED',
      'Integration',
      integration._id,
      { ...integration.toObject(), credentials: '[REDACTED]' },
      null,
      'warn'
    );

    res.json({
      message: 'Integration deleted successfully'
    });

  } catch (error) {
    logger.error('Integration delete error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_DELETE_ERROR',
        message: 'Failed to delete integration'
      }
    });
  }
});

// Test integration connection
router.post('/:id/test', requirePermissions(['integrations:write']), async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) {
      return res.status(404).json({
        error: {
          code: 'INTEGRATION_NOT_FOUND',
          message: 'Integration not found'
        }
      });
    }

    // Test connection based on integration type
    const testResult = await testIntegrationConnection(integration);

    // Update integration status based on test result
    integration.status = testResult.success ? 'active' : 'error';
    integration.lastSyncAt = new Date();
    await integration.save();

    await createAuditLog(
      req.user._id,
      'INTEGRATION_TESTED',
      'Integration',
      integration._id,
      null,
      { success: testResult.success, message: testResult.message },
      testResult.success ? 'info' : 'warn'
    );

    res.json({
      message: 'Integration test completed',
      success: testResult.success,
      details: testResult.message,
      status: integration.status
    });

  } catch (error) {
    logger.error('Integration test error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_TEST_ERROR',
        message: 'Failed to test integration'
      }
    });
  }
});

// Sync integration data
router.post('/:id/sync', requirePermissions(['integrations:write']), async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) {
      return res.status(404).json({
        error: {
          code: 'INTEGRATION_NOT_FOUND',
          message: 'Integration not found'
        }
      });
    }

    if (integration.status !== 'active') {
      return res.status(400).json({
        error: {
          code: 'INTEGRATION_INACTIVE',
          message: 'Integration is not active'
        }
      });
    }

    // Trigger sync based on integration type
    const syncResult = await syncIntegrationData(integration);

    // Update last sync time
    integration.lastSyncAt = new Date();
    await integration.save();

    await createAuditLog(
      req.user._id,
      'INTEGRATION_SYNCED',
      'Integration',
      integration._id,
      null,
      syncResult,
      'info'
    );

    res.json({
      message: 'Integration sync completed',
      ...syncResult
    });

  } catch (error) {
    logger.error('Integration sync error:', error);
    res.status(500).json({
      error: {
        code: 'INTEGRATION_SYNC_ERROR',
        message: 'Failed to sync integration'
      }
    });
  }
});

// Helper functions
async function testIntegrationConnection(integration) {
  try {
    const axios = require('axios');
    
    // Build request config based on auth type
    const config = {
      timeout: 10000,
      headers: {}
    };

    switch (integration.authType) {
      case 'apiKey':
        config.headers['Authorization'] = `Bearer ${integration.credentials.apiKey}`;
        break;
      case 'basic':
        const auth = Buffer.from(`${integration.credentials.username}:${integration.credentials.password}`).toString('base64');
        config.headers['Authorization'] = `Basic ${auth}`;
        break;
      case 'bearer':
        config.headers['Authorization'] = `Bearer ${integration.credentials.token}`;
        break;
    }

    // Test endpoint based on integration type
    let testEndpoint = '/health';
    switch (integration.type) {
      case 'splunk':
        testEndpoint = '/services/server/info';
        break;
      case 'qradar':
        testEndpoint = '/api/system/about';
        break;
      case 'servicenow':
        testEndpoint = '/api/now/table/sys_user?sysparm_limit=1';
        break;
      case 'crowdstrike':
        testEndpoint = '/sensors/queries/sensors/v1?limit=1';
        break;
      case 'sentinelone':
        testEndpoint = '/web/api/v2.1/system/status';
        break;
    }

    const response = await axios.get(`${integration.baseUrl}${testEndpoint}`, config);
    
    return {
      success: response.status >= 200 && response.status < 300,
      message: `Connection successful (${response.status})`
    };

  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Connection failed'
    };
  }
}

async function syncIntegrationData(integration) {
  // This would implement actual sync logic based on integration type
  // For now, return a mock result
  return {
    recordsSynced: 0,
    errors: [],
    startedAt: new Date(),
    completedAt: new Date()
  };
}

module.exports = router;