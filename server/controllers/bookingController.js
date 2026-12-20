const Booking = require('../models/booking');
const Service = require('../userService');
const Notification = require('../models/notification');
const { catchAsync, AppError, NotFoundError, AuthorizationError } = require('../middleware/errorHandler');
const { dbLogger } = require('../utils/logger');

// Create new booking
const createBooking = catchAsync(async (req, res, next) => {
    const { serviceId, date, time, notes } = req.validatedData;
    const menteeId = req.user._id;

    // Get service details
    const service = await Service.findById(serviceId).populate('mentor');
    if (!service) {
        throw new NotFoundError('Service not found');
    }

    // Check if mentee is trying to book their own service
    if (service.mentor._id.toString() === menteeId.toString()) {
        throw new AppError('You cannot book your own service', 400);
    }

    // Create booking
    const bookingData = {
        mentee: menteeId,
        mentor: service.mentor._id,
        service: serviceId,
        scheduledDate: date,
        scheduledTime: time,
        duration: service.duration,
        amount: service.amount,
        notes: { menteeNotes: notes }
    };

    const booking = new Booking(bookingData);
    await booking.save();

    // Create notification for mentor
    await Notification.createBookingNotification(
        'booking_request',
        service.mentor._id,
        booking
    );

    dbLogger.query('CREATE', 'Booking', bookingData, booking);

    res.status(201).json({
        status: 'success',
        message: 'Booking created successfully',
        data: { booking }
    });
});

// Get user's bookings
const getUserBookings = catchAsync(async (req, res, next) => {
    const userId = req.user._id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status;

    // Build filter
    const filter = {
        $or: [{ mentee: userId }, { mentor: userId }]
    };

    if (status) {
        filter.status = status;
    }

    const bookings = await Booking.find(filter)
        .populate('mentee mentor service')
        .sort({ scheduledDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

    const total = await Booking.countDocuments(filter);

    res.status(200).json({
        status: 'success',
        results: bookings.length,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        },
        data: bookings
    });
});

// Get booking by ID
const getBookingById = catchAsync(async (req, res, next) => {
    const booking = await Booking.findById(req.params.id)
        .populate('mentee mentor service');

    if (!booking) {
        throw new NotFoundError('Booking not found');
    }

    // Check if user is part of this booking
    const userId = req.user._id.toString();
    if (booking.mentee._id.toString() !== userId && 
        booking.mentor._id.toString() !== userId &&
        req.user.role !== 'admin') {
        throw new AuthorizationError('Access denied');
    }

    res.status(200).json({
        status: 'success',
        data: { booking }
    });
});

// Update booking status
const updateBookingStatus = catchAsync(async (req, res, next) => {
    const { status } = req.body;
    const allowedStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'no-show', 'rescheduled'];
    if (!status || !allowedStatuses.includes(status)) {
        throw new AppError(`Invalid status. Allowed values: ${allowedStatuses.join(', ')}`, 400);
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
        throw new NotFoundError('Booking not found');
    }

    // Check authorization
    const userId = req.user._id.toString();
    if (booking.mentor.toString() !== userId && req.user.role !== 'admin') {
        throw new AuthorizationError('Only the mentor can update booking status');
    }

    booking.status = status;
    await booking.save();

    // Create notification
    const notificationType = status === 'confirmed' ? 'booking_confirmed' : 'booking_cancelled';
    await Notification.createBookingNotification(
        notificationType,
        booking.mentee,
        booking
    );

    res.status(200).json({
        status: 'success',
        message: 'Booking status updated successfully',
        data: { booking }
    });
});

// Cancel booking
const cancelBooking = catchAsync(async (req, res, next) => {
    const { reason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
        throw new NotFoundError('Booking not found');
    }

    // Check authorization: only mentee, mentor, or admin can cancel
    const userId = req.user._id.toString();
    const menteeId = booking.mentee.toString();
    const mentorId = booking.mentor.toString();
    if (menteeId !== userId && mentorId !== userId && req.user.role !== 'admin') {
        throw new AuthorizationError('You are not authorized to cancel this booking');
    }

    // Check if booking can be cancelled
    if (!booking.canBeCancelled()) {
        throw new AppError('Booking cannot be cancelled at this time', 400);
    }

    // Calculate refund amount
    const refundAmount = booking.calculateRefundAmount();

    // Update booking
    booking.status = 'cancelled';
    booking.cancellation = {
        cancelledBy: req.user._id,
        reason,
        cancelledAt: new Date(),
        refundAmount,
        refundStatus: refundAmount > 0 ? 'pending' : 'processed'
    };

    await booking.save();

    // Create notifications
    const recipientId = menteeId === userId ? booking.mentor : booking.mentee;

    await Notification.createBookingNotification(
        'booking_cancelled',
        recipientId,
        booking
    );

    res.status(200).json({
        status: 'success',
        message: 'Booking cancelled successfully',
        data: { 
            booking,
            refundAmount 
        }
    });
});

// Reschedule booking
const rescheduleBooking = catchAsync(async (req, res, next) => {
    const { newDate, newTime, reason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
        throw new NotFoundError('Booking not found');
    }

    // Check authorization: only mentee, mentor, or admin can reschedule
    const userId = req.user._id.toString();
    const menteeId = booking.mentee.toString();
    const mentorId = booking.mentor.toString();
    if (menteeId !== userId && mentorId !== userId && req.user.role !== 'admin') {
        throw new AuthorizationError('You are not authorized to reschedule this booking');
    }

    // Check if booking can be rescheduled
    if (!booking.canBeRescheduled()) {
        throw new AppError('Booking cannot be rescheduled', 400);
    }

    // Add to reschedule history
    booking.rescheduleHistory.push({
        originalDate: booking.scheduledDate,
        originalTime: booking.scheduledTime,
        newDate,
        newTime,
        reason,
        rescheduledBy: req.user._id
    });

    // Update booking
    booking.scheduledDate = newDate;
    booking.scheduledTime = newTime;
    booking.status = 'pending'; // Reset to pending for mentor confirmation

    await booking.save();

    // Create notification
    const recipientId = menteeId === userId ? booking.mentor : booking.mentee;

    await Notification.createBookingNotification(
        'booking_rescheduled',
        recipientId,
        booking
    );

    res.status(200).json({
        status: 'success',
        message: 'Booking rescheduled successfully',
        data: { booking }
    });
});

// Complete booking and add feedback
const completeBooking = catchAsync(async (req, res, next) => {
    const { rating, review } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
        throw new NotFoundError('Booking not found');
    }

    if (booking.status !== 'confirmed') {
        throw new AppError('Only confirmed bookings can be completed', 400);
    }

    // Determine if user is mentee or mentor
    const userId = req.user._id.toString();
    const isMentee = booking.mentee._id.toString() === userId;
    const isMentor = booking.mentor._id.toString() === userId;

    if (!isMentee && !isMentor) {
        throw new AuthorizationError('Access denied');
    }

    // Add feedback
    if (isMentee) {
        booking.feedback.menteeRating = rating;
        booking.feedback.menteeReview = review;
    } else {
        booking.feedback.mentorRating = rating;
        booking.feedback.mentorReview = review;
    }

    booking.feedback.reviewedAt = new Date();
    booking.status = 'completed';

    await booking.save();

    res.status(200).json({
        status: 'success',
        message: 'Booking completed and feedback added',
        data: { booking }
    });
});

module.exports = {
    createBooking,
    getUserBookings,
    getBookingById,
    updateBookingStatus,
    cancelBooking,
    rescheduleBooking,
    completeBooking
};
