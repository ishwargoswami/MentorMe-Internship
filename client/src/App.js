import React from 'react';
import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context Providers
import { AuthProvider, useAuth } from './components/auth/AuthContext';

// Modern Components
import ModernHome from './components/modern/ModernHome';
import ModernLogin from './components/auth/ModernLogin';
import ModernSignUp from './components/auth/ModernSignUp';
import ModernDashboard from './components/dashboard/ModernDashboard';

// Legacy Components (for backward compatibility)
import Expert from './components/Expert';
import Home from './components/Home';
import SignUp from './components/SignUp';
import Login from './components/Login';
import Why from './components/Why';
import Footer from './components/Footer';
import About from './components/About';
import ContactForm from './components/ContactForm';
import Dashboard from './components/Dashboard';
import Profile from './components/pages/Profile';
import Service from './components/pages/Service';
import Calendar from './components/pages/Calendar';
import Dm from './components/pages/Dm';
import Edit from './components/pages/Edit';
import Videocall from './components/pages/Videocall';
import Vc from './components/pages/Vc';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner-large"></div>
        <p>Loading...</p>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner-large"></div>
        <p>Loading...</p>
      </div>
    );
  }
  
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

function AppContent() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          {/* Modern Routes */}
          <Route path="/" element={<ModernHome />} />
          <Route path="/modern" element={<ModernHome />} />
          
          {/* Authentication Routes */}
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <ModernLogin />
              </PublicRoute>
            } 
          />
          <Route 
            path="/signup" 
            element={
              <PublicRoute>
                <ModernSignUp />
              </PublicRoute>
            } 
          />
          
          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <ModernDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Legacy Routes (for backward compatibility) */}
          <Route path="/legacy-home" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/Expert" element={<Expert />} />
          <Route path="/legacy-signup" element={<SignUp />} />
          <Route path="/legacy-login" element={<Login />} />
          <Route path="/Why" element={<Why />} />
          <Route path="/About" element={<About />} />
          <Route path="/ContactForm" element={<ContactForm />} />
          <Route path="/Footer" element={<Footer />} />
          
          {/* Legacy Dashboard Routes */}
          <Route path="/legacy-dashboard" element={<Dashboard />} />
          <Route path="/Dashboard/Profile" element={<Profile />} />
          <Route path="/Dashboard/Service" element={<Service />} />
          <Route path="/Dashboard/Calendar" element={<Calendar />} />
          <Route path="/Dashboard/DM" element={<Dm />} />
          <Route path="/Dashboard/Profile/Edit" element={<Edit />} />
          <Route path="/Dashboard/videocall" element={<Videocall />} />
          <Route path="/Dashboard/Vc" element={<Vc />} />
          
          {/* Redirect old dashboard routes to new dashboard */}
          <Route path="/Dashboard" element={<Navigate to="/dashboard" replace />} />
          
          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      
      {/* Toast Notifications */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        style={{
          fontSize: '14px',
          fontFamily: 'inherit'
        }}
      />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
