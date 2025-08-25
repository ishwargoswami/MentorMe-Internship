const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
    mentor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER',
        required: [true, 'Mentor is required']
    },
    domain: {
        type: String,
        required: [true, 'Domain is required'],
        trim: true,
        maxlength: [50, 'Domain must not exceed 50 characters']
    },
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true,
        minlength: [5, 'Title must be at least 5 characters long'],
        maxlength: [100, 'Title must not exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description must not exceed 1000 characters']
    },
    date: {
        type: Date,
        validate: {
            validator: function(date) {
                return !date || date > new Date();
            },
            message: 'Service date must be in the future'
        }
    },
    time: {
        type: String,
        required: [true, 'Time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM']
    },
    duration: {
        type: Number,
        required: [true, 'Duration is required'],
        min: [15, 'Minimum duration is 15 minutes'],
        max: [480, 'Maximum duration is 8 hours']
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: [0, 'Amount cannot be negative'],
        max: [10000, 'Amount must not exceed 10,000']
    },
    currency: {
        type: String,
        default: 'USD',
        enum: ['USD', 'EUR', 'GBP', 'INR']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    tags: [{
        type: String,
        trim: true,
        maxlength: [30, 'Tag must not exceed 30 characters']
    }],
    requirements: [{
        type: String,
        trim: true,
        maxlength: [200, 'Requirement must not exceed 200 characters']
    }],
    deliverables: [{
        type: String,
        trim: true,
        maxlength: [200, 'Deliverable must not exceed 200 characters']
    }],
    maxParticipants: {
        type: Number,
        default: 1,
        min: [1, 'At least 1 participant is required'],
        max: [10, 'Maximum 10 participants allowed']
    },
    serviceType: {
        type: String,
        enum: {
            values: ['one-on-one', 'group', 'workshop', 'consultation'],
            message: 'Invalid service type'
        },
        default: 'one-on-one'
    },
    difficulty: {
        type: String,
        enum: {
            values: ['beginner', 'intermediate', 'advanced', 'expert'],
            message: 'Invalid difficulty level'
        },
        default: 'intermediate'
    },
    rating: {
        average: { type: Number, default: 0, min: 0, max: 5 },
        count: { type: Number, default: 0, min: 0 }
    },
    totalBookings: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
serviceSchema.index({ mentor: 1 });
serviceSchema.index({ domain: 1 });
serviceSchema.index({ isActive: 1 });
serviceSchema.index({ 'rating.average': -1 });
serviceSchema.index({ amount: 1 });

// Virtual for hourly rate
serviceSchema.virtual('hourlyRate').get(function() {
    return this.duration > 0 ? Math.round((this.amount / this.duration) * 60) : 0;
});

// Virtual for service status
serviceSchema.virtual('status').get(function() {
    if (!this.isActive) return 'inactive';
    if (this.date && this.date < new Date()) return 'expired';
    return 'active';
});

// Method to update rating
serviceSchema.methods.updateRating = function(newRating) {
    const currentTotal = this.rating.average * this.rating.count;
    this.rating.count += 1;
    this.rating.average = (currentTotal + newRating) / this.rating.count;
    return this.save();
};

// Static method to find services by domain
serviceSchema.statics.findByDomain = function(domain) {
    return this.find({ 
        domain: new RegExp(domain, 'i'),
        isActive: true
    }).populate('mentor', 'username email');
};

// Static method to get popular services
serviceSchema.statics.getPopularServices = function(limit = 10) {
    return this.find({ isActive: true })
                .sort({ totalBookings: -1, 'rating.average': -1 })
                .limit(limit)
                .populate('mentor', 'username email');
};

// Static method to get services by price range
serviceSchema.statics.findByPriceRange = function(minPrice, maxPrice) {
    return this.find({
        amount: { $gte: minPrice, $lte: maxPrice },
        isActive: true
    }).populate('mentor', 'username email');
};

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;
