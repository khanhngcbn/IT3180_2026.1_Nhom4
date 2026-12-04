import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import translations from 'i18n/translations';

const STORAGE_KEY = 'app_language';

const LanguageContext = createContext({
  language: 'vi',
  setLanguage: () => {},
  t: (key) => key,
  tr: (vi, en) => vi,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'vi' || saved === 'en') {
        return saved;
      }
    } catch (e) {
      // Ignore storage errors
    }
    return 'vi';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch (e) {
      // Ignore storage errors
    }
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang) => {
    if (lang === 'vi' || lang === 'en') {
      setLanguageState(lang);
    }
  }, []);

  const t = useCallback(
    (key, params) => {
      const dict = translations[language] || translations.vi;
      let text = dict[key];
      if (text === undefined) {
        text = translations.en[key] !== undefined ? translations.en[key] : key;
      }
      if (params && typeof text === 'string') {
        Object.keys(params).forEach((paramKey) => {
          text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), params[paramKey]);
        });
      }
      return text;
    },
    [language]
  );

  const tr = useCallback(
    (viText, enText) => {
      return language === 'vi' ? viText : enText;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export default LanguageContext;
