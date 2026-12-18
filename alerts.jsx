// نظام التنبيهات قبل وصول الباص (Arrival Alerts): ٥ / ١٠ / ١٥ دقيقة،
// بطرق: إشعار، صوت، اهتزاز، تنبيه صوتي. التنبيهات تنحفظ وترجع من قاعدة البيانات.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadAlerts, saveAlerts } from '../rawan/db';
import { useFriction } from '../rawan/useFrictionTracker';
import { formatTime, minutesText } from '../shared/tripUtils';
import { fireAlertEffects } from './alertEffects';
import { useSettings } from './settings';

export const ALERT_OPTIONS = [5, 10, 15];
export const DEFAULT_METHODS = { notification: true, sound: false, vibration: false, voice: false };
const MIN = 60 * 1000;
const CHECK_EVERY_MS = 5000;

const AlertsContext = createContext(null);

export function alertFireTime(alert) {
  return new Date(alert.arrivalAt - alert.minutesBefore * MIN);
}

export function AlertsProvider({ children }) {
  const { settings } = useSettings();
  const { reportSystemIssue } = useFriction();
  const [alerts, setAlerts] = useState([]);
  const [banner, setBanner] = useState(null); // التنبيه الظاهر داخل التطبيق
  const [source, setSource] = useState('loading');
  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  useEffect(() => {
    loadAlerts().then(({ alerts: loaded, source: src }) => {
      // تنبيهات قديمة انتهى وقتها ما نرجعها كمفعّلة
      setAlerts(loaded.map((a) => (a.status === 'active' && a.arrivalAt < Date.now() ? { ...a, status: 'expired' } : a)));
      setSource(src);
    });
  }, []);

  const commit = useCallback((updater) => {
    setAlerts((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveAlerts(next);
      return next;
    });
  }, []);

  const createAlert = useCallback(({ trip, stop, minutesBefore, methods, replaceId }) => {
    const alert = {
      id: replaceId ?? `al-${Date.now().toString(36)}`,
      tripId: trip.id,
      stopId: stop.id,
      stopName: stop.name,
      route: trip.route,
      direction: trip.direction,
      scheduledAt: trip.scheduled.getTime(),
      arrivalAt: (trip.expected ?? trip.scheduled).getTime(),
      minutesBefore,
      methods,
      status: 'active',
      createdAt: Date.now(),
    };
    commit((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)]);
    return alert;
  }, [commit]);

  const cancelAlert = useCallback((id) => {
    commit((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)));
  }, [commit]);

  const fire = useCallback((alert) => {
    const s = settingsRef.current;
    const methods = {
      ...alert.methods,
      vibration: alert.methods.vibration && s.vibration,
      voice: alert.methods.voice || s.voiceAlerts,
    };
    const arrival = formatTime(new Date(alert.arrivalAt));
    const mins = Math.max(1, Math.round((alert.arrivalAt - Date.now()) / MIN));
    const body = `${alert.route} يوصل ${alert.stopName} الساعة ${arrival}`;
    const result = fireAlertEffects({
      methods,
      title: `الباص يوصل بعد ${minutesText(mins)}`,
      body,
      spokenText: `تنبيه من مشواري. الباص ${alert.route} يوصل ${alert.stopName} بعد ${minutesText(mins)}، الساعة ${arrival}.`,
    });
    // إذا الإشعار المطلوب ما ظهر (الإذن مرفوض) نسجله — جزء من اكتشاف فشل التنبيه
    if (methods.notification && result.notification === false) {
      reportSystemIssue('notification_blocked', { alertId: alert.id });
    }
    setBanner({ ...alert, mins, arrival });
    commit((prev) => prev.map((a) => (a.id === alert.id ? { ...a, status: 'fired', firedAt: Date.now() } : a)));
    return result;
  }, [commit, reportSystemIssue]);

  // المجدول: يفحص كل ٥ ثواني إذا جا وقت أي تنبيه
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      alerts.filter((a) => a.status === 'active' && now >= alertFireTime(a).getTime()).forEach(fire);
    }, CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, [alerts, fire]);

  const value = useMemo(() => ({
    alerts,
    activeAlerts: alerts.filter((a) => a.status === 'active'),
    createAlert,
    cancelAlert,
    fireNow: (id) => { const a = alerts.find((x) => x.id === id); if (a) fire(a); },
    banner,
    dismissBanner: () => setBanner(null),
    source,
  }), [alerts, createAlert, cancelAlert, fire, banner, source]);

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}

export function useAlerts() {
  const ctx = useContext(AlertsContext);
  if (!ctx) throw new Error('useAlerts لازم يُستخدم داخل <AlertsProvider>');
  return ctx;
}

/** التنبيه داخل التطبيق: يظهر حتى لو الإشعارات مقفلة، ويقرأه قارئ الشاشة (role=alert) */
export function AlertBanner() {
  const { banner, dismissBanner } = useAlerts();
  if (!banner) return null;
  return (
    <div className="rw-alert-banner" role="alert">
      <div>
        <p className="rw-alert-banner__title">الباص يوصل بعد {minutesText(banner.mins)}</p>
        <p>{banner.route} · {banner.stopName} · الساعة {banner.arrival}</p>
      </div>
      <button type="button" className="rw-btn rw-btn--on-dark rw-btn--sm" onClick={dismissBanner}>تمام</button>
    </div>
  );
}
