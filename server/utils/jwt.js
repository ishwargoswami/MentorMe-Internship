const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { promisify } = require('util');

class JWTManager {
  constructor() {
    this.accessTokenSecret = process.env.JWT_SECRET || 'your-secret-key';
    this.refreshTokenSecret = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
    this.accessTokenExpiry = process.env.JWT_EXPIRES_IN || '15m';
    this.refreshTokenExpiry = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  }

  // Generate access token
  generateAccessToken(payload) {
    return jwt.sign(payload, this.accessTokenSecret, {
      expiresIn: this.accessTokenExpiry,
      issuer: 'mentorme-api',
      audience: 'mentorme-client'
    });
  }

  // Generate refresh token
  generateRefreshToken(payload) {
    return jwt.sign(payload, this.refreshTokenSecret, {
      expiresIn: this.refreshTokenExpiry,
      issuer: 'mentorme-api',
      audience: 'mentorme-client'
    });
  }

  // Generate token pair
  generateTokenPair(user) {
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      username: user.username
    };

    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken({ userId: user._id });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenExpiry
    };
  }

  // Verify access token
  async verifyAccessToken(token) {
    try {
      const decoded = await promisify(jwt.verify)(token, this.accessTokenSecret);
      return { success: true, decoded };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Verify refresh token
  async verifyRefreshToken(token) {
    try {
      const decoded = await promisify(jwt.verify)(token, this.refreshTokenSecret);
      return { success: true, decoded };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Extract token from authorization header
  extractTokenFromHeader(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.split(' ')[1];
  }

  // Generate secure random token for email verification, password reset, etc.
  generateSecureToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // Hash token for storage in database
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // Create password reset token
  createPasswordResetToken() {
    const resetToken = this.generateSecureToken();
    const hashedToken = this.hashToken(resetToken);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    return {
      token: resetToken,
      hashedToken,
      expiresAt
    };
  }

  // Create email verification token
  createEmailVerificationToken() {
    const verificationToken = this.generateSecureToken();
    const hashedToken = this.hashToken(verificationToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    return {
      token: verificationToken,
      hashedToken,
      expiresAt
    };
  }

  // Decode token without verification (for debugging)
  decodeToken(token) {
    return jwt.decode(token, { complete: true });
  }

  // Check if token is expired
  isTokenExpired(token) {
    try {
      const decoded = jwt.decode(token);
      if (!decoded || !decoded.exp) return true;
      
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch (error) {
      return true;
    }
  }

  // Get token expiration time
  getTokenExpiration(token) {
    try {
      const decoded = jwt.decode(token);
      return decoded.exp ? new Date(decoded.exp * 1000) : null;
    } catch (error) {
      return null;
    }
  }
}

// Singleton instance
const jwtManager = new JWTManager();

module.exports = jwtManager;
