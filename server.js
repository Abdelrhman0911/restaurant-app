require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { initSocket } = require('./sockets/socketManager');

// Route imports
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const driverRoutes = require('./routes/driver');
const userRoutes = require('./routes/users');
const settingsRoutes = require('./routes/settings');

const app = express();
const server = http.createServer(app);

// ========================================
// SOCKET.IO
// ========================================
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ========================================
// DATABASE
// ========================================
connectDB();

// ========================================
// SECURITY MIDDLEWARE
// ========================================

// 1. Security HTTP Headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false // disable for API server
}));

// 2. Force HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      return res.redirect(301, `https://${req.header('host')}${req.url}`);
    }
    next();
  });
  // Trust proxy (Railway / Render / Vercel)
  app.set('trust proxy', 1);
}

// 3. CORS - Only allow your domain
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, same-origin proxy)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    // In dev allow any localhost/127.0.0.1
    if (process.env.NODE_ENV !== 'production' &&
        (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
      return callback(null, true);
    }
    callback(new Error('CORS: Origin not allowed: ' + origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// 4. Body parsers with size limits
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 5. NoSQL Injection Prevention
app.use(mongoSanitize());

// 6. XSS Prevention
app.use(xss());

// 7. Global Rate Limiting - 100 requests per 15 min per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'طلبات كثيرة جداً، حاول بعد قليل' }
});
app.use('/api/', globalLimiter);

// 8. Light rate limit on auth — just prevent spam, no user lockout
const authLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 30,              // 30 attempts per minute — enough for normal use
  skipSuccessfulRequests: true,
  message: { message: 'طلبات كثيرة جداً، انتظر دقيقة' }
});
app.use('/api/auth/login', authLimiter);

// ========================================
// ATTACH SOCKET.IO TO REQUESTS
// ========================================
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ========================================
// ROUTES
// ========================================
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingsRoutes);

// Static uploads
app.use('/uploads', express.static('uploads'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV, timestamp: new Date().toISOString() });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'المسار غير موجود' });
});

// ========================================
// GLOBAL ERROR HANDLER
// ========================================
app.use((err, req, res, next) => {
  // Don't expose stack traces in production
  const isDev = process.env.NODE_ENV !== 'production';
  console.error(`[ERROR] ${err.message}`);
  res.status(err.status || 500).json({
    message: err.message || 'خطأ في الخادم',
    ...(isDev && { stack: err.stack })
  });
});

// ========================================
// SOCKET.IO INIT
// ========================================
initSocket(io);

// ========================================
// START SERVER
// ========================================
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
  console.log(`📡 Socket.IO ready`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err.message);
  server.close(() => process.exit(1));
});

module.exports = { app, io };
