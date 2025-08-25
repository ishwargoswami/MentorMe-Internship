const winston = require('winston');
const path = require('path');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');

// Configure Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'mentorme-api' },
  transports: [
    // Write all logs with level 'error' and below to 'error.log'
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // Write all logs with level 'info' and below to 'combined.log'
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),

    // Write all logs with level 'warn' and below to 'app.log'
    new winston.transports.File({
      filename: path.join(logsDir, 'app.log'),
      level: 'warn',
      maxsize: 5242880, // 5MB
      maxFiles: 3,
    })
  ],
});

// If we're not in production, log to the console as well
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
      winston.format.printf(({ level, message, timestamp, ...meta }) => {
        return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''}`;
      })
    )
  }));
}

// Request logging middleware
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    };

    if (req.user) {
      logData.userId = req.user._id;
      logData.userEmail = req.user.email;
    }

    if (res.statusCode >= 400) {
      logger.warn('HTTP Request', logData);
    } else {
      logger.info('HTTP Request', logData);
    }
  });

  next();
};

// Database operation logger
const dbLogger = {
  query: (operation, model, query = {}, result = null) => {
    logger.info('Database Operation', {
      operation,
      model,
      query: JSON.stringify(query),
      resultCount: result ? (Array.isArray(result) ? result.length : 1) : 0,
      timestamp: new Date().toISOString()
    });
  },

  error: (operation, model, error, query = {}) => {
    logger.error('Database Error', {
      operation,
      model,
      query: JSON.stringify(query),
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
  }
};

// Security logger
const securityLogger = {
  authSuccess: (userId, email, ip, userAgent) => {
    logger.info('Authentication Success', {
      userId,
      email,
      ip,
      userAgent,
      timestamp: new Date().toISOString()
    });
  },

  authFailure: (email, ip, userAgent, reason) => {
    logger.warn('Authentication Failure', {
      email,
      ip,
      userAgent,
      reason,
      timestamp: new Date().toISOString()
    });
  },

  rateLimitExceeded: (ip, endpoint, userAgent) => {
    logger.warn('Rate Limit Exceeded', {
      ip,
      endpoint,
      userAgent,
      timestamp: new Date().toISOString()
    });
  },

  suspiciousActivity: (description, ip, userAgent, additionalData = {}) => {
    logger.warn('Suspicious Activity', {
      description,
      ip,
      userAgent,
      ...additionalData,
      timestamp: new Date().toISOString()
    });
  }
};

// Application logger
const appLogger = {
  startup: (port, environment) => {
    logger.info('Application Started', {
      port,
      environment,
      nodeVersion: process.version,
      timestamp: new Date().toISOString()
    });
  },

  shutdown: (signal) => {
    logger.info('Application Shutdown', {
      signal,
      timestamp: new Date().toISOString()
    });
  },

  error: (error, context = {}) => {
    logger.error('Application Error', {
      error: error.message,
      stack: error.stack,
      ...context,
      timestamp: new Date().toISOString()
    });
  }
};

module.exports = {
  logger,
  requestLogger,
  dbLogger,
  securityLogger,
  appLogger
};
