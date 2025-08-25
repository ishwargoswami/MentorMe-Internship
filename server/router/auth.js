const express = require('express');
const router = express.Router();

// Import middleware
const { authenticateToken, authorizeRoles, optionalAuth } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validation');
const { authLimiter, sensitiveRateLimit } = require('../middleware/security');

// Import controllers
const authController = require('../controllers/authController');
const profileController = require('../controllers/profileController');
const serviceController = require('../controllers/serviceController');
const bookingController = require('../controllers/bookingController');

// Import models for legacy routes
const User = require('../userschema');
const Userprofile = require('../userprofile');
const Service = require('../userService');
const { catchAsync } = require('../middleware/errorHandler');

// ============== AUTHENTICATION ROUTES ==============

// User registration
router.post('/register', 
  authLimiter,
  validate('register'),
  authController.register
);

// User login
router.post('/signin', 
  authLimiter,
  validate('login'),
  authController.login
);

// Refresh access token
router.post('/refresh-token', authController.refreshToken);

// Logout user
router.post('/logout', 
  authenticateToken, 
  authController.logout
);

// Logout from all devices
router.post('/logout-all', 
  authenticateToken, 
  authController.logoutAll
);

// Verify email
router.get('/verify-email/:token', authController.verifyEmail);

// Resend email verification
router.post('/resend-verification', 
  authenticateToken, 
  authController.resendEmailVerification
);

// Forgot password
router.post('/forgot-password', 
  authLimiter,
  authController.forgotPassword
);

// Reset password
router.patch('/reset-password/:token', 
  authLimiter,
  authController.resetPassword
);

// Change password
router.patch('/change-password', 
  authenticateToken,
  sensitiveRateLimit,
  authController.changePassword
);

// Get current user
router.get('/me', authenticateToken, authController.getMe);

// Update user role (admin only)
router.patch('/update-role', 
  authenticateToken, 
  authorizeRoles('admin'),
  authController.updateUserRole
);

// Deactivate account
router.delete('/deactivate', 
  authenticateToken,
  sensitiveRateLimit,
  authController.deactivateAccount
);

// ============== PROFILE ROUTES ==============

// Create/Update user profile
router.post('/edit', 
  authenticateToken,
  validate('profile'),
  profileController.createOrUpdateProfile
);

// Get user profile
router.get('/profile/:userId?', 
  optionalAuth,
  validateObjectId('userId'),
  profileController.getProfile
);

// Get all profiles (public)
router.get('/profiles', 
  optionalAuth,
  profileController.getAllProfiles
);

// Upload profile image
router.post('/profile/upload-image', 
  authenticateToken,
  profileController.uploadProfileImage
);

// Get mentors by domain
router.get('/mentors/:domain', 
  optionalAuth,
  profileController.getMentorsByDomain
);

// Get top-rated mentors
router.get('/top-mentors', 
  optionalAuth,
  profileController.getTopRatedMentors
);

// ============== SERVICE ROUTES ==============

// Create service (mentors only)
router.post('/create-service', 
  authenticateToken,
  authorizeRoles('mentor', 'admin'),
  validate('service'),
  serviceController.createService
);

// Get all services
router.get('/services', 
  optionalAuth,
  serviceController.getAllServices
);

// Get service by ID
router.get('/services/:id', 
  optionalAuth,
  validateObjectId('id'),
  serviceController.getServiceById
);

// Update service (mentor who created it or admin)
router.put('/services/:id', 
  authenticateToken,
  authorizeRoles('mentor', 'admin'),
  validateObjectId('id'),
  validate('service'),
  serviceController.updateService
);

// Delete service
router.delete('/services/:id', 
  authenticateToken,
  authorizeRoles('mentor', 'admin'),
  validateObjectId('id'),
  serviceController.deleteService
);

// Get services by mentor
router.get('/mentor/:mentorId/services', 
  optionalAuth,
  validateObjectId('mentorId'),
  serviceController.getServicesByMentor
);

// ============== BOOKING ROUTES ==============

// Create booking
router.post('/bookings', 
  authenticateToken,
  validate('booking'),
  bookingController.createBooking
);

// Get user's bookings
router.get('/bookings', 
  authenticateToken,
  bookingController.getUserBookings
);

// Get booking by ID
router.get('/bookings/:id', 
  authenticateToken,
  validateObjectId('id'),
  bookingController.getBookingById
);

// Update booking status
router.patch('/bookings/:id/status', 
  authenticateToken,
  validateObjectId('id'),
  bookingController.updateBookingStatus
);

// Cancel booking
router.patch('/bookings/:id/cancel', 
  authenticateToken,
  validateObjectId('id'),
  bookingController.cancelBooking
);

// Reschedule booking
router.patch('/bookings/:id/reschedule', 
  authenticateToken,
  validateObjectId('id'),
  bookingController.rescheduleBooking
);

// Complete booking and add feedback
router.patch('/bookings/:id/complete', 
  authenticateToken,
  validateObjectId('id'),
  bookingController.completeBooking
);

// ============== LEGACY ROUTES (for backward compatibility) ==============

// Legacy home route
router.get('/Home', (req, res) => {
  res.json({
    status: 'success',
    message: 'MentorMe API Server',
    version: '2.0.0',
    endpoints: {
      auth: '/api/auth',
      profiles: '/api/auth/profiles',
      services: '/api/auth/services',
      bookings: '/api/auth/bookings'
    }
  });
});

// Legacy profile route
router.get('/profile', catchAsync(async (req, res) => {
  const userProfiles = await Userprofile.find()
    .populate('userId', 'username email role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: userProfiles.length,
    data: userProfiles
  });
}));

// Legacy settings route
router.post('/save-settings', 
  authenticateToken,
  catchAsync(async (req, res) => {
    const { settings } = req.body;
    
    // Update user profile with new settings
    await Userprofile.findOneAndUpdate(
      { userId: req.user._id },
      { preferences: settings },
      { upsert: true, new: true }
    );

    res.status(200).json({
      status: 'success',
      message: 'Settings saved successfully'
    });
  })
);

// Health check for this router
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Auth router is healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;





