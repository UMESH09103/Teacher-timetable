import React, { createContext, useContext } from 'react';
import { lightColors } from '../theme/colors';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => (
  <ThemeContext.Provider
    value={{
      preference: 'light',
      mode: 'light',
      isDark: false,
      colors: lightColors,
      setThemeMode: () => {}
    }}
  >
    {children}
  </ThemeContext.Provider>
);

export const useAppTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      preference: 'light',
      mode: 'light',
      isDark: false,
      colors: lightColors,
      setThemeMode: () => {}
    };
  }
  return ctx;
};
