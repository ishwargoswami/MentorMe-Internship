const Joi = require('joi');

// Validation schemas
const schemas = {
  register: Joi.object({
    username: Joi.string().pattern(/^[a-zA-Z0-9_]+$/).min(3).max(30).required()
      .messages({
        'string.pattern.base': 'Username can only contain letters, numbers, and underscores',
        'string.min': 'Username must be at least 3 characters long',
        'string.max': 'Username must not exceed 30 characters',
        'any.required': 'Username is required'
      }),
    email: Joi.string().email().required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])'))
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters long',
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
        'any.required': 'Password is required'
      }),
    conPassword: Joi.string().valid(Joi.ref('password')).required()
      .messages({
        'any.only': 'Passwords do not match',
        'any.required': 'Password confirmation is required'
      }),
    phone: Joi.string().pattern(/^[+]?[1-9][\d\s\-\(\)]{7,15}$/).required()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
        'any.required': 'Phone number is required'
      }),
    work: Joi.string().max(100).optional(),
    role: Joi.string().valid('mentee', 'mentor').default('mentee')
  }),

  login: Joi.object({
    email: Joi.string().email().required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string().required()
      .messages({
        'any.required': 'Password is required'
      })
  }),

  profile: Joi.object({
    firstName: Joi.string().min(2).max(50).required()
      .messages({
        'string.min': 'First name must be at least 2 characters long',
        'string.max': 'First name must not exceed 50 characters',
        'any.required': 'First name is required'
      }),
    lastName: Joi.string().min(2).max(50).required()
      .messages({
        'string.min': 'Last name must be at least 2 characters long',
        'string.max': 'Last name must not exceed 50 characters',
        'any.required': 'Last name is required'
      }),
    email: Joi.string().email().required(),
    qualification: Joi.string().min(2).max(100).required()
      .messages({
        'any.required': 'Qualification is required'
      }),
    passout_from: Joi.string().min(2).max(100).required()
      .messages({
        'any.required': 'Institution name is required'
      }),
    country: Joi.string().min(2).max(50).required()
      .messages({
        'any.required': 'Country is required'
      }),
    city: Joi.string().min(2).max(50).required()
      .messages({
        'any.required': 'City is required'
      }),
    domain: Joi.string().max(100).optional(),
    address: Joi.string().min(10).max(200).required()
      .messages({
        'string.min': 'Address must be at least 10 characters long',
        'any.required': 'Address is required'
      }),
    about_mentee: Joi.string().min(50).max(1000).required()
      .messages({
        'string.min': 'About section must be at least 50 characters long',
        'string.max': 'About section must not exceed 1000 characters',
        'any.required': 'About section is required'
      }),
    link: Joi.string().uri().required()
      .messages({
        'string.uri': 'Please provide a valid URL',
        'any.required': 'Professional link is required'
      })
  }),

  service: Joi.object({
    domain: Joi.string().min(2).max(50).required()
      .messages({
        'any.required': 'Domain is required'
      }),
    title: Joi.string().min(5).max(100).required()
      .messages({
        'string.min': 'Title must be at least 5 characters long',
        'any.required': 'Service title is required'
      }),
    date: Joi.date().min('now').required()
      .messages({
        'date.min': 'Service date must be in the future',
        'any.required': 'Service date is required'
      }),
    time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required()
      .messages({
        'string.pattern.base': 'Please provide time in HH:MM format',
        'any.required': 'Service time is required'
      }),
    duration: Joi.number().min(15).max(240).required()
      .messages({
        'number.min': 'Duration must be at least 15 minutes',
        'number.max': 'Duration must not exceed 240 minutes',
        'any.required': 'Duration is required'
      }),
    amount: Joi.number().min(0).max(10000).required()
      .messages({
        'number.min': 'Amount must be non-negative',
        'number.max': 'Amount must not exceed 10,000',
        'any.required': 'Amount is required'
      })
  }),

  booking: Joi.object({
    serviceId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
      .messages({
        'string.pattern.base': 'Invalid service ID',
        'any.required': 'Service ID is required'
      }),
    date: Joi.date().min('now').required()
      .messages({
        'date.min': 'Booking date must be in the future',
        'any.required': 'Booking date is required'
      }),
    time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required()
      .messages({
        'string.pattern.base': 'Please provide time in HH:MM format',
        'any.required': 'Booking time is required'
      }),
    notes: Joi.string().max(500).optional()
      .messages({
        'string.max': 'Notes must not exceed 500 characters'
      })
  })
};

// Validation middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schemas[schema].validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: errorMessages
      });
    }

    req.validatedData = value;
    next();
  };
};

// Custom validation middleware
const validateObjectId = (paramName) => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (id === undefined) {
      return next();
    }
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        error: `Invalid ${paramName}`,
        code: 'INVALID_OBJECT_ID'
      });
    }
    next();
  };
};

module.exports = {
  validate,
  validateObjectId,
  schemas
};
