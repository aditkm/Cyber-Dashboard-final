const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const Joi = require('joi');
const fs = require('fs');
const path = require('path');
const Vulnerability = require('../models/Vulnerability');
const { requirePermissions } = require('../middleware/auth');
const { createAuditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.json'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and JSON files are allowed'));
    }
  }
});

const vulnQuerySchema = Joi.object({
  severity: Joi.string().valid('low', 'medium', 'high', 'critical'),
  status: Joi.string().valid('open', 'fixed', 'risk_accepted', 'false_positive'),
  cve: Joi.string(),
  asset: Joi.string(),
  from: Joi.date().iso(),
  to: Joi.date().iso(),
  q: Joi.string(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25)
});

// Get vulnerabilities
router.get('/list', requirePermissions(['vuln:read']), async (req, res) => {
  try {
    const { error, value } = vulnQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { severity, status, cve, asset, from, to, q, page, limit } = value;

    // Build filter
    const filter = {};
    
    if (severity) filter.severity = severity;
    if (status) filter.status = status;
    if (cve) filter.cveId = new RegExp(cve, 'i');
    if (asset) filter.asset = new RegExp(asset, 'i');
    
    if (from || to) {
      filter.detectedAt = {};
      if (from) filter.detectedAt.$gte = from;
      if (to) filter.detectedAt.$lte = to;
    }
    
    if (q) {
      filter.$or = [
        { title: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { asset: new RegExp(q, 'i') },
        { cveId: new RegExp(q, 'i') }
      ];
    }

    const skip = (page - 1) * limit;
    
    const [vulnerabilities, total] = await Promise.all([
      Vulnerability.find(filter)
        .populate('assignedTo', 'firstName lastName email')
        .sort({ detectedAt: -1 })
        .skip(skip)
        .limit(limit),
      Vulnerability.countDocuments(filter)
    ]);

    res.json({
      data: vulnerabilities,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    logger.error('Vulnerabilities fetch error:', error);
    res.status(500).json({
      error: {
        code: 'VULNS_FETCH_ERROR',
        message: 'Failed to fetch vulnerabilities'
      }
    });
  }
});

// Get single vulnerability
router.get('/:id', requirePermissions(['vuln:read']), async (req, res) => {
  try {
    const vulnerability = await Vulnerability.findById(req.params.id)
      .populate('assignedTo', 'firstName lastName email');
    
    if (!vulnerability) {
      return res.status(404).json({
        error: {
          code: 'VULN_NOT_FOUND',
          message: 'Vulnerability not found'
        }
      });
    }

    res.json(vulnerability);

  } catch (error) {
    logger.error('Vulnerability fetch error:', error);
    res.status(500).json({
      error: {
        code: 'VULN_FETCH_ERROR',
        message: 'Failed to fetch vulnerability'
      }
    });
  }
});

// Update vulnerability
router.patch('/:id', requirePermissions(['vuln:write']), async (req, res) => {
  try {
    const updateSchema = Joi.object({
      status: Joi.string().valid('open', 'fixed', 'risk_accepted', 'false_positive'),
      assignedTo: Joi.string(),
      dueDate: Joi.date().iso(),
      tags: Joi.array().items(Joi.string()),
      businessImpact: Joi.string(),
      remediation: Joi.object({
        effort: Joi.string().valid('low', 'medium', 'high'),
        priority: Joi.string().valid('low', 'medium', 'high', 'critical'),
        notes: Joi.string()
      })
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

    const vulnerability = await Vulnerability.findById(req.params.id);
    if (!vulnerability) {
      return res.status(404).json({
        error: {
          code: 'VULN_NOT_FOUND',
          message: 'Vulnerability not found'
        }
      });
    }

    const beforeData = vulnerability.toObject();

    Object.assign(vulnerability, value);
    await vulnerability.save();

    await createAuditLog(
      req.user._id,
      'VULNERABILITY_UPDATED',
      'Vulnerability',
      vulnerability._id,
      beforeData,
      vulnerability.toObject(),
      'info'
    );

    await vulnerability.populate('assignedTo', 'firstName lastName email');

    res.json({
      message: 'Vulnerability updated successfully',
      vulnerability
    });

  } catch (error) {
    logger.error('Vulnerability update error:', error);
    res.status(500).json({
      error: {
        code: 'VULN_UPDATE_ERROR',
        message: 'Failed to update vulnerability'
      }
    });
  }
});

// Upload vulnerability scan results
router.post('/upload', requirePermissions(['vuln:write']), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: {
          code: 'FILE_REQUIRED',
          message: 'File is required'
        }
      });
    }

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    
    let vulnerabilities = [];
    let errors = [];

    try {
      if (fileExt === '.csv') {
        vulnerabilities = await parseCSVFile(filePath);
      } else if (fileExt === '.json') {
        vulnerabilities = await parseJSONFile(filePath);
      }

      // Validate and process vulnerabilities
      const processedVulns = [];
      const batchId = new Date().toISOString();

      for (let i = 0; i < vulnerabilities.length; i++) {
        try {
          const vuln = await processVulnerability(vulnerabilities[i], req.user._id);
          if (vuln) {
            processedVulns.push(vuln);
          }
        } catch (error) {
          errors.push({
            row: i + 1,
            error: error.message,
            data: vulnerabilities[i]
          });
        }
      }

      // Bulk insert processed vulnerabilities
      let inserted = [];
      if (processedVulns.length > 0) {
        inserted = await Vulnerability.insertMany(processedVulns, { ordered: false });
      }

      await createAuditLog(
        req.user._id,
        'VULNERABILITIES_UPLOADED',
        'Vulnerability',
        batchId,
        null,
        {
          filename: req.file.originalname,
          total: vulnerabilities.length,
          accepted: inserted.length,
          rejected: errors.length
        },
        'info'
      );

      res.json({
        message: 'File processed successfully',
        batchId,
        total: vulnerabilities.length,
        accepted: inserted.length,
        rejected: errors.length,
        errors: errors.slice(0, 10) // Return first 10 errors
      });

    } finally {
      // Clean up uploaded file
      fs.unlink(filePath, (err) => {
        if (err) logger.error('Failed to delete uploaded file:', err);
      });
    }

  } catch (error) {
    logger.error('Vulnerability upload error:', error);
    res.status(500).json({
      error: {
        code: 'UPLOAD_ERROR',
        message: 'Failed to process uploaded file'
      }
    });
  }
});

// Get CVE information
router.get('/cve/:cveId', requirePermissions(['vuln:read']), async (req, res) => {
  try {
    const { cveId } = req.params;
    
    // Check cache first
    const CVECache = require('../models/CVECache');
    let cveData = await CVECache.findOne({ cveId });
    
    if (!cveData || isStale(cveData.lastFetchedAt)) {
      // Fetch from external API
      cveData = await fetchCVEData(cveId);
      
      if (cveData) {
        await CVECache.findOneAndUpdate(
          { cveId },
          { ...cveData, lastFetchedAt: new Date() },
          { upsert: true }
        );
      }
    }
    
    if (!cveData) {
      return res.status(404).json({
        error: {
          code: 'CVE_NOT_FOUND',
          message: 'CVE information not found'
        }
      });
    }

    res.json(cveData);

  } catch (error) {
    logger.error('CVE fetch error:', error);
    res.status(500).json({
      error: {
        code: 'CVE_FETCH_ERROR',
        message: 'Failed to fetch CVE information'
      }
    });
  }
});

// Helper functions
async function parseCSVFile(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', reject);
  });
}

async function parseJSONFile(filePath) {
  const data = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(data);
  return Array.isArray(parsed) ? parsed : [parsed];
}

async function processVulnerability(rawVuln, userId) {
  // Map common CSV/JSON fields to our schema
  const vuln = {
    source: rawVuln.source || 'upload',
    asset: rawVuln.asset || rawVuln.hostname || rawVuln.ip || 'unknown',
    cveId: rawVuln.cve || rawVuln.cveId || rawVuln.CVE,
    severity: normalizeSeverity(rawVuln.severity || rawVuln.risk),
    title: rawVuln.title || rawVuln.name || rawVuln.vulnerability,
    description: rawVuln.description || rawVuln.summary || '',
    detectedAt: rawVuln.detectedAt ? new Date(rawVuln.detectedAt) : new Date(),
    status: 'open',
    port: rawVuln.port ? parseInt(rawVuln.port) : null,
    protocol: rawVuln.protocol,
    service: rawVuln.service,
    references: rawVuln.references ? rawVuln.references.split(',') : [],
    tags: rawVuln.tags ? rawVuln.tags.split(',') : []
  };

  // Add CVSS if available
  if (rawVuln.cvss || rawVuln.cvssScore) {
    vuln.cvss = {
      score: parseFloat(rawVuln.cvss || rawVuln.cvssScore),
      version: rawVuln.cvssVersion || '3.1',
      vector: rawVuln.cvssVector || ''
    };
  }

  return vuln;
}

function normalizeSeverity(severity) {
  if (!severity) return 'medium';
  
  const sev = severity.toLowerCase();
  if (sev.includes('critical') || sev === '4') return 'critical';
  if (sev.includes('high') || sev === '3') return 'high';
  if (sev.includes('medium') || sev === '2') return 'medium';
  if (sev.includes('low') || sev === '1') return 'low';
  
  return 'medium';
}

async function fetchCVEData(cveId) {
  try {
    const axios = require('axios');
    const response = await axios.get(`https://cve.circl.lu/api/cve/${cveId}`, {
      timeout: 10000
    });
    
    if (response.data) {
      return {
        cveId,
        cvss: response.data.cvss,
        summary: response.data.summary,
        cwe: response.data.cwe,
        references: response.data.references || [],
        source: 'cve.circl.lu'
      };
    }
  } catch (error) {
    logger.error(`Failed to fetch CVE ${cveId}:`, error.message);
  }
  
  return null;
}

function isStale(lastFetchedAt) {
  const staleThreshold = 24 * 60 * 60 * 1000; // 24 hours
  return Date.now() - new Date(lastFetchedAt).getTime() > staleThreshold;
}

module.exports = router;