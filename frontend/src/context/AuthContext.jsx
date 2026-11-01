import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('studora_token') || null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('studora_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
        } catch (err) {
          console.error('Failed to restore session', err);
          localStorage.removeItem('studora_token');
          localStorage.removeItem('studora_user');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { access_token, user_id, full_name } = res.data;
    localStorage.setItem('studora_token', access_token);
    const userData = { id: user_id, email, full_name };
    localStorage.setItem('studora_user', JSON.stringify(userData));
    setToken(access_token);
    setUser(userData);
    return res.data;
  };

  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    const { access_token, user_id, email, full_name } = res.data;
    localStorage.setItem('studora_token', access_token);
    const uData = { id: user_id, email, full_name };
    localStorage.setItem('studora_user', JSON.stringify(uData));
    setToken(access_token);
    setUser(uData);
    return res.data;
  };

  const loginAsDemo = async () => {
    return login('rahul@studora.edu', 'Rahul123!');
  };

  const logout = () => {
    localStorage.removeItem('studora_token');
    localStorage.removeItem('studora_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        loginAsDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
