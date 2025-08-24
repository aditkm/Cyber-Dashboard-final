// // const logger = require('../utils/logger');

// // const errorHandler = (err, req, res, next) => {
// //   logger.error('Error occurred:', {
// //     error: err.message,
// //     stack: err.stack,
// //     url: req.url,
// //     method: req.method,
// //     ip: req.ip,
// //     userAgent: req.get('User-Agent'),
// //     userId: req.user?._id
// //   });

// //   // Mongoose validation error
// //   if (err.name === 'ValidationError') {
// //     const errors = Object.values(err.errors).map(e => e.message);
// //     return res.status(400).json({
// //       error: {
// //         code: 'VALIDATION_ERROR',
// //         message: 'Validation failed',
// //         details: errors
// //       }
// //     });
// //   }

// //   // Mongoose duplicate key error
// //   if (err.code === 11000) {
// //     const field = Object.keys(err.keyValue)[0];
// //     return res.status(409).json({
// //       error: {
// //         code: 'DUPLICATE_ERROR',
// //         message: `${field} already exists`
// //       }
// //     });
// //   }

// //   // Mongoose cast error
// //   if (err.name === 'CastError') {
// //     return res.status(400).json({
// //       error: {
// //         code: 'INVALID_ID',
// //         message: 'Invalid ID format'
// //       }
// //     });
// //   }

// //   // JWT errors
// //   if (err.name === 'JsonWebTokenError') {
// //     return res.status(401).json({
// //       error: {
// //         code: 'INVALID_TOKEN',
// //         message: 'Invalid token'
// //       }
// //     });
// //   }

// //   if (err.name === 'TokenExpiredError') {
// //     return res.status(401).json({
// //       error: {
// //         code: 'TOKEN_EXPIRED',
// //         message: 'Token expired'
// //       }
// //     });
// //   }

// //   // Multer errors
// //   if (err.code === 'LIMIT_FILE_SIZE') {
// //     return res.status(400).json({
// //       error: {
// //         code: 'FILE_TOO_LARGE',
// //         message: 'File size exceeds limit'
// //       }
// //     });
// //   }

// //   if (err.code === 'LIMIT_UNEXPECTED_FILE') {
// //     return res.status(400).json({
// //       error: {
// //         code: 'UNEXPECTED_FILE',
// //         message: 'Unexpected file field'
// //       }
// //     });
// //   }

// //   // Rate limit error
// //   if (err.status === 429) {
// //     return res.status(429).json({
// //       error: {
// //         code: 'RATE_LIMIT_EXCEEDED',
// //         message: 'Too many requests, please try again later'
// //       }
// //     });
// //   }

// //   // Default server error
// //   res.status(err.status || 500).json({
// //     error: {
// //       code: err.code || 'INTERNAL_SERVER_ERROR',
// //       message: process.env.NODE_ENV === 'production' 
// //         ? 'Internal server error' 
// //         : err.message
// //     }
// //   });
// // };

// // module.exports = errorHandler;
// // src/server.js
// require('dotenv').config();
// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const morgan = require('morgan');

// const errorHandler = require('./middleware/errorHandler');   // ✅ no destructuring
// const { authMiddleware } = require('./middleware/auth');     // if you need auth
// const logger = require('./utils/logger');

// // Import your routes
// const authRoutes = require('./routes/authRoutes');
// const userRoutes = require('./routes/userRoutes');
// // add more as needed

// const app = express();

// // ========== Middlewares ==========
// app.use(express.json());
// app.use(cors());
// app.use(morgan('dev'));

// // ========== Routes ==========
// // Public routes
// app.use('/api/auth', authRoutes);

// // Protected routes
// app.use('/api/users', authMiddleware, userRoutes);

// // Health check
// app.get('/health', (req, res) => {
//   res.json({ status: 'OK', timestamp: new Date().toISOString() });
// });

// // ========== Error Handler ==========
// app.use(errorHandler);   // ✅ Must be after all routes

// // ========== Database + Server ==========
// const PORT = process.env.PORT || 5000;
// const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/cyber_dashboard';

// mongoose.connect(MONGO_URI, {
//   useNewUrlParser: true,
//   useUnifiedTopology: true,
// })
// .then(() => {
//   logger.info('✅ Connected to MongoDB');
//   app.listen(PORT, () => logger.info(`🚀 Server running on http://localhost:${PORT}`));
// })
// .catch((err) => {
//   logger.error('❌ MongoDB connection error:', err);
//   process.exit(1);
// });
const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?._id || null
  });

  // Handle known errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors }
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      error: { code: 'DUPLICATE_ERROR', message: `${field} already exists` }
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: { code: 'INVALID_ID', message: 'Invalid ID format' }
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: { code: 'INVALID_TOKEN', message: 'Invalid token' }
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: { code: 'TOKEN_EXPIRED', message: 'Token expired' }
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: { code: 'FILE_TOO_LARGE', message: 'File size exceeds limit' }
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      error: { code: 'UNEXPECTED_FILE', message: 'Unexpected file field' }
    });
  }

  if (err.status === 429) {
    return res.status(429).json({
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests, please try again later' }
    });
  }

  // Default
  res.status(err.status || 500).json({
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message
    }
  });
}

module.exports = errorHandler;
