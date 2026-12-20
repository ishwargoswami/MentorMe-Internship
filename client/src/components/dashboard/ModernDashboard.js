import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiHome, FiUser, FiCalendar, FiMessageSquare, FiVideo, 
  FiSettings, FiBell, FiSearch, FiMenu, FiX,
  FiTrendingUp, FiDollarSign, FiClock, FiStar
} from 'react-icons/fi';
import './ModernDashboard.css';

const ModernDashboard = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const [notifications] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState(null);

  const [stats, setStats] = useState({
    totalSessions: 0,
    totalEarnings: 0,
    averageRating: '—',
    upcomingCount: 0
  });

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        setLoadingData(true);
        setDataError(null);

        const bookingsRes = await axios.get('/api/auth/bookings?limit=50');
        const list = Array.isArray(bookingsRes.data?.data) ? bookingsRes.data.data : [];

        if (!isMounted) return;

        setBookings(list);

        const completed = list.filter((b) => b.status === 'completed');
        const upcoming = list.filter((b) => b.status === 'pending' || b.status === 'confirmed');
        const totalEarnings = completed.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

        const ratings = completed
          .map((b) => b.feedback?.menteeRating)
          .filter((r) => typeof r === 'number');
        const averageRating = ratings.length
          ? (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1)
          : '—';

        setStats({
          totalSessions: list.length,
          totalEarnings,
          averageRating,
          upcomingCount: upcoming.length
        });
      } catch (err) {
        if (!isMounted) return;
        setDataError(err.response?.data?.message || 'Unable to load dashboard data right now.');
      } finally {
        if (isMounted) setLoadingData(false);
      }
    };

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  const sidebarItems = [
    { id: 'overview', icon: FiHome, label: 'Overview' },
    { id: 'profile', icon: FiUser, label: 'Profile' },
    { id: 'calendar', icon: FiCalendar, label: 'Calendar' },
    { id: 'messages', icon: FiMessageSquare, label: 'Messages' },
    { id: 'sessions', icon: FiVideo, label: 'Sessions' },
    { id: 'settings', icon: FiSettings, label: 'Settings' }
  ];

  const sidebarVariants = {
    open: {
      x: 0,
      transition: { type: "spring", stiffness: 300, damping: 30 }
    },
    closed: {
      x: "-100%",
      transition: { type: "spring", stiffness: 300, damping: 30 }
    }
  };

  const contentVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, staggerChildren: 0.1 }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1 }
  };

  const renderOverview = () => (
    <motion.div
      className="dashboard-overview"
      variants={contentVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Welcome Section */}
      <motion.div className="welcome-section" variants={cardVariants}>
        <div className="welcome-content">
          <h1>Welcome back, {user?.username}! 👋</h1>
          <p>Here's what's happening with your mentoring journey today.</p>
        </div>
        <div className="welcome-actions">
          <button
            className="action-btn primary"
            onClick={() => setActiveSection('calendar')}
          >
            <FiCalendar /> Schedule Session
          </button>
          <button
            className="action-btn secondary"
            onClick={() => setActiveSection('messages')}
          >
            <FiMessageSquare /> View Messages
          </button>
        </div>
      </motion.div>

      {dataError && (
        <div className="section-placeholder" style={{ color: '#dc2626' }}>
          {dataError}
        </div>
      )}

      {/* Stats Cards */}
      <motion.div className="stats-grid" variants={cardVariants}>
        <div className="stat-card">
          <div className="stat-icon sessions">
            <FiVideo />
          </div>
          <div className="stat-content">
            <h3>{loadingData ? '…' : stats.totalSessions}</h3>
            <p>Total Sessions</p>
            <span className="stat-change neutral">
              {stats.upcomingCount} upcoming
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon earnings">
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <h3>{loadingData ? '…' : `$${stats.totalEarnings}`}</h3>
            <p>Completed Earnings</p>
            <span className="stat-change neutral">From completed bookings</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon rating">
            <FiStar />
          </div>
          <div className="stat-content">
            <h3>{loadingData ? '…' : stats.averageRating}</h3>
            <p>Average Rating</p>
            <span className="stat-change neutral">Based on reviews</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon response">
            <FiClock />
          </div>
          <div className="stat-content">
            <h3>{loadingData ? '…' : stats.upcomingCount}</h3>
            <p>Pending / Confirmed</p>
            <span className="stat-change neutral">Scheduled sessions</span>
          </div>
        </div>
      </motion.div>

      {/* Recent Activity */}
      <motion.div className="activity-section" variants={cardVariants}>
        <h2>Recent Activity</h2>
        <div className="activity-grid">
          <div className="activity-card">
            <h3>Upcoming Sessions</h3>
            <div className="session-list">
              {loadingData ? (
                <p>Loading sessions…</p>
              ) : bookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').length === 0 ? (
                <p>No upcoming sessions scheduled yet.</p>
              ) : (
                bookings
                  .filter((b) => b.status === 'pending' || b.status === 'confirmed')
                  .slice(0, 5)
                  .map((booking) => {
                    const otherUser =
                      booking.mentor?._id === user?.id || booking.mentor?.id === user?.id
                        ? booking.mentee
                        : booking.mentor;
                    return (
                      <div className="session-item" key={booking._id}>
                        <div className="session-info">
                          <h4>{booking.service?.title || 'Mentoring Session'}</h4>
                          <p>with {otherUser?.username || 'Participant'}</p>
                        </div>
                        <div className="session-time">
                          <span>
                            {booking.scheduledDate
                              ? new Date(booking.scheduledDate).toLocaleDateString()
                              : ''}{' '}
                            {booking.scheduledTime || ''}
                          </span>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>

          <div className="activity-card">
            <h3>Recent Reviews</h3>
            <div className="review-list">
              {loadingData ? (
                <p>Loading reviews…</p>
              ) : bookings.filter((b) => b.feedback?.menteeReview).length === 0 ? (
                <p>No reviews yet.</p>
              ) : (
                bookings
                  .filter((b) => b.feedback?.menteeReview)
                  .slice(0, 5)
                  .map((booking) => (
                    <div className="review-item" key={booking._id}>
                      <div className="review-rating">
                        {[...Array(booking.feedback?.menteeRating || 0)].map((_, i) => (
                          <FiStar key={i} className="star filled" />
                        ))}
                      </div>
                      <p>"{booking.feedback.menteeReview}"</p>
                      <span>- {booking.mentee?.username || 'Mentee'}</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return renderOverview();
      case 'profile':
        return <div className="section-placeholder">Profile Management Coming Soon...</div>;
      case 'calendar':
        return <div className="section-placeholder">Advanced Calendar Coming Soon...</div>;
      case 'messages':
        return <div className="section-placeholder">Real-time Messages Coming Soon...</div>;
      case 'sessions':
        return <div className="section-placeholder">Session Management Coming Soon...</div>;
      case 'settings':
        return <div className="section-placeholder">Settings Panel Coming Soon...</div>;
      default:
        return renderOverview();
    }
  };

  return (
    <div className="modern-dashboard">
      {/* Mobile Menu Button */}
      <button
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <FiX /> : <FiMenu />}
      </button>

      {/* Sidebar */}
      <motion.aside
        className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}
        variants={sidebarVariants}
        initial="closed"
        animate={sidebarOpen ? "open" : "closed"}
      >
        <div className="sidebar-header">
          <h2>MentorMe</h2>
          <div className="user-badge">
            <div className="user-avatar">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.username}</span>
              <span className="user-role">{user?.role}</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveSection(item.id);
                setSidebarOpen(false);
              }}
            >
              <item.icon />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-left">
            <h1>{sidebarItems.find(item => item.id === activeSection)?.label}</h1>
          </div>
          <div className="header-right">
            <div className="search-box">
              <FiSearch />
              <input type="text" placeholder="Search..." />
            </div>
            <div className="notifications">
              <button className="notification-btn">
                <FiBell />
                {notifications.filter(n => n.unread).length > 0 && (
                  <span className="notification-badge">
                    {notifications.filter(n => n.unread).length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="dashboard-content">
          <AnimatePresence mode="wait">
            {renderContent()}
          </AnimatePresence>
        </div>
      </main>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default ModernDashboard;

