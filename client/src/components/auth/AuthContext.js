import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isLoading: Boolean(localStorage.getItem('token')),
  isAuthenticated: false,
  error: null
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        isLoading: true,
        error: null
      };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        isLoading: false,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.tokens.accessToken,
        refreshToken: action.payload.tokens.refreshToken,
        error: null
      };
    case 'AUTH_FAIL':
      return {
        ...state,
        isLoading: false,
        isAuthenticated: false,
        user: null,
        token: null,
        refreshToken: null,
        error: action.payload
      };
    case 'LOGOUT':
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        token: null,
        refreshToken: null,
        error: null
      };
    case 'TOKEN_REFRESHED':
      return {
        ...state,
        token: action.payload.accessToken,
        refreshToken: action.payload.refreshToken || state.refreshToken
      };
    case 'UPDATE_USER':
      return {
        ...state,
        isLoading: false,
        isAuthenticated: true,
        user: { ...state.user, ...action.payload }
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Set up axios interceptors
  useEffect(() => {
    // Request interceptor to add token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        if (state.token) {
          config.headers.Authorization = `Bearer ${state.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        const isRefreshRequest = originalRequest?.url?.includes('/api/auth/refresh-token');
        const isAuthEntryRequest =
          originalRequest?.url?.includes('/api/auth/signin') ||
          originalRequest?.url?.includes('/api/auth/register');

        if (
          error.response?.status === 401 &&
          state.refreshToken &&
          !originalRequest?._retry &&
          !isRefreshRequest &&
          !isAuthEntryRequest
        ) {
          originalRequest._retry = true;
          try {
            const response = await axios.post('/api/auth/refresh-token', {
              refreshToken: state.refreshToken
            });

            const { accessToken, refreshToken: newRefreshToken } = response.data.data.tokens;
            localStorage.setItem('token', accessToken);
            if (newRefreshToken) {
              localStorage.setItem('refreshToken', newRefreshToken);
            }

            dispatch({
              type: 'TOKEN_REFRESHED',
              payload: { accessToken, refreshToken: newRefreshToken }
            });

            // Retry the original request
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return axios.request(originalRequest);
          } catch (refreshError) {
            await logout();
            toast.error('Session expired. Please login again.');
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [state.token, state.refreshToken]);

  // Check if user is authenticated on app load
  useEffect(() => {
    if (state.token) {
      getCurrentUser();
    }
  }, []);

  const login = async (credentials) => {
    try {
      dispatch({ type: 'AUTH_START' });
      
      const response = await axios.post('/api/auth/signin', credentials);
      const { user, tokens } = response.data.data;

      // Store tokens in localStorage
      localStorage.setItem('token', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);

      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user, tokens }
      });

      toast.success(`Welcome back, ${user.username}!`);
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Login failed';
      dispatch({
        type: 'AUTH_FAIL',
        payload: message
      });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      dispatch({ type: 'AUTH_START' });
      
      const response = await axios.post('/api/auth/register', userData);
      const { user, tokens } = response.data.data;

      // Store tokens in localStorage
      localStorage.setItem('token', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);

      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user, tokens }
      });

      toast.success('Registration successful! Welcome to MentorMe!');
      return { success: true };
    } catch (error) {
      const details = error.response?.data?.details;
      const message =
        (Array.isArray(details) && details.length > 0 ? details[0].message : null) ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Registration failed';
      dispatch({
        type: 'AUTH_FAIL',
        payload: message
      });
      toast.error(message);
      return { success: false, error: message, details };
    }
  };

  const logout = async () => {
    try {
      if (state.refreshToken) {
        await axios.post('/api/auth/logout', {
          refreshToken: state.refreshToken
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      
      dispatch({ type: 'LOGOUT' });
      toast.success('Logged out successfully');
    }
  };

  const getCurrentUser = async () => {
    try {
      dispatch({ type: 'AUTH_START' });
      const response = await axios.get('/api/auth/me');
      const { user, profile } = response.data.data;

      dispatch({
        type: 'UPDATE_USER',
        payload: { ...user, profile }
      });
    } catch (error) {
      console.error('Get current user error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      dispatch({
        type: 'AUTH_FAIL',
        payload: null
      });
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await axios.post('/api/auth/edit', profileData);
      
      dispatch({
        type: 'UPDATE_USER',
        payload: { profileCompleted: true }
      });

      toast.success('Profile updated successfully!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Profile update failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const changePassword = async (passwordData) => {
    try {
      await axios.patch('/api/auth/change-password', passwordData);
      toast.success('Password changed successfully!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Password change failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const forgotPassword = async (email) => {
    try {
      await axios.post('/api/auth/forgot-password', { email });
      toast.success('Password reset link sent to your email!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Request failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    getCurrentUser,
    updateProfile,
    changePassword,
    forgotPassword,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;

