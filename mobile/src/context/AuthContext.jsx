import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import api, { setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(async () => {
    setUser(null);
    setToken(null);
    await SecureStore.deleteItemAsync('auth_token').catch(() => {});
    await SecureStore.deleteItemAsync('auth_user').catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      try {
        const savedToken = await SecureStore.getItemAsync('auth_token');
        const savedUserStr = await SecureStore.getItemAsync('auth_user');
        if (savedToken && savedUserStr) {
          if (mounted) {
            setToken(savedToken);
            setUser(JSON.parse(savedUserStr));
          }
          // Refresh user profile silently from backend
          try {
            const res = await api.get('/auth/me');
            if (res.data?.success && mounted) {
              setUser(res.data.user);
              await SecureStore.setItemAsync('auth_user', JSON.stringify(res.data.user));
            }
          } catch {
            // If token is invalid/expired, interceptor will clear session
          }
        }
      } catch (e) {
        console.warn('Failed to restore session:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (identifier, password) => {
    const res = await api.post('/auth/login', {
      identifier,
      email: identifier,
      password
    });
    if (res.data?.success) {
      const { token: newToken, user: newUser } = res.data;
      setToken(newToken);
      setUser(newUser);
      await SecureStore.setItemAsync('auth_token', newToken);
      await SecureStore.setItemAsync('auth_user', JSON.stringify(newUser));
      return newUser;
    }
    throw new Error(res.data?.message || 'Login failed');
  };

  const logout = async () => {
    await clearSession();
  };

  const updateUser = async (nextUser) => {
    setUser(nextUser);
    await SecureStore.setItemAsync('auth_user', JSON.stringify(nextUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        updateUser,
        isAuthenticated: !!token && !!user,
        isPrincipal: user?.role === 'principal',
        isTeacher: user?.role === 'teacher'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
