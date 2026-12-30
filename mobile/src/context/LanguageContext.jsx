import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState('mr');

  useEffect(() => {
    AsyncStorage.getItem('app_lang')
      .then((saved) => {
        if (saved === 'mr' || saved === 'en') setLang(saved);
      })
      .catch(() => {});
  }, []);

  const toggleLanguage = useCallback(async () => {
    setLang((prev) => {
      const next = prev === 'mr' ? 'en' : 'mr';
      AsyncStorage.setItem('app_lang', next).catch(() => {});
      return next;
    });
  }, []);

  const isMarathi = lang === 'mr';
  const t = useCallback((mr, en) => (lang === 'mr' ? mr : en), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, isMarathi, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
};
