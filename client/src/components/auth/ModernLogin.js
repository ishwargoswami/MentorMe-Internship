import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEye, FaEyeSlash, FaGoogle, FaGithub, FaLinkedin } from 'react-icons/fa';
import { MdEmail, MdLock } from 'react-icons/md';
import './ModernAuth.css';

const ModernLogin = () => {
  const { login, isLoading, isAuthenticated, error, clearError } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    clearError();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(formData);
    if (result.success) {
      navigate('/dashboard');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        when: "beforeChildren",
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="modern-auth-container">
      <div className="auth-background">
        <div className="auth-shape shape-1"></div>
        <div className="auth-shape shape-2"></div>
        <div className="auth-shape shape-3"></div>
      </div>
      
      <motion.div
        className="auth-card"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="auth-header" variants={itemVariants}>
          <h1>Welcome Back</h1>
          <p>Sign in to your MentorMe account</p>
        </motion.div>

        {error && (
          <motion.div 
            className="error-message"
            variants={itemVariants}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            {error}
          </motion.div>
        )}

        <motion.form onSubmit={handleSubmit} className="auth-form" variants={itemVariants}>
          <div className="input-group">
            <div className="input-wrapper">
              <MdEmail className="input-icon" />
              <input
                type="email"
                name="email"
                placeholder="Email address"
                value={formData.email}
                onChange={handleChange}
                required
                className="modern-input"
              />
            </div>
          </div>

          <div className="input-group">
            <div className="input-wrapper">
              <MdLock className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
                className="modern-input"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="checkbox-wrapper">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span className="checkmark"></span>
              Remember me
            </label>
            <Link to="/forgot-password" className="forgot-link">
              Forgot password?
            </Link>
          </div>

          <motion.button
            type="submit"
            className="auth-button primary"
            disabled={isLoading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {isLoading ? (
              <div className="loading-spinner"></div>
            ) : (
              'Sign In'
            )}
          </motion.button>
        </motion.form>

        <motion.div className="auth-divider" variants={itemVariants}>
          <span>Or continue with</span>
        </motion.div>

        <motion.div className="social-login" variants={itemVariants}>
          <button className="social-button google">
            <FaGoogle />
          </button>
          <button className="social-button github">
            <FaGithub />
          </button>
          <button className="social-button linkedin">
            <FaLinkedin />
          </button>
        </motion.div>

        <motion.div className="auth-footer" variants={itemVariants}>
          <p>
            Don't have an account?{' '}
            <Link to="/signup" className="auth-link">
              Sign up
            </Link>
          </p>
        </motion.div>
      </motion.div>

      {/* Demo Credentials */}
      <motion.div 
        className="demo-credentials"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.8 }}
      >
        <h4>Demo Credentials</h4>
        <div className="demo-item">
          <strong>Admin:</strong> admin@mentorme.com / Admin@123
        </div>
        <div className="demo-item">
          <strong>Mentor:</strong> mentor@mentorme.com / Mentor@123
        </div>
        <div className="demo-item">
          <strong>Mentee:</strong> mentee@mentorme.com / Mentee@123
        </div>
      </motion.div>
    </div>
  );
};

export default ModernLogin;

