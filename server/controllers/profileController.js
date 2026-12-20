const Userprofile = require('../userprofile');
const User = require('../userschema');
const { catchAsync, AppError, NotFoundError } = require('../middleware/errorHandler');
const { dbLogger } = require('../utils/logger');

// Create or update user profile
const createOrUpdateProfile = catchAsync(async (req, res, next) => {
    const userId = req.user._id;
    const profileData = { ...req.validatedData, userId };

    // Check if profile already exists
    let profile = await Userprofile.findOne({ userId });
    const isNewProfile = !profile;

    if (profile) {
        // Update existing profile
        profile = await Userprofile.findOneAndUpdate(
            { userId },
            profileData,
            { new: true, runValidators: true }
        );
        
        dbLogger.query('UPDATE', 'Userprofile', { userId }, profile);
    } else {
        // Create new profile
        profile = new Userprofile(profileData);
        await profile.save();
        
        dbLogger.query('CREATE', 'Userprofile', profileData, profile);
        
        // Mark user profile as completed
        await User.findByIdAndUpdate(userId, { profileCompleted: true });
    }

    res.status(isNewProfile ? 201 : 200).json({
        status: 'success',
        message: isNewProfile ? 'Profile created successfully' : 'Profile updated successfully',
        data: {
            profile: {
                ...profile.toObject(),
                profileCompletion: profile.profileCompletion
            }
        }
    });
});

// Get user profile
const getProfile = catchAsync(async (req, res, next) => {
    const userId = req.params.userId || req.user?._id;

    if (!userId) {
        throw new AppError('User ID is required', 400);
    }

    const profile = await Userprofile.findOne({ userId })
        .populate('userId', 'username email role createdAt lastLogin');

    if (!profile) {
        throw new NotFoundError('Profile not found');
    }

    res.status(200).json({
        status: 'success',
        data: {
            profile: {
                ...profile.toObject(),
                profileCompletion: profile.profileCompletion
            }
        }
    });
});

// Get all profiles (with pagination and filtering)
const getAllProfiles = catchAsync(async (req, res, next) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter query
    const filter = {};
    if (req.query.domain) {
        filter.domain = { $in: [req.query.domain] };
    }
    if (req.query.country) {
        filter.country = req.query.country;
    }
    if (req.query.isVerified) {
        filter.isVerified = req.query.isVerified === 'true';
    }

    // Build sort query
    let sort = { createdAt: -1 };
    if (req.query.sortBy) {
        const sortBy = req.query.sortBy;
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
        sort = { [sortBy]: sortOrder };
    }

    const profiles = await Userprofile.find(filter)
        .populate('userId', 'username email role')
        .sort(sort)
        .skip(skip)
        .limit(limit);

    const total = await Userprofile.countDocuments(filter);

    res.status(200).json({
        status: 'success',
        results: profiles.length,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        },
        data: profiles
    });
});

// Upload profile image (placeholder)
const uploadProfileImage = catchAsync(async (req, res, next) => {
    // TODO: Implement Cloudinary upload
    res.status(200).json({
        status: 'success',
        message: 'Image upload feature coming soon'
    });
});

// Get mentors by domain
const getMentorsByDomain = catchAsync(async (req, res, next) => {
    const { domain } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const mentors = await Userprofile.findMentorsByDomain(domain)
        .skip((page - 1) * limit)
        .limit(limit);

    res.status(200).json({
        status: 'success',
        results: mentors.length,
        data: mentors
    });
});

// Get top-rated mentors
const getTopRatedMentors = catchAsync(async (req, res, next) => {
    const limit = parseInt(req.query.limit) || 10;
    const mentors = await Userprofile.getTopRatedMentors(limit);

    res.status(200).json({
        status: 'success',
        results: mentors.length,
        data: mentors
    });
});

module.exports = {
    createOrUpdateProfile,
    getProfile,
    getAllProfiles,
    uploadProfileImage,
    getMentorsByDomain,
    getTopRatedMentors
};
