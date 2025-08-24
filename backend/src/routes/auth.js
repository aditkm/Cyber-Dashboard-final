const express = require('express');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const User = require('../models/User');
const { createAuditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const router = express.Router();

const signupSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().trim().required(),
  lastName: Joi.string().trim().required(),
  roles: Joi.array().items(Joi.string().valid('Admin', 'Analyst', 'Auditor')).default(['Analyst'])
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { userId, type: 'access' },
    process.env.JWT_SECRET || 'gcda-secret-key',
    { expiresIn: process.env.JWT_ACCESS_TTL || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_SECRET || 'gcda-secret-key',
    { expiresIn: process.env.JWT_REFRESH_TTL || '7d' }
  );

  return { accessToken, refreshToken };
};

// Sign up
router.post('/signup', async (req, res) => {
  try {
    const { error, value } = signupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message,
          details: error.details
        }
      });
    }

    const { email, password, firstName, lastName, roles } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        error: {
          code: 'USER_EXISTS',
          message: 'User with this email already exists'
        }
      });
    }

    // Create user
    const user = new User({
      email,
      passwordHash: password,
      firstName,
      lastName,
      roles
    });

    await user.save();

    const tokens = generateTokens(user._id);

    await createAuditLog(user._id, 'USER_SIGNUP', 'User', user._id, null, { email, firstName, lastName, roles }, 'info');

    res.status(201).json({
      message: 'User created successfully',
      user,
      ...tokens
    });

  } catch (error) {
    logger.error('Signup error:', error);
    res.status(500).json({
      error: {
        code: 'SIGNUP_ERROR',
        message: 'Failed to create user'
      }
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message
        }
      });
    }

    const { email, password } = value;

    // Find user
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password'
        }
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        error: {
          code: 'ACCOUNT_LOCKED',
          message: 'Account is temporarily locked due to too many failed login attempts'
        }
      });
    }

    // Verify password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      await user.incLoginAttempts();
      await createAuditLog(user._id, 'LOGIN_FAILED', 'User', user._id, null, { email }, 'warn');
      
      return res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password'
        }
      });
    }

    // Reset failed login attempts on successful login
    if (user.failedLoginAttempts > 0) {
      await user.updateOne({
        $unset: { failedLoginAttempts: 1, lockedUntil: 1 }
      });
    }

    // Update last login
    await user.updateOne({ lastLoginAt: new Date() });

    const tokens = generateTokens(user._id);
    const userResponse = user.toJSON();

    await createAuditLog(user._id, 'LOGIN_SUCCESS', 'User', user._id, null, { email }, 'info');

    res.json({
      message: 'Login successful',
      user: userResponse,
      ...tokens
    });

  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      error: {
        code: 'LOGIN_ERROR',
        message: 'Login failed'
      }
    });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        error: {
          code: 'REFRESH_TOKEN_MISSING',
          message: 'Refresh token is required'
        }
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET || 'gcda-secret-key');
    
    if (decoded.type !== 'refresh') {
      return res.status(400).json({
        error: {
          code: 'INVALID_TOKEN_TYPE',
          message: 'Invalid token type'
        }
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user || user.status !== 'active') {
      return res.status(401).json({
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found or inactive'
        }
      });
    }

    const tokens = generateTokens(user._id);

    res.json({
      message: 'Token refreshed successfully',
      ...tokens
    });

  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Invalid or expired refresh token'
        }
      });
    }

    logger.error('Token refresh error:', error);
    res.status(500).json({
      error: {
        code: 'REFRESH_ERROR',
        message: 'Token refresh failed'
      }
    });
  }
});

// Get current user
router.get('/me', async (req, res) => {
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
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(404).json({
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        }
      });
    }

    res.json({
      user: user.toJSON()
    });

  } catch (error) {
    logger.error('Get me error:', error);
    res.status(500).json({
      error: {
        code: 'GET_USER_ERROR',
        message: 'Failed to get user information'
      }
    });
  }
});

// Logout
router.post('/logout', (req, res) => {
  // In a production environment, you would blacklist the token
  // For now, we'll just return success
  res.json({ message: 'Logout successful' });
});

module.exports = router;