// --- DEBUG LINE ---
console.log("--- AUDIT.JS FILE IS RUNNING ---");

const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

const auditMiddleware = (req, res, next) => {
  req.requestId = Math.random().toString(36).substring(2, 15);
  
  const originalSend = res.json;
  res.json = function(data) {
    res.locals.responseData = data;
    return originalSend.call(this, data);
  };

  res.on('finish', async () => {
    try {
      const auditableActions = ['POST', 'PATCH', 'PUT', 'DELETE'];
      const auditablePaths = ['/api/v1/users', '/api/v1/grc', '/api/v1/siem', '/api/v1/edr', '/api/v1/vuln', '/api/v1/privacy'];
      
      if (!auditableActions.includes(req.method) || 
          !auditablePaths.some(path => req.path.startsWith(path))) {
        return;
      }

      const severity = res.statusCode >= 400 ? 'warn' : 'info';
      const action = `${req.method} ${req.path}`;
      
      const auditData = {
        actorId: req.user?._id,
        actorEmail: req.user?.email,
        action,
        entityType: extractEntityType(req.path),
        entityId: req.params.id || 'bulk',
        severity,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        requestId: req.requestId,
        module: extractModule(req.path)
      };

      if (req.method !== 'GET' && req.body) {
        auditData.after = sanitizeData(req.body);
      }

      await AuditLog.create(auditData);
    } catch (error) {
      logger.error('Audit logging error:', error);
    }
  });

  next();
};

const createAuditLog = async (actorId, action, entityType, entityId, before = null, after = null, severity = 'info') => {
  try {
    await AuditLog.create({
      actorId,
      action,
      entityType,
      entityId: entityId?.toString(),
      before: sanitizeData(before),
      after: sanitizeData(after),
      severity
    });
  } catch (error) {
    logger.error('Manual audit log creation error:', error);
  }
};

const extractEntityType = (path) => {
  if (path.includes('/users')) return 'User';
  if (path.includes('/grc/risks')) return 'Risk';
  if (path.includes('/grc/policies')) return 'Policy';
  if (path.includes('/grc/audits')) return 'Audit';
  if (path.includes('/siem/alerts')) return 'Alert';
  if (path.includes('/edr/devices')) return 'Device';
  if (path.includes('/edr/threats')) return 'Threat';
  if (path.includes('/vuln')) return 'Vulnerability';
  if (path.includes('/privacy/dsar')) return 'DSAR';
  if (path.includes('/privacy/consent')) return 'Consent';
  return 'Unknown';
};

const extractModule = (path) => {
  if (path.includes('/users')) return 'Users';
  if (path.includes('/grc')) return 'GRC';
  if (path.includes('/siem')) return 'SIEM';
  if (path.includes('/edr')) return 'EDR';
  if (path.includes('/vuln')) return 'Vulnerabilities';
  if (path.includes('/privacy')) return 'Privacy';
  if (path.includes('/audit')) return 'Audit';
  if (path.includes('/dashboard')) return 'Dashboard';
  return 'System';
};

const sanitizeData = (data) => {
  if (!data) return null;
  const sanitized = JSON.parse(JSON.stringify(data));
  const sensitiveFields = ['password', 'passwordHash', 'token', 'secret', 'key'];
  const removeSensitiveFields = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    for (const key in obj) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object') {
        removeSensitiveFields(obj[key]);
      }
    }
  };
  removeSensitiveFields(sanitized);
  return sanitized;
};

module.exports = { auditMiddleware, createAuditLog };
