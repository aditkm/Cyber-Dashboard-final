// --- DEBUG LINE ---
console.log("--- SERVER.JS FILE IS RUNNING ---");

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createServer } = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const grcRoutes = require('./routes/grc');
const siemRoutes = require('./routes/siem');
const edrRoutes = require('./routes/edr');
const vulnRoutes = require('./routes/vulnerabilities');
const privacyRoutes = require('./routes/privacy');
const auditRoutes = require('./routes/audit');
const dashboardRoutes = require('./routes/dashboard');
const integrationRoutes = require('./routes/integrations');

const { authMiddleware } = require('./middleware/auth');
const { auditMiddleware } = require('./middleware/audit');
const errorHandler = require('./middleware/errorHandler');

const logger = require('./utils/logger');
const socketHandler = require('./sockets/handler');
const jobScheduler = require('./jobs/scheduler');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/gcda', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => logger.info('Connected to MongoDB'))
.catch(err => logger.error('MongoDB connection error:', err));

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: { code: 'RATE_LIMIT', message: 'Too many requests' } }
});

app.use(limiter);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

app.use(auditMiddleware);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', authMiddleware, userRoutes);
app.use('/api/v1/grc', authMiddleware, grcRoutes);
app.use('/api/v1/siem', authMiddleware, siemRoutes);
app.use('/api/v1/edr', authMiddleware, edrRoutes);
app.use('/api/v1/vuln', authMiddleware, vulnRoutes);
app.use('/api/v1/privacy', authMiddleware, privacyRoutes);
app.use('/api/v1/audit', authMiddleware, auditRoutes);
app.use('/api/v1/dashboard', authMiddleware, dashboardRoutes);
app.use('/api/v1/integrations', authMiddleware, integrationRoutes);

app.use(errorHandler);

socketHandler(io);

jobScheduler.start();

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  logger.info(`GCDA Backend server running on port ${PORT}`);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    mongoose.connection.close();
    process.exit(0);
  });
});

module.exports = { app, io };
