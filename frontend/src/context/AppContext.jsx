import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [gameProfile, setGameProfile] = useState(null);
  const [todayWellbeing, setTodayWellbeing] = useState(null);
  const [activeSchedule, setActiveSchedule] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => {
      setNotification((curr) => (curr && curr.id ? null : curr));
    }, 6000);
  };

  const clearNotification = () => setNotification(null);

  const refreshGameProfile = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/game/profile');
      setGameProfile(res.data);
    } catch (err) {
      console.error('Error fetching game profile', err);
    }
  }, [isAuthenticated]);

  const refreshWellbeing = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/wellbeing/today');
      setTodayWellbeing(res.data);
    } catch (err) {
      console.error('Error fetching today wellbeing', err);
    }
  }, [isAuthenticated]);

  const refreshSchedule = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/ai/active-schedule');
      setActiveSchedule(res.data);
    } catch (err) {
      console.error('Error fetching schedule', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshGameProfile();
      refreshWellbeing();
      refreshSchedule();
    } else {
      setGameProfile(null);
      setTodayWellbeing(null);
      setActiveSchedule(null);
    }
  }, [isAuthenticated, refreshGameProfile, refreshWellbeing, refreshSchedule]);

  return (
    <AppContext.Provider
      value={{
        gameProfile,
        todayWellbeing,
        activeSchedule,
        notification,
        showNotification,
        clearNotification,
        refreshGameProfile,
        refreshWellbeing,
        refreshSchedule,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
