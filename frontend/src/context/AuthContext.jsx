import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getApiBase, getStoredToken, setStoredToken } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveTick, setLiveTick] = useState(0);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((title, message, type = 'info') => {
    setToast({ id: Date.now(), title, message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 4500 ? null : prev));
    }, 4800);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      await fetchNotifications();
    } catch {
      setStoredToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Real-time Server-Sent Events subscription when signed in
  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) return undefined;

    const url = `${getApiBase()}/events/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);

    const handleLive = (eventName) => (e) => {
      setLiveTick((t) => t + 1);
      fetchNotifications();
      try {
        const payload = JSON.parse(e.data || '{}');
        if (eventName === 'application:updated' && payload.application) {
          showToast(
            `Application ${payload.application.application_uid}`,
            `Status updated to ${payload.application.status}`,
            'success'
          );
        } else if (eventName === 'service:updated' && payload.serviceRequest) {
          showToast(
            `Service ${payload.serviceRequest.ticket_uid}`,
            `Status updated to ${payload.serviceRequest.status}`,
            'info'
          );
        } else if (eventName === 'document:verified' && payload.document) {
          showToast(
            'Document Verification Update',
            `${payload.document.original_name}: ${payload.document.verification_status}`,
            payload.document.verification_status === 'Verified' ? 'success' : 'warning'
          );
        } else if (eventName === 'application:created' && user.role === 'admin' && payload.application) {
          showToast(
            'New Solar Registration',
            `${payload.application.application_uid} (${payload.application.capacity_kw} kW)`,
            'info'
          );
        }
      } catch {
        // ignore parse issue
      }
    };

    const events = [
      'application:created',
      'application:updated',
      'document:uploaded',
      'document:verified',
      'service:created',
      'service:updated',
      'enquiry:new',
    ];
    const listeners = events.map((ev) => {
      const fn = handleLive(ev);
      es.addEventListener(ev, fn);
      return [ev, fn];
    });

    return () => {
      listeners.forEach(([ev, fn]) => es.removeEventListener(ev, fn));
      es.close();
    };
  }, [user, fetchNotifications, showToast]);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await fetchNotifications();
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await fetchNotifications();
    return data.user;
  };

  const adminLogin = async (email, password) => {
    const data = await apiRequest('/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await fetchNotifications();
    return data.user;
  };

  const applySession = async (token, nextUser) => {
    setStoredToken(token);
    setUser(nextUser);
    await fetchNotifications();
  };

  const logout = () => {
    setStoredToken('');
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markNotificationRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    await fetchNotifications();
  };

  const markAllNotificationsRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    await fetchNotifications();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        unreadCount,
        liveTick,
        toast,
        dismissToast: () => setToast(null),
        showToast,
        login,
        adminLogin,
        register,
        applySession,
        logout,
        refreshProfile: loadSession,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
