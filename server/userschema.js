const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSCHEMA = new mongoose.Schema({
    username: {
        type: String,
        required: [true, 'Username is required'],
        unique: true,
        trim: true,
        minlength: [3, 'Username must be at least 3 characters long'],
        maxlength: [30, 'Username must not exceed 30 characters'],
        match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        validate: [validator.isEmail, 'Please provide a valid email address']
    },
    phone: {
        type: String,
        trim: true,
        validate: {
            validator: function(v) {
                return !v || /^[+]?[1-9][\d\s\-\(\)]{7,15}$/.test(v);
            },
            message: 'Please provide a valid phone number'
        }
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters long'],
        select: false // Don't include password in queries by default
    },
    role: {
        type: String,
        enum: {
            values: ['mentee', 'mentor', 'admin'],
            message: 'Role must be either mentee, mentor, or admin'
        },
        default: 'mentee'
    },
    work: {
        type: String,
        trim: true,
        maxlength: [100, 'Work description must not exceed 100 characters']
    },
    profileCompleted: {
        type: Boolean,
        default: false
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    lastLogin: Date,
    isActive: {
        type: Boolean,
        default: true
    },
    refreshTokens: [{
        token: String,
        createdAt: {
            type: Date,
            default: Date.now,
            expires: 604800 // 7 days in seconds
        }
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
userSCHEMA.index({ email: 1 });
userSCHEMA.index({ username: 1 });
userSCHEMA.index({ role: 1 });

// Pre-save middleware to hash password
userSCHEMA.pre('save', async function (next) {
    // Only run this function if password was actually modified
    if (!this.isModified('password')) return next();

    // Hash the password with cost of 12
    this.password = await bcrypt.hash(this.password, 12);

    // Delete the password confirmation field
    this.conPassword = undefined;
    next();
});

// Pre-save middleware to update lastLogin
userSCHEMA.pre('save', function(next) {
    if (!this.isModified() || this.isNew) return next();
    
    this.lastLogin = Date.now() - 1000;
    next();
});

// Instance method to check password
userSCHEMA.methods.correctPassword = async function(candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);
};

// Instance method to check if password was changed after JWT was issued
userSCHEMA.methods.changedPasswordAfter = function(JWTTimestamp) {
    if (this.passwordChangedAt) {
        const changedTimestamp = parseInt(
            this.passwordChangedAt.getTime() / 1000,
            10
        );
        return JWTTimestamp < changedTimestamp;
    }
    return false;
};

// Instance method to create password reset token
userSCHEMA.methods.createPasswordResetToken = function() {
    const crypto = require('crypto');
    const resetToken = crypto.randomBytes(32).toString('hex');

    this.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    return resetToken;
};

// Instance method to create email verification token
userSCHEMA.methods.createEmailVerificationToken = function() {
    const crypto = require('crypto');
    const verificationToken = crypto.randomBytes(32).toString('hex');

    this.emailVerificationToken = crypto
        .createHash('sha256')
        .update(verificationToken)
        .digest('hex');

    this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    return verificationToken;
};

// Static method to find user by email with password
userSCHEMA.statics.findByEmail = function(email) {
    return this.findOne({ email }).select('+password');
};

// Virtual for user's full profile status
userSCHEMA.virtual('profileStatus').get(function() {
    if (!this.isEmailVerified) return 'email_pending';
    if (!this.profileCompleted) return 'profile_incomplete';
    return 'complete';
});

const User = mongoose.model('USER', userSCHEMA);
module.exports = User;