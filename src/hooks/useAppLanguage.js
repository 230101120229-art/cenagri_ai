import { useEffect, useState } from 'react';

const normalizeAppLanguage = (value) => {
  const next = String(value || '').toLowerCase();
  if (next === 'hi' || next === 'en') return next;
  return 'en';
};

const useAppLanguage = () => {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('selectedLanguage') || 'en';
    const normalized = normalizeAppLanguage(saved);
    if (normalized !== saved) {
      localStorage.setItem('selectedLanguage', normalized);
    }
    return normalized;
  });

  useEffect(() => {
    const handleLanguageChange = (e) => {
      const lang = normalizeAppLanguage(e?.detail?.language || 'en');
      localStorage.setItem('selectedLanguage', lang);
      setLanguage(lang);
    };

    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  return language;
};

export default useAppLanguage;
