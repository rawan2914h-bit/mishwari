// إعدادات إمكانية الوصول والمظهر (شاشة 10 Settings في Figma).
// تنحفظ في الجهاز وفي Firebase (إذا مربوط) وترجع عند فتح التطبيق.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_FAVORITE_STOP_IDS } from '../shared/demoData';
import { loadUserData, saveUserData } from '../rawan/db';

export const DEFAULT_SETTINGS = {
  largeText: false, // نص كبير
  voiceAlerts: false, // تنبيهات صوتية (قراءة الوقت بصوت)
  vibration: true, // الاهتزاز مع التنبيه
  highContrast: false, // تباين عالٍ (يدوي)
  autoContrast: true, // تفعيل التباين تلقائيًا عند كثرة الأخطاء
  darkMode: false, // الوضع الداكن
  language: 'ar',
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState(DEFAULT_FAVORITE_STOP_IDS);
  const [source, setSource] = useState('loading');

  // استرجاع البيانات عند فتح التطبيق
  useEffect(() => {
    let alive = true;
    loadUserData().then((data) => {
      if (!alive) return;
      if (data.settings) setSettings((s) => ({ ...s, ...data.settings }));
      if (Array.isArray(data.favorites) && data.favorites.length) setFavorites(data.favorites);
      setSource(data.source);
    });
    return () => { alive = false; };
  }, []);

  const update = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveUserData({ settings: next });
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((stopId) => {
    setFavorites((prev) => {
      const next = prev.includes(stopId) ? prev.filter((id) => id !== stopId) : [...prev, stopId];
      saveUserData({ favorites: next });
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, update, favorites, toggleFavorite, source }),
    [settings, update, favorites, toggleFavorite, source]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings لازم يُستخدم داخل <SettingsProvider>');
  return ctx;
}
