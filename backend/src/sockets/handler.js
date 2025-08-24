const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const socketHandler = (io) => {
  // Authentication middleware for WebSocket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication token missing'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gcda-secret-key');
      const user = await User.findById(decoded.userId);
      
      if (!user || user.status !== 'active') {
        return next(new Error('Invalid user'));
      }

      socket.userId = user._id.toString();
      socket.userEmail = user.email;
      socket.userRoles = user.roles;
      
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.userEmail} (${socket.id})`);

    // Join user to relevant rooms based on permissions
    const permissions = getUserPermissions(socket.userRoles);
    
    if (permissions.includes('siem:read')) {
      socket.join('siem');
    }
    
    if (permissions.includes('edr:read')) {
      socket.join('edr');
    }
    
    if (permissions.includes('grc:read')) {
      socket.join('grc');
    }
    
    if (permissions.includes('vuln:read')) {
      socket.join('vuln');
    }
    
    if (permissions.includes('dashboard:read')) {
      socket.join('dashboard');
    }

    socket.join(`user:${socket.userId}`);

    socket.emit('connected', {
      message: 'Connected to GCDA WebSocket server',
      userId: socket.userId,
      rooms: Array.from(socket.rooms)
    });

    // Handle real-time subscriptions
    socket.on('subscribe', (data) => {
      const { module, filters } = data;
      
      if (module && hasPermission(socket.userRoles, `${module}:read`)) {
        socket.join(`${module}:filtered:${JSON.stringify(filters || {})}`);
        logger.info(`User ${socket.userEmail} subscribed to ${module} with filters:`, filters);
      }
    });

    socket.on('unsubscribe', (data) => {
      const { module, filters } = data;
      socket.leave(`${module}:filtered:${JSON.stringify(filters || {})}`);
      logger.info(`User ${socket.userEmail} unsubscribed from ${module}`);
    });

    // Handle alert acknowledgments via WebSocket
    socket.on('alert:acknowledge', async (data) => {
      try {
        if (!hasPermission(socket.userRoles, 'siem:ack')) {
          socket.emit('error', { message: 'Insufficient permissions' });
          return;
        }

        const Alert = require('../models/Alert');
        const alert = await Alert.findById(data.alertId);
        
        if (alert) {
          alert.status = 'acknowledged';
          alert.acknowledgedBy = socket.userId;
          alert.acknowledgedAt = new Date();
          await alert.save();

          // Broadcast to all SIEM users
          io.to('siem').emit('alert:updated', {
            id: alert._id,
            status: 'acknowledged',
            acknowledgedBy: socket.userId,
            acknowledgedAt: alert.acknowledgedAt
          });
        }
      } catch (error) {
        logger.error('Socket alert acknowledge error:', error);
        socket.emit('error', { message: 'Failed to acknowledge alert' });
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info(`User disconnected: ${socket.userEmail} (${socket.id}) - ${reason}`);
    });

    socket.on('error', (error) => {
      logger.error('Socket error:', error);
    });
  });

  return io;
};

const hasPermission = (userRoles, permission) => {
  const permissions = getUserPermissions(userRoles);
  return permissions.includes(permission);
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

module.exports = socketHandler;