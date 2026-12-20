const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const socketIo = require('socket.io');

// Load environment variables (local config.env is optional on Vercel)
dotenv.config({ path: './config.env' });

// Import utilities and middleware
const { appLogger, requestLogger } = require('./utils/logger');
const { securityHeaders, generalLimiter, sanitizeInput } = require('./middleware/security');
const { globalErrorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./router/auth');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Trust proxy (for deployment behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(securityHeaders);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.CLIENT_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ];
    if (process.env.VERCEL_URL) {
      allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
    }
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
    }

    // Allow requests with no origin (same-origin, mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1 || origin.endsWith('.vercel.app')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Rate limiting
app.use(generalLimiter);

// Body parsing middleware
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInput);

// Request logging
app.use(requestLogger);

// Database connection
require('./conn');

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API routes
app.use('/api/auth', authRoutes);

// Legacy routes (for backward compatibility)
app.use('/', authRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  appLogger.info('Socket.IO client connected', {
    socketId: socket.id,
    clientIP: socket.handshake.address
  });

  // Handle user joining a room
  socket.on('join-room', (data) => {
    const { roomId, userId } = data;
    socket.join(roomId);
    socket.userId = userId;
    
    appLogger.info('User joined room', {
      socketId: socket.id,
      roomId,
      userId
    });

    // Notify others in the room
    socket.to(roomId).emit('user-joined', {
      userId,
      socketId: socket.id
    });
  });

  // Handle leaving a room
  socket.on('leave-room', (data) => {
    const { roomId, userId } = data;
    socket.leave(roomId);
    
    appLogger.info('User left room', {
      socketId: socket.id,
      roomId,
      userId
    });

    // Notify others in the room
    socket.to(roomId).emit('user-left', {
      userId,
      socketId: socket.id
    });
  });

  // Handle real-time messages
  socket.on('send-message', (data) => {
    const { roomId, message, senderId } = data;
    
    // Broadcast message to all users in the room except sender
    socket.to(roomId).emit('receive-message', {
      message,
      senderId,
      timestamp: new Date().toISOString()
    });
  });

  // Handle video call signaling
  socket.on('video-signal', (data) => {
    const { roomId, signal, to } = data;
    socket.to(roomId).emit('video-signal', {
      signal,
      from: socket.id
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    appLogger.info('Socket.IO client disconnected', {
      socketId: socket.id,
      userId: socket.userId
    });
  });
});

// Store socket.io instance for use in other parts of the app
app.set('socketio', io);

// 404 handler
app.all('*', notFound);

// Global error handling middleware
app.use(globalErrorHandler);

// Start server only when running directly (not as a Vercel serverless function)
const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    appLogger.startup(PORT, process.env.NODE_ENV);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    appLogger.shutdown('SIGTERM');
    server.close(() => {
      mongoose.connection.close(false, () => {
        process.exit(0);
      });
    });
  });

  process.on('SIGINT', () => {
    appLogger.shutdown('SIGINT');
    server.close(() => {
      mongoose.connection.close(false, () => {
        process.exit(0);
      });
    });
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err, promise) => {
    appLogger.error(err, { context: 'unhandledRejection' });
    server.close(() => {
      process.exit(1);
    });
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    appLogger.error(err, { context: 'uncaughtException' });
    process.exit(1);
  });
}

module.exports = app;

