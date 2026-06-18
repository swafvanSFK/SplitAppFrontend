import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS as darkColors } from '../constants/theme';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('user-theme');
        if (savedTheme) {
          setTheme(savedTheme);
        }
      } catch (error) {
        console.error('Failed to load theme preference', error);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = async () => {
    try {
      const newTheme = theme === 'dark' ? 'light' : 'dark';
      setTheme(newTheme);
      await AsyncStorage.setItem('user-theme', newTheme);
    } catch (error) {
      console.error('Failed to save theme preference', error);
    }
  };

  const lightColors = {
    primary: '#7C3AED',         // Rich Purple
    primaryDark: '#5B21B6',     // Deep Indigo
    background: '#F8FAFC',      // Off-White/Light Gray
    card: 'rgba(255, 255, 255, 0.82)', // Frosted glass light card
    cardBorder: 'rgba(15, 23, 42, 0.08)', // Soft slate shadow border
    text: '#0F172A',            // Slate 900 dark text
    textLight: '#475569',       // Slate 600
    textMuted: '#94A3B8',       // Slate 400
    textLabel: '#334155',       // Slate 700
    iconDark: '#7C3AED',
    positive: '#10B981',        // Emerald success
    negative: '#EF4444',        // Red negative
  };

  const colors = theme === 'dark' ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};
