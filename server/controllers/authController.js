const User = require('../userschema');
const Userprofile = require('../userprofile');
const jwtManager = require('../utils/jwt');
const { catchAsync, AppError, AuthenticationError, ConflictError } = require('../middleware/errorHandler');
const { securityLogger, dbLogger } = require('../utils/logger');

// Register new user
const register = catchAsync(async (req, res, next) => {
    const { username, email, password, conPassword, phone, work, role } = req.validatedData;

    // Check if user already exists
    const existingUser = await User.findOne({
        $or: [{ email }, { username }]
    });

    if (existingUser) {
        if (existingUser.email === email) {
            throw new ConflictError('Email already registered');
        }
        if (existingUser.username === username) {
            throw new ConflictError('Username already taken');
        }
    }

    // Create new user
    const userData = {
        username,
        email,
        password,
        phone,
        work,
        role: role || 'mentee'
    };

    const user = new User(userData);
    
    // Generate email verification token
    const verificationToken = user.createEmailVerificationToken();
    
    await user.save();
    
    dbLogger.query('CREATE', 'User', { email, username }, user);

    // Generate JWT tokens
    const tokens = jwtManager.generateTokenPair(user);

    // Store refresh token
    user.refreshTokens.push({
        token: jwtManager.hashToken(tokens.refreshToken)
    });
    await user.save({ validateBeforeSave: false });

    securityLogger.authSuccess(user._id, user.email, req.ip, req.get('User-Agent'));

    // Remove password from output
    user.password = undefined;

    res.status(201).json({
        status: 'success',
        message: 'User registered successfully. Please verify your email.',
        data: {
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                profileCompleted: user.profileCompleted,
                isEmailVerified: user.isEmailVerified,
                profileStatus: user.profileStatus
            },
            tokens,
            verificationToken: process.env.NODE_ENV === 'development' ? verificationToken : undefined
        }
    });
});

// Login user
const login = catchAsync(async (req, res, next) => {
    const { email, password } = req.validatedData;

    // Find user with password
    const user = await User.findByEmail(email);

    if (!user || !(await user.correctPassword(password, user.password))) {
        securityLogger.authFailure(email, req.ip, req.get('User-Agent'), 'Invalid credentials');
        throw new AuthenticationError('Invalid email or password');
    }

    // Check if user account is active
    if (!user.isActive) {
        securityLogger.authFailure(email, req.ip, req.get('User-Agent'), 'Account deactivated');
        throw new AuthenticationError('Your account has been deactivated. Please contact support.');
    }

    // Generate JWT tokens
    const tokens = jwtManager.generateTokenPair(user);

    // Store refresh token
    const hashedRefreshToken = jwtManager.hashToken(tokens.refreshToken);
    user.refreshTokens.push({ token: hashedRefreshToken });
    
    // Clean old refresh tokens (keep only last 5)
    if (user.refreshTokens.length > 5) {
        user.refreshTokens = user.refreshTokens.slice(-5);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    securityLogger.authSuccess(user._id, user.email, req.ip, req.get('User-Agent'));

    // Remove password from output
    user.password = undefined;

    res.status(200).json({
        status: 'success',
        message: 'Login successful',
        data: {
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                profileCompleted: user.profileCompleted,
                isEmailVerified: user.isEmailVerified,
                profileStatus: user.profileStatus,
                lastLogin: user.lastLogin
            },
            tokens
        }
    });
});

// Refresh access token
const refreshToken = catchAsync(async (req, res, next) => {
    const { refreshToken: token } = req.body;

    if (!token) {
        throw new AuthenticationError('Refresh token is required');
    }

    // Verify refresh token
    const { success, decoded, error } = await jwtManager.verifyRefreshToken(token);

    if (!success) {
        securityLogger.authFailure('unknown', req.ip, req.get('User-Agent'), `Invalid refresh token: ${error}`);
        throw new AuthenticationError('Invalid refresh token');
    }

    // Find user and check if refresh token exists
    const hashedToken = jwtManager.hashToken(token);
    const user = await User.findOne({
        _id: decoded.userId,
        'refreshTokens.token': hashedToken
    });

    if (!user) {
        securityLogger.authFailure('unknown', req.ip, req.get('User-Agent'), 'Refresh token not found');
        throw new AuthenticationError('Invalid refresh token');
    }

    // Generate new tokens
    const tokens = jwtManager.generateTokenPair(user);

    // Replace old refresh token with new one
    user.refreshTokens = user.refreshTokens.filter(rt => rt.token !== hashedToken);
    user.refreshTokens.push({
        token: jwtManager.hashToken(tokens.refreshToken)
    });

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        message: 'Token refreshed successfully',
        data: { tokens }
    });
});

// Logout user
const logout = catchAsync(async (req, res, next) => {
    const { refreshToken: token } = req.body;

    if (token) {
        const hashedToken = jwtManager.hashToken(token);
        await User.findByIdAndUpdate(req.user._id, {
            $pull: { refreshTokens: { token: hashedToken } }
        });
    }

    res.status(200).json({
        status: 'success',
        message: 'Logged out successfully'
    });
});

// Logout from all devices
const logoutAll = catchAsync(async (req, res, next) => {
    await User.findByIdAndUpdate(req.user._id, {
        $set: { refreshTokens: [] }
    });

    res.status(200).json({
        status: 'success',
        message: 'Logged out from all devices successfully'
    });
});

// Verify email
const verifyEmail = catchAsync(async (req, res, next) => {
    const { token } = req.params;

    if (!token) {
        throw new AppError('Email verification token is required', 400);
    }

    // Hash token for comparison
    const hashedToken = jwtManager.hashToken(token);

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpires: { $gt: Date.now() }
    });

    if (!user) {
        throw new AppError('Invalid or expired verification token', 400);
    }

    // Verify email
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        message: 'Email verified successfully'
    });
});

// Resend email verification
const resendEmailVerification = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user._id);

    if (user.isEmailVerified) {
        throw new AppError('Email is already verified', 400);
    }

    // Generate new verification token
    const verificationToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    // TODO: Send email with verification token
    // await sendVerificationEmail(user.email, verificationToken);

    res.status(200).json({
        status: 'success',
        message: 'Verification email sent successfully',
        verificationToken: process.env.NODE_ENV === 'development' ? verificationToken : undefined
    });
});

// Forgot password
const forgotPassword = catchAsync(async (req, res, next) => {
    const { email } = req.body;

    if (!email) {
        throw new AppError('Email is required', 400);
    }

    const user = await User.findOne({ email });

    if (!user) {
        // Don't reveal if email exists or not
        return res.status(200).json({
            status: 'success',
            message: 'If the email exists, you will receive a password reset link'
        });
    }

    // Generate password reset token
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // TODO: Send email with reset token
    // await sendPasswordResetEmail(user.email, resetToken);

    res.status(200).json({
        status: 'success',
        message: 'Password reset link sent to your email',
        resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
    });
});

// Reset password
const resetPassword = catchAsync(async (req, res, next) => {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
        throw new AppError('Password and confirm password are required', 400);
    }

    if (password !== confirmPassword) {
        throw new AppError('Passwords do not match', 400);
    }

    // Hash token for comparison
    const hashedToken = jwtManager.hashToken(token);

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
        throw new AppError('Invalid or expired reset token', 400);
    }

    // Set new password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Logout from all devices

    await user.save();

    // Generate new tokens
    const tokens = jwtManager.generateTokenPair(user);

    res.status(200).json({
        status: 'success',
        message: 'Password reset successful',
        data: { tokens }
    });
});

// Change password
const changePassword = catchAsync(async (req, res, next) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
        throw new AppError('All password fields are required', 400);
    }

    if (newPassword !== confirmPassword) {
        throw new AppError('New passwords do not match', 400);
    }

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.correctPassword(currentPassword, user.password))) {
        throw new AppError('Current password is incorrect', 400);
    }

    // Set new password
    user.password = newPassword;
    user.refreshTokens = []; // Logout from all devices except current

    await user.save();

    // Generate new tokens
    const tokens = jwtManager.generateTokenPair(user);

    res.status(200).json({
        status: 'success',
        message: 'Password changed successfully',
        data: { tokens }
    });
});

// Get current user profile
const getMe = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user._id);
    let profile = null;

    try {
        profile = await Userprofile.findOne({ userId: req.user._id });
    } catch (error) {
        // Profile might not exist yet
    }

    res.status(200).json({
        status: 'success',
        data: {
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                profileCompleted: user.profileCompleted,
                isEmailVerified: user.isEmailVerified,
                profileStatus: user.profileStatus,
                createdAt: user.createdAt,
                lastLogin: user.lastLogin
            },
            profile: profile ? {
                ...profile.toObject(),
                profileCompletion: profile.profileCompletion
            } : null
        }
    });
});

// Update user role (admin only)
const updateUserRole = catchAsync(async (req, res, next) => {
    const { userId, role } = req.body;

    if (!['mentee', 'mentor', 'admin'].includes(role)) {
        throw new AppError('Invalid role specified', 400);
    }

    const user = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
    );

    if (!user) {
        throw new AppError('User not found', 404);
    }

    res.status(200).json({
        status: 'success',
        message: 'User role updated successfully',
        data: { user }
    });
});

// Deactivate account
const deactivateAccount = catchAsync(async (req, res, next) => {
    const { password } = req.body;

    if (!password) {
        throw new AppError('Password confirmation is required', 400);
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.correctPassword(password, user.password))) {
        throw new AppError('Password is incorrect', 400);
    }

    user.isActive = false;
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        message: 'Account deactivated successfully'
    });
});

module.exports = {
    register,
    login,
    refreshToken,
    logout,
    logoutAll,
    verifyEmail,
    resendEmailVerification,
    forgotPassword,
    resetPassword,
    changePassword,
    getMe,
    updateUserRole,
    deactivateAccount
};
