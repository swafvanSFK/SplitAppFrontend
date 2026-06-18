import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeGroup, setActiveGroup] = useState(null);

  useEffect(() => {
    // Load persisted user on startup
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('@user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
        const storedGroup = await AsyncStorage.getItem('@active_group');
        if (storedGroup) {
          setActiveGroup(JSON.parse(storedGroup));
        }
      } catch (error) {
        console.error('Failed to load user session:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (userData) => {
    try {
      await AsyncStorage.setItem('@user', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      console.error('Failed to save user session:', error);
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@user');
      await AsyncStorage.removeItem('@active_group');
      setUser(null);
      setActiveGroup(null);
    } catch (error) {
      console.error('Failed to clear user session:', error);
    }
  };

  const updateActiveGroup = async (group) => {
    try {
      if (group) {
        await AsyncStorage.setItem('@active_group', JSON.stringify(group));
      } else {
        await AsyncStorage.removeItem('@active_group');
      }
      setActiveGroup(group);
    } catch (error) {
      console.error('Failed to save active group:', error);
    }
  };

  return (
    <UserContext.Provider value={{ user, loading, login, logout, activeGroup, setActiveGroup: updateActiveGroup }}>
      {children}
    </UserContext.Provider>
  );
};

