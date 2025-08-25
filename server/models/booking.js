const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    mentee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER',
        required: [true, 'Mentee is required']
    },
    mentor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER',
        required: [true, 'Mentor is required']
    },
    service: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: [true, 'Service is required']
    },
    scheduledDate: {
        type: Date,
        required: [true, 'Scheduled date is required'],
        validate: {
            validator: function(date) {
                return date > new Date();
            },
            message: 'Scheduled date must be in the future'
        }
    },
    scheduledTime: {
        type: String,
        required: [true, 'Scheduled time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM']
    },
    duration: {
        type: Number,
        required: [true, 'Duration is required'],
        min: [15, 'Minimum duration is 15 minutes'],
        max: [480, 'Maximum duration is 8 hours']
    },
    status: {
        type: String,
        enum: {
            values: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show', 'rescheduled'],
            message: 'Invalid booking status'
        },
        default: 'pending'
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: [0, 'Amount cannot be negative']
    },
    currency: {
        type: String,
        default: 'USD',
        enum: ['USD', 'EUR', 'GBP', 'INR']
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentIntentId: String, // Stripe payment intent ID
    meetingLink: {
        type: String,
        validate: {
            validator: function(v) {
                return !v || /^https?:\/\/.+/.test(v);
            },
            message: 'Invalid meeting link format'
        }
    },
    roomId: String, // Video call room ID
    notes: {
        menteeNotes: {
            type: String,
            maxlength: [500, 'Mentee notes cannot exceed 500 characters']
        },
        mentorNotes: {
            type: String,
            maxlength: [500, 'Mentor notes cannot exceed 500 characters']
        }
    },
    agenda: [{
        topic: {
            type: String,
            required: true,
            maxlength: [100, 'Topic cannot exceed 100 characters']
        },
        timeAllocation: {
            type: Number,
            min: [5, 'Minimum time allocation is 5 minutes']
        }
    }],
    recordingConsent: {
        menteeConsent: { type: Boolean, default: false },
        mentorConsent: { type: Boolean, default: false }
    },
    sessionRecording: {
        url: String,
        publicId: String,
        duration: Number
    },
    feedback: {
        menteeRating: {
            type: Number,
            min: 1,
            max: 5
        },
        mentorRating: {
            type: Number,
            min: 1,
            max: 5
        },
        menteeReview: {
            type: String,
            maxlength: [1000, 'Review cannot exceed 1000 characters']
        },
        mentorReview: {
            type: String,
            maxlength: [1000, 'Review cannot exceed 1000 characters']
        },
        reviewedAt: Date
    },
    rescheduleHistory: [{
        originalDate: Date,
        originalTime: String,
        newDate: Date,
        newTime: String,
        reason: String,
        rescheduledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'USER'
        },
        rescheduledAt: {
            type: Date,
            default: Date.now
        }
    }],
    cancellation: {
        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'USER'
        },
        reason: String,
        cancelledAt: Date,
        refundAmount: Number,
        refundStatus: {
            type: String,
            enum: ['pending', 'processed', 'failed'],
            default: 'pending'
        }
    },
    reminders: {
        sent: [{ 
            type: { type: String, enum: ['email', 'sms', 'push'] },
            sentAt: Date 
        }],
        nextReminder: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
bookingSchema.index({ mentee: 1, scheduledDate: 1 });
bookingSchema.index({ mentor: 1, scheduledDate: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ paymentStatus: 1 });
bookingSchema.index({ scheduledDate: 1, scheduledTime: 1 });

// Virtual for booking duration in hours
bookingSchema.virtual('durationHours').get(function() {
    return this.duration / 60;
});

// Virtual for total session time including all reschedules
bookingSchema.virtual('totalReschedules').get(function() {
    return this.rescheduleHistory ? this.rescheduleHistory.length : 0;
});

// Virtual for booking date-time
bookingSchema.virtual('scheduledDateTime').get(function() {
    if (!this.scheduledDate || !this.scheduledTime) return null;
    
    const [hours, minutes] = this.scheduledTime.split(':').map(Number);
    const dateTime = new Date(this.scheduledDate);
    dateTime.setHours(hours, minutes, 0, 0);
    return dateTime;
});

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
    const now = new Date();
    const scheduledDateTime = this.scheduledDateTime;
    const hoursUntilSession = (scheduledDateTime - now) / (1000 * 60 * 60);
    
    return this.status === 'confirmed' && hoursUntilSession >= 24;
};

// Method to check if booking can be rescheduled
bookingSchema.methods.canBeRescheduled = function() {
    const now = new Date();
    const scheduledDateTime = this.scheduledDateTime;
    const hoursUntilSession = (scheduledDateTime - now) / (1000 * 60 * 60);
    
    return this.status === 'confirmed' && hoursUntilSession >= 48 && this.totalReschedules < 2;
};

// Method to calculate refund amount based on cancellation time
bookingSchema.methods.calculateRefundAmount = function() {
    if (!this.canBeCancelled()) return 0;
    
    const now = new Date();
    const scheduledDateTime = this.scheduledDateTime;
    const hoursUntilSession = (scheduledDateTime - now) / (1000 * 60 * 60);
    
    if (hoursUntilSession >= 48) return this.amount; // Full refund
    if (hoursUntilSession >= 24) return this.amount * 0.5; // 50% refund
    return 0; // No refund
};

// Static method to find upcoming bookings
bookingSchema.statics.findUpcomingBookings = function(userId, days = 7) {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);
    
    return this.find({
        $or: [{ mentee: userId }, { mentor: userId }],
        scheduledDate: { $gte: startDate, $lte: endDate },
        status: { $in: ['confirmed', 'pending'] }
    }).populate('mentee mentor service');
};

// Static method to get booking statistics
bookingSchema.statics.getBookingStats = function(userId, startDate, endDate) {
    return this.aggregate([
        {
            $match: {
                $or: [{ mentee: userId }, { mentor: userId }],
                scheduledDate: { $gte: startDate, $lte: endDate }
            }
        },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalAmount: { $sum: '$amount' },
                averageRating: { $avg: '$feedback.menteeRating' }
            }
        }
    ]);
};

// Pre-save middleware to generate meeting link and room ID
bookingSchema.pre('save', function(next) {
    if (this.isNew && this.status === 'confirmed') {
        if (!this.roomId) {
            this.roomId = `room_${this._id}_${Date.now()}`;
        }
        if (!this.meetingLink) {
            this.meetingLink = `${process.env.CLIENT_URL}/Dashboard/videocall?roomID=${this.roomId}`;
        }
    }
    next();
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
