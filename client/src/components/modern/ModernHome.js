import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  FiArrowRight, FiPlay, FiUsers, FiStar, FiTrendingUp, 
  FiCode, FiPieChart, FiEdit, FiBriefcase, FiGlobe,
  FiCheck, FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import MentorMeNavbar from './MentorMeNavbar';
import './ModernHome.css';

const ModernHome = () => {
  const navigate = useNavigate();
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  const features = [
    {
      icon: FiUsers,
      title: "Expert Mentors",
      description: "Connect with industry professionals who have real-world experience"
    },
    {
      icon: FiStar,
      title: "Quality Assured",
      description: "All mentors are verified and rated by our community"
    },
    {
      icon: FiTrendingUp,
      title: "Track Progress",
      description: "Monitor your learning journey with detailed analytics"
    },
    {
      icon: FiGlobe,
      title: "Global Access",
      description: "Learn from mentors worldwide, anytime, anywhere"
    }
  ];

  const categories = [
    { icon: FiCode, name: "Programming", mentors: 150, color: "#667eea" },
    { icon: FiEdit, name: "Design", mentors: 89, color: "#f093fb" },
    { icon: FiBriefcase, name: "Business", mentors: 124, color: "#4facfe" },
    { icon: FiPieChart, name: "Data Science", mentors: 76, color: "#43e97b" }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Software Developer",
      image: "/api/placeholder/64/64",
      rating: 5,
      text: "MentorMe helped me transition from marketing to tech. My mentor guided me through every step of learning React and landing my first developer job."
    },
    {
      name: "Mike Chen",
      role: "Product Designer",
      image: "/api/placeholder/64/64",
      rating: 5,
      text: "The mentorship I received was invaluable. My mentor not only taught me design principles but also helped me build a portfolio that got me hired."
    },
    {
      name: "Emily Rodriguez",
      role: "Data Analyst",
      image: "/api/placeholder/64/64",
      rating: 5,
      text: "Amazing platform! My mentor helped me understand complex data concepts and supported me through my career change. Highly recommended!"
    }
  ];

  const stats = [
    { number: "10K+", label: "Active Students" },
    { number: "500+", label: "Expert Mentors" },
    { number: "50K+", label: "Sessions Completed" },
    { number: "4.9", label: "Average Rating" }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [testimonials.length]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="modern-home">
      {/* Advanced Navigation */}
      <MentorMeNavbar />

      {/* Hero Section */}
      <motion.section 
        className="hero-section"
        style={{ marginTop: '80px' }}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="hero-background">
          <div className="hero-shape shape-1"></div>
          <div className="hero-shape shape-2"></div>
          <div className="hero-shape shape-3"></div>
        </div>
        
        <div className="hero-container">
          <motion.div className="hero-content" variants={itemVariants}>
            <h1>
              Transform Your Career with
              <span className="gradient-text"> Expert Mentorship</span>
            </h1>
            <p>
              Connect with industry professionals, accelerate your learning, 
              and achieve your career goals with personalized 1-on-1 mentoring.
            </p>
            <div className="hero-actions">
              <motion.button
                className="cta-button primary"
                onClick={() => navigate('/signup')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Start Learning <FiArrowRight />
              </motion.button>
              <motion.button
                className="cta-button secondary"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FiPlay /> Watch Demo
              </motion.button>
            </div>
          </motion.div>
          
          <motion.div className="hero-visual" variants={itemVariants}>
            <div className="hero-card card-1">
              <div className="card-header">
                <div className="user-avatar">SM</div>
                <div className="user-info">
                  <h4>Sarah Miller</h4>
                  <p>Senior Developer</p>
                </div>
              </div>
              <div className="card-content">
                <div className="rating">
                  {[...Array(5)].map((_, i) => (
                    <FiStar key={i} className="star" />
                  ))}
                  <span>4.9</span>
                </div>
                <p>JavaScript & React Expert</p>
              </div>
            </div>
            
            <div className="hero-card card-2">
              <div className="progress-header">
                <h4>Your Progress</h4>
                <span>78%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill"></div>
              </div>
              <div className="progress-stats">
                <div className="stat">
                  <span>12</span>
                  <p>Sessions</p>
                </div>
                <div className="stat">
                  <span>45h</span>
                  <p>Learning</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Stats Section */}
      <motion.section 
        className="stats-section"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="stats-container">
          {stats.map((stat, index) => (
            <motion.div key={index} className="stat-item" variants={itemVariants}>
              <h3>{stat.number}</h3>
              <p>{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Features Section */}
      <motion.section 
        id="features"
        className="features-section"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="section-container">
          <motion.div className="section-header" variants={itemVariants}>
            <h2>Why Choose MentorMe?</h2>
            <p>Everything you need to accelerate your learning journey</p>
          </motion.div>
          
          <div className="features-grid">
            {features.map((feature, index) => (
              <motion.div 
                key={index} 
                className="feature-card"
                variants={itemVariants}
                whileHover={{ y: -5, scale: 1.02 }}
              >
                <div className="feature-icon">
                  <feature.icon />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Categories Section */}
      <motion.section 
        id="categories"
        className="categories-section"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="section-container">
          <motion.div className="section-header" variants={itemVariants}>
            <h2>Popular Categories</h2>
            <p>Find expert mentors in your field of interest</p>
          </motion.div>
          
          <div className="categories-grid">
            {categories.map((category, index) => (
              <motion.div 
                key={index} 
                className="category-card"
                variants={itemVariants}
                whileHover={{ scale: 1.05 }}
                style={{ '--category-color': category.color }}
              >
                <div className="category-icon">
                  <category.icon />
                </div>
                <h3>{category.name}</h3>
                <p>{category.mentors} mentors available</p>
                <button className="category-btn">
                  Explore <FiArrowRight />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Testimonials Section */}
      <motion.section 
        id="testimonials"
        className="testimonials-section"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="section-container">
          <motion.div className="section-header" variants={itemVariants}>
            <h2>Success Stories</h2>
            <p>Hear from students who transformed their careers</p>
          </motion.div>
          
          <div className="testimonials-container">
            <div className="testimonial-slider">
              <motion.div 
                className="testimonial-card active"
                key={currentTestimonial}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
              >
                <div className="testimonial-content">
                  <div className="rating">
                    {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                      <FiStar key={i} className="star" />
                    ))}
                  </div>
                  <p>"{testimonials[currentTestimonial].text}"</p>
                </div>
                <div className="testimonial-author">
                  <div className="author-avatar">
                    {testimonials[currentTestimonial].name.charAt(0)}
                  </div>
                  <div className="author-info">
                    <h4>{testimonials[currentTestimonial].name}</h4>
                    <p>{testimonials[currentTestimonial].role}</p>
                  </div>
                </div>
              </motion.div>
            </div>
            
            <div className="testimonial-controls">
              <button 
                onClick={() => setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length)}
              >
                <FiChevronLeft />
              </button>
              <div className="testimonial-dots">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    className={`dot ${index === currentTestimonial ? 'active' : ''}`}
                    onClick={() => setCurrentTestimonial(index)}
                  />
                ))}
              </div>
              <button 
                onClick={() => setCurrentTestimonial((prev) => (prev + 1) % testimonials.length)}
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section 
        className="cta-section"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="cta-container">
          <motion.div className="cta-content" variants={itemVariants}>
            <h2>Ready to Start Your Journey?</h2>
            <p>Join thousands of learners who are already transforming their careers with expert mentorship.</p>
            <div className="cta-features">
              <div className="cta-feature">
                <FiCheck /> One-on-one sessions
              </div>
              <div className="cta-feature">
                <FiCheck /> Flexible scheduling
              </div>
              <div className="cta-feature">
                <FiCheck /> Progress tracking
              </div>
            </div>
            <button 
              className="cta-button primary large"
              onClick={() => navigate('/signup')}
            >
              Get Started Today <FiArrowRight />
            </button>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
};

export default ModernHome;
