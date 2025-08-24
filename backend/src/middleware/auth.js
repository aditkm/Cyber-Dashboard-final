const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        error: {
          code: 'AUTH_TOKEN_MISSING',
          message: 'Access token is required'
        }
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gcda-secret-key');
    const user = await User.findById(decoded.userId).select('-passwordHash');
    
    if (!user) {
      return res.status(401).json({
        error: {
          code: 'AUTH_USER_NOT_FOUND',
          message: 'User not found'
        }
      });
    }

    if (user.status !== 'active') {
      return res.status(401).json({
        error: {
          code: 'AUTH_USER_INACTIVE',
          message: 'User account is inactive'
        }
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: {
          code: 'AUTH_TOKEN_INVALID',
          message: 'Invalid token'
        }
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: {
          code: 'AUTH_TOKEN_EXPIRED',
          message: 'Token expired'
        }
      });
    }

    res.status(500).json({
      error: {
        code: 'AUTH_ERROR',
        message: 'Authentication error'
      }
    });
  }
};

const requirePermissions = (permissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Authentication required'
        }
      });
    }

    const userPermissions = getUserPermissions(req.user.roles);
    const hasPermission = permissions.every(permission => 
      userPermissions.includes(permission)
    );

    if (!hasPermission) {
      return res.status(403).json({
        error: {
          code: 'AUTH_INSUFFICIENT_PERMISSIONS',
          message: 'Insufficient permissions',
          required: permissions,
          actual: userPermissions
        }
      });
    }

    next();
  };
};

const getUserPermissions = (roles) => {
  const rolePermissions = {
    Admin: [
      'users:read', 'users:write', 'users:delete',
      'grc:read', 'grc:write', 'grc:delete',
      'siem:read', 'siem:write', 'siem:ack',
      'edr:read', 'edr:write', 'edr:act',
      'vuln:read', 'vuln:write', 'vuln:delete',
      'privacy:read', 'privacy:write', 'privacy:delete',
      'audit:read', 'audit:export',
      'dashboard:read', 'dashboard:export',
      'integrations:read', 'integrations:write'
    ],
    Analyst: [
      'grc:read', 'grc:write',
      'siem:read', 'siem:ack',
      'edr:read', 'edr:act',
      'vuln:read', 'vuln:write',
      'privacy:read', 'privacy:write',
      'audit:read',
      'dashboard:read'
    ],
    Auditor: [
      'grc:read',
      'siem:read',
      'edr:read',
      'vuln:read',
      'privacy:read',
      'audit:read', 'audit:export',
      'dashboard:read', 'dashboard:export'
    ]
  };

  const permissions = new Set();
  roles.forEach(role => {
    const rolePerms = rolePermissions[role] || [];
    rolePerms.forEach(perm => permissions.add(perm));
  });

  return Array.from(permissions);
};

// --- FIX: Ensure all functions are exported as properties of an object ---
module.exports = { authMiddleware, requirePermissions, getUserPermissions };
