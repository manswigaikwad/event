import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(false);

  // Persist token
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  // Persist user
  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token: jwt, user: userData, message } = res.data;
      setToken(jwt);
      setUser(userData);
      toast.success(message || 'Login successful');
      return { success: true };
    } catch (err) {
      toast.error(err.message || 'Login failed');
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (data) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', data);
      const { token: jwt, user: userData, message } = res.data;
      setToken(jwt);
      setUser(userData);
      toast.success(message || 'Account created successfully');
      return { success: true };
    } catch (err) {
      toast.error(err.message || 'Registration failed');
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profile) => {
    setLoading(true);
    try {
      const res = await api.put('/auth/profile', profile);
      setUser(res.data.user);
      toast.success('Profile updated successfully');
      return { success: true };
    } catch (err) {
      toast.error(err.message || 'Profile update failed');
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const uploadAvatar = async (file) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await api.post('/auth/upload-avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUser((prev) => ({ ...prev, profileImage: res.data.imageUrl }));
      toast.success('Profile image uploaded');
      return { success: true };
    } catch (err) {
      toast.error(err.message || 'Avatar upload failed');
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    toast.success('Logged out');
  };

  const isAuthenticated = !!token;

  const value = useMemo(
    () => ({ token, user, loading, isAuthenticated, setUser, login, register, updateProfile, uploadAvatar, logout }),
    [token, user, loading, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
