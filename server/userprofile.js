const mongoose = require('mongoose');
const validator = require('validator');

const userPROFILESchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'USER',
        required: [true, 'User ID is required'],
        unique: true
    },
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        minlength: [2, 'First name must be at least 2 characters long'],
        maxlength: [50, 'First name must not exceed 50 characters']
    },
    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim: true,
        minlength: [2, 'Last name must be at least 2 characters long'],
        maxlength: [50, 'Last name must not exceed 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        lowercase: true,
        trim: true,
        validate: [validator.isEmail, 'Please provide a valid email address']
    },
    qualification: {
        type: String,
        required: [true, 'Qualification is required'],
        trim: true,
        maxlength: [100, 'Qualification must not exceed 100 characters']
    },
    passout_from: {
        type: String,
        required: [true, 'Institution name is required'],
        trim: true,
        maxlength: [100, 'Institution name must not exceed 100 characters']
    },
    country: {
        type: String,
        required: [true, 'Country is required'],
        trim: true,
        maxlength: [50, 'Country name must not exceed 50 characters']
    },
    city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        maxlength: [50, 'City name must not exceed 50 characters']
    },
    domain: {
        type: [String],
        default: [],
        validate: {
            validator: function(arr) {
                return arr.every(domain => domain.length <= 50);
            },
            message: 'Each domain must not exceed 50 characters'
        }
    },
    address: {
        type: String,
        required: [true, 'Address is required'],
        trim: true,
        minlength: [10, 'Address must be at least 10 characters long'],
        maxlength: [200, 'Address must not exceed 200 characters']
    },
    about_mentee: {
        type: String,
        required: [true, 'About section is required'],
        trim: true,
        minlength: [50, 'About section must be at least 50 characters long'],
        maxlength: [1000, 'About section must not exceed 1000 characters']
    },
    link: {
        type: String,
        required: [true, 'Professional link is required'],
        validate: [validator.isURL, 'Please provide a valid URL']
    },
    // Additional professional information
    experience: {
        type: Number,
        min: [0, 'Experience cannot be negative'],
        max: [50, 'Experience cannot exceed 50 years']
    },
    hourlyRate: {
        type: Number,
        min: [0, 'Hourly rate cannot be negative'],
        max: [10000, 'Hourly rate seems too high']
    },
    skills: [{
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: [50, 'Skill name must not exceed 50 characters']
        },
        level: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
            default: 'Intermediate'
        }
    }],
    languages: [{
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: [30, 'Language name must not exceed 30 characters']
        },
        proficiency: {
            type: String,
            enum: ['Basic', 'Conversational', 'Fluent', 'Native'],
            default: 'Conversational'
        }
    }],
    timezone: {
        type: String,
        default: 'UTC',
        maxlength: [50, 'Timezone must not exceed 50 characters']
    },
    availability: {
        monday: { start: String, end: String, available: { type: Boolean, default: true } },
        tuesday: { start: String, end: String, available: { type: Boolean, default: true } },
        wednesday: { start: String, end: String, available: { type: Boolean, default: true } },
        thursday: { start: String, end: String, available: { type: Boolean, default: true } },
        friday: { start: String, end: String, available: { type: Boolean, default: true } },
        saturday: { start: String, end: String, available: { type: Boolean, default: false } },
        sunday: { start: String, end: String, available: { type: Boolean, default: false } }
    },
    profileImage: {
        url: String,
        publicId: String
    },
    coverImage: {
        url: String,
        publicId: String
    },
    socialLinks: {
        linkedin: { type: String, validate: [validator.isURL, 'Invalid LinkedIn URL'] },
        github: { type: String, validate: [validator.isURL, 'Invalid GitHub URL'] },
        portfolio: { type: String, validate: [validator.isURL, 'Invalid Portfolio URL'] },
        twitter: { type: String, validate: [validator.isURL, 'Invalid Twitter URL'] }
    },
    rating: {
        average: { type: Number, default: 0, min: 0, max: 5 },
        count: { type: Number, default: 0, min: 0 }
    },
    totalSessions: {
        type: Number,
        default: 0,
        min: 0
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationDocuments: [{
        type: { type: String, enum: ['ID', 'Degree', 'Certificate', 'Other'] },
        url: String,
        publicId: String,
        status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
        uploadedAt: { type: Date, default: Date.now }
    }],
    preferences: {
        emailNotifications: { type: Boolean, default: true },
        smsNotifications: { type: Boolean, default: false },
        pushNotifications: { type: Boolean, default: true },
        marketingEmails: { type: Boolean, default: false }
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
userPROFILESchema.index({ userId: 1 });
userPROFILESchema.index({ email: 1 });
userPROFILESchema.index({ domain: 1 });
userPROFILESchema.index({ 'rating.average': -1 });
userPROFILESchema.index({ isVerified: 1 });

// Virtual for full name
userPROFILESchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Virtual for profile completion percentage
userPROFILESchema.virtual('profileCompletion').get(function() {
    const requiredFields = ['firstName', 'lastName', 'email', 'qualification', 
                           'passout_from', 'country', 'city', 'address', 'about_mentee', 'link'];
    const optionalFields = ['domain', 'experience', 'hourlyRate', 'skills', 'languages', 
                           'timezone', 'profileImage', 'socialLinks'];
    
    let completed = 0;
    let total = requiredFields.length + optionalFields.length;
    
    // Check required fields
    requiredFields.forEach(field => {
        if (this[field] && this[field].toString().trim() !== '') completed++;
    });
    
    // Check optional fields
    if (this.domain && this.domain.length > 0) completed++;
    if (this.experience !== undefined) completed++;
    if (this.hourlyRate !== undefined) completed++;
    if (this.skills && this.skills.length > 0) completed++;
    if (this.languages && this.languages.length > 0) completed++;
    if (this.timezone) completed++;
    if (this.profileImage && this.profileImage.url) completed++;
    if (this.socialLinks && Object.keys(this.socialLinks).some(key => this.socialLinks[key])) completed++;
    
    return Math.round((completed / total) * 100);
});

// Method to calculate average rating
userPROFILESchema.methods.updateRating = function(newRating) {
    const currentTotal = this.rating.average * this.rating.count;
    this.rating.count += 1;
    this.rating.average = (currentTotal + newRating) / this.rating.count;
    return this.save();
};

// Static method to find mentors by domain
userPROFILESchema.statics.findMentorsByDomain = function(domain) {
    return this.find({ 
        domain: { $in: [domain] },
        isVerified: true
    }).populate('userId', 'role username');
};

// Static method to get top-rated mentors
userPROFILESchema.statics.getTopRatedMentors = function(limit = 10) {
    return this.find({ isVerified: true })
                .sort({ 'rating.average': -1, 'rating.count': -1 })
                .limit(limit)
                .populate('userId', 'role username');
};

const Userprofile = mongoose.model('USERPROFILE', userPROFILESchema);

module.exports = Userprofile;