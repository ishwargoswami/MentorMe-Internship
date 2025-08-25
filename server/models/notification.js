const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER',
        required: [true, 'Recipient is required']
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER'
    },
    type: {
        type: String,
        enum: {
            values: [
                'booking_request',
                'booking_confirmed',
                'booking_cancelled',
                'booking_rescheduled',
                'session_reminder',
                'session_starting',
                'session_completed',
                'payment_received',
                'payment_failed',
                'new_message',
                'profile_verified',
                'new_review',
                'system_announcement',
                'promotional'
            ],
            message: 'Invalid notification type'
        },
        required: [true, 'Notification type is required']
    },
    title: {
        type: String,
        required: [true, 'Notification title is required'],
        trim: true,
        maxlength: [100, 'Title cannot exceed 100 characters']
    },
    message: {
        type: String,
        required: [true, 'Notification message is required'],
        trim: true,
        maxlength: [500, 'Message cannot exceed 500 characters']
    },
    data: {
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking'
        },
        serviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Service'
        },
        messageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message'
        },
        amount: Number,
        url: String,
        action: String
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    channels: {
        push: {
            sent: { type: Boolean, default: false },
            sentAt: Date,
            messageId: String
        },
        email: {
            sent: { type: Boolean, default: false },
            sentAt: Date,
            messageId: String
        },
        sms: {
            sent: { type: Boolean, default: false },
            sentAt: Date,
            messageId: String
        },
        inApp: {
            sent: { type: Boolean, default: true },
            sentAt: { type: Date, default: Date.now }
        }
    },
    status: {
        type: String,
        enum: ['pending', 'sent', 'delivered', 'read', 'failed'],
        default: 'pending'
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    expiresAt: {
        type: Date,
        default: function() {
            // Default expiry: 30 days from now
            return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        }
    },
    scheduledFor: Date, // For scheduled notifications
    retryCount: {
        type: Number,
        default: 0,
        max: [3, 'Maximum retry count is 3']
    },
    metadata: {
        userAgent: String,
        ipAddress: String,
        deviceType: String,
        source: String
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ status: 1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for formatted created date
notificationSchema.virtual('timeAgo').get(function() {
    const now = new Date();
    const diffMs = now - this.createdAt;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return this.createdAt.toLocaleDateString();
});

// Virtual for delivery status across all channels
notificationSchema.virtual('deliveryStatus').get(function() {
    const channels = Object.keys(this.channels);
    const sentChannels = channels.filter(channel => this.channels[channel].sent);
    const totalChannels = channels.length;
    
    if (sentChannels.length === 0) return 'pending';
    if (sentChannels.length === totalChannels) return 'delivered';
    return 'partial';
});

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
    if (!this.isRead) {
        this.isRead = true;
        this.readAt = new Date();
        this.status = 'read';
    }
    return this.save();
};

// Method to mark channel as sent
notificationSchema.methods.markChannelAsSent = function(channel, messageId = null) {
    if (this.channels[channel]) {
        this.channels[channel].sent = true;
        this.channels[channel].sentAt = new Date();
        if (messageId) {
            this.channels[channel].messageId = messageId;
        }
    }
    return this.save();
};

// Method to check if notification is expired
notificationSchema.methods.isExpired = function() {
    return this.expiresAt && this.expiresAt < new Date();
};

// Static method to create booking notification
notificationSchema.statics.createBookingNotification = function(type, recipient, booking, customMessage = null) {
    const titles = {
        booking_request: 'New Booking Request',
        booking_confirmed: 'Booking Confirmed',
        booking_cancelled: 'Booking Cancelled',
        booking_rescheduled: 'Booking Rescheduled',
        session_reminder: 'Session Reminder',
        session_starting: 'Session Starting Soon',
        session_completed: 'Session Completed'
    };

    const messages = {
        booking_request: `You have a new booking request for ${booking.scheduledDate.toLocaleDateString()}`,
        booking_confirmed: `Your booking for ${booking.scheduledDate.toLocaleDateString()} has been confirmed`,
        booking_cancelled: `Your booking for ${booking.scheduledDate.toLocaleDateString()} has been cancelled`,
        booking_rescheduled: `Your booking has been rescheduled to ${booking.scheduledDate.toLocaleDateString()}`,
        session_reminder: `Your session starts in 30 minutes`,
        session_starting: `Your session is starting now`,
        session_completed: `Your session has been completed. Please leave a review.`
    };

    return this.create({
        recipient,
        type,
        title: titles[type] || 'Booking Update',
        message: customMessage || messages[type] || 'Booking status updated',
        data: {
            bookingId: booking._id,
            amount: booking.amount,
            url: `/dashboard/bookings/${booking._id}`
        },
        priority: type === 'session_starting' ? 'high' : 'medium'
    });
};

// Static method to create payment notification
notificationSchema.statics.createPaymentNotification = function(type, recipient, booking, paymentData = {}) {
    const titles = {
        payment_received: 'Payment Received',
        payment_failed: 'Payment Failed'
    };

    const messages = {
        payment_received: `Payment of $${booking.amount} received for your session`,
        payment_failed: `Payment failed for your booking. Please update your payment method.`
    };

    return this.create({
        recipient,
        type,
        title: titles[type] || 'Payment Update',
        message: messages[type] || 'Payment status updated',
        data: {
            bookingId: booking._id,
            amount: booking.amount,
            url: `/dashboard/payments`
        },
        priority: type === 'payment_failed' ? 'high' : 'medium'
    });
};

// Static method to get unread notifications count
notificationSchema.statics.getUnreadCount = function(userId) {
    return this.countDocuments({
        recipient: userId,
        isRead: false,
        expiresAt: { $gt: new Date() }
    });
};

// Static method to get recent notifications
notificationSchema.statics.getRecentNotifications = function(userId, limit = 20, page = 1) {
    const skip = (page - 1) * limit;
    
    return this.find({
        recipient: userId,
        expiresAt: { $gt: new Date() }
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('sender', 'username email')
    .lean();
};

// Static method to mark all as read
notificationSchema.statics.markAllAsRead = function(userId) {
    return this.updateMany(
        { recipient: userId, isRead: false },
        { $set: { isRead: true, readAt: new Date(), status: 'read' } }
    );
};

// Static method to clean up expired notifications
notificationSchema.statics.cleanupExpired = function() {
    return this.deleteMany({
        expiresAt: { $lt: new Date() }
    });
};

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
