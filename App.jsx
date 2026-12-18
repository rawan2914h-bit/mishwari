// مشواري — Phase 3. يجمع شغل يارا (الشاشات والتنقل) وروان (الذكاء التكيفي) وراما (التنبيهات وإمكانية الوصول).
import { useEffect, useMemo, useState } from 'react';
import { AdaptiveBanner } from './rawan/AdaptiveMessage';
import FrictionLogPanel from './rawan/FrictionLogPanel';
import LessCrowdedScreen from './rawan/LessCrowdedScreen';
import { saveLogEntry } from './rawan/db';
import { FrictionProvider, useFriction } from './rawan/useFrictionTracker';
import { AlertBanner, AlertsProvider, useAlerts } from './rama/alerts';
import { ConfirmationScreen, MyAlertsScreen } from './rama/AlertScreens';
import SetAlertScreen from './rama/SetAlertScreen';
import SettingsScreen from './rama/SettingsScreen';
import { SettingsProvider, useSettings } from './rama/settings';
import AppBar from './shared/AppBar';
import { DEFAULT_STOP_ID, generateTrips, STOPS } from './shared/demoData';
import { arrivalTime, findAlternative, formatTime, getNextTrip, getUpcomingTrips, isTripAvailable } from './shared/tripUtils';
import BottomNav from './yara/BottomNav';
import HomeScreen from './yara/HomeScreen';
import MapScreen from './yara/MapScreen';
import StopsScreen from './yara/StopsScreen';
import TimetableScreen from './yara/TimetableScreen';
import TripDetailsScreen from './yara/TripDetailsScreen';

const TABS = ['home', 'timetable', 'alerts', 'settings'];
const stopById = (id) => STOPS.find((s) => s.id === id) ?? STOPS[0];

export default function App() {
  return (
    <FrictionProvider onLogEntry={saveLogEntry}>
      <SettingsProvider>
        <AlertsProvider>
          <Shell />
        </AlertsProvider>
      </SettingsProvider>
    </FrictionProvider>
  );
}

function DevTools({ dataAvailable, setDataAvailable, compact }) {
  return (
    <div className="rw-devtools">
      <h2>أدوات التجربة</h2>
      <label className="rw-toggle">
        <input type="checkbox" checked={!dataAvailable} onChange={(e) => setDataAvailable(!e.target.checked)} />
        محاكاة انقطاع بيانات الباص
      </label>
      {!compact && (
        <p className="rw-muted">
          جربي: محطة «كلية الحاسبات» (باص ممتلئ + رحلة ملغاة)، «الكليات الصحية» (ما فيه بديل)، أو اتركي الشاشة ١٠ ثوانٍ بدون لمس.
        </p>
      )}
      <FrictionLogPanel />
    </div>
  );
}

function Shell() {
  const friction = useFriction();
  const { settings, update, favorites, toggleFavorite } = useSettings();
  const { activeAlerts, alerts } = useAlerts();

  const [tab, setTab] = useState('home');
  const [stack, setStack] = useState([]); // شاشات فوق التبويب: [{name, ...params}]
  const [stopId, setStopId] = useState(DEFAULT_STOP_ID);
  const [tt, setTt] = useState({ stopId: DEFAULT_STOP_ID, route: 'مسار ١', direction: 'ذهاب' });
  const [dataAvailable, setDataAvailable] = useState(true);
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [baseTime] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const { reportSystemIssue } = friction;
  useEffect(() => {
    if (!dataAvailable) reportSystemIssue('bus_data_unavailable', { stopId });
  }, [dataAvailable, stopId, reportSystemIssue]);

  const trips = useMemo(() => generateTrips(baseTime, { dataAvailable }), [baseTime, dataAvailable]);
  const tripById = (id) => trips.find((t) => t.id === id);
  const stop = stopById(stopId);
  const upcoming = getUpcomingTrips(trips, stop.id, now, stop.direction);
  const next = getNextTrip(trips, stop.id, now, stop.direction);
  const alternative = next?.crowding === 'full' ? findAlternative(next, trips, now) : null;

  // تذكير رحلة العودة (جدول محاضرات تجريبي): آخر محاضرة تنتهي بعد ٢٠ دقيقة من فتح التطبيق
  const returnSuggestion = useMemo(() => {
    const lectureEnd = new Date(Math.ceil((baseTime + 20 * 60000) / 300000) * 300000);
    const campus = stopById('cs');
    const trip = trips.filter((t) => t.stopId === campus.id && t.direction === 'عودة' && isTripAvailable(t, now)
      && arrivalTime(t) > lectureEnd).sort((a, b) => arrivalTime(a) - arrivalTime(b))[0];
    return trip ? { lectureEnd, trip, stop: campus } : null;
  }, [trips, baseTime, now]);

  // ----- الثيم وإمكانية الوصول -----
  const autoHc = settings.autoContrast && friction.needsHighContrast;
  const hc = settings.highContrast || autoHc;
  const dark = settings.darkMode || hc;
  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);

  // ----- التنقل -----
  const push = (screen) => setStack((s) => [...s, screen]);
  const back = () => setStack((s) => s.slice(0, -1));
  const goTab = (t) => { setTab(t); setStack([]); };
  const openTrip = (trip) => push({ name: 'details', tripId: trip.id });
  const openAlert = (trip, editing) => push({ name: 'setAlert', tripId: trip.id, editingId: editing?.id });

  const simplified = friction.isStruggling;
  const banner = simplified ? <AdaptiveBanner onShowAll={friction.dismissAdaptation} /> : null;
  const selected = selectedTripId && tripById(selectedTripId);
  const toast = selected ? (
    <p className="rw-toast" role="status">اخترتي رحلة {formatTime(arrivalTime(selected))} · {selected.route} ✓</p>
  ) : null;

  const current = stack[stack.length - 1];
  let content;
  if (current?.name === 'stops') {
    content = (
      <StopsScreen banner={banner} stops={STOPS} favoriteIds={favorites} defaultId={DEFAULT_STOP_ID}
        selectedId={current.target === 'timetable' ? tt.stopId : stopId} simplified={simplified} onBack={back}
        onToggleFavorite={toggleFavorite}
        onSelect={(s) => {
          if (current.target === 'timetable') {
            setTt((v) => ({ ...v, stopId: s.id, route: s.route }));
          } else { setStopId(s.id); setSelectedTripId(null); }
          back();
        }} />
    );
  } else if (current?.name === 'details' && tripById(current.tripId)) {
    const trip = tripById(current.tripId);
    content = (
      <TripDetailsScreen trip={trip} now={now} banner={banner} onBack={back} onAlert={() => openAlert(trip)}
        onMap={() => push({ name: 'map', tripId: trip.id })} onLessCrowded={() => push({ name: 'lessCrowded', tripId: trip.id })} />
    );
  } else if (current?.name === 'lessCrowded' && tripById(current.tripId)) {
    const trip = tripById(current.tripId);
    content = (
      <LessCrowdedScreen banner={banner} trip={trip} trips={trips} now={now} simplified={simplified} onBack={back}
        onChoose={(t, { withAlert }) => {
          setSelectedTripId(t.id);
          if (withAlert) setStack([{ name: 'setAlert', tripId: t.id }]);
          else setStack([]);
          setTab('home');
        }}
        onNotifyWhenAvailable={() => openAlert(trip)} />
    );
  } else if (current?.name === 'map' && tripById(current.tripId)) {
    const trip = tripById(current.tripId);
    content = <MapScreen trip={trip} stop={stopById(trip.stopId)} now={now} onBack={back} onAlert={() => openAlert(trip)} />;
  } else if (current?.name === 'setAlert' && tripById(current.tripId)) {
    const trip = tripById(current.tripId);
    const editing = alerts.find((a) => a.id === current.editingId);
    content = (
      <SetAlertScreen key={`${trip.id}-${current.editingId ?? 'new'}`} trip={trip} stop={stopById(trip.stopId)} editing={editing}
        now={now} banner={banner} onBack={back}
        onConfirmed={(alert) => setStack([{ name: 'confirm', alertId: alert.id, tripId: trip.id }])} />
    );
  } else if (current?.name === 'confirm') {
    const alert = alerts.find((a) => a.id === current.alertId);
    const trip = tripById(current.tripId);
    content = alert && (
      <ConfirmationScreen alert={alert} trip={trip} now={now} onHome={() => goTab('home')}
        onMyAlerts={() => goTab('alerts')} onChange={() => setStack([{ name: 'setAlert', tripId: trip.id, editingId: alert.id }])} />
    );
  } else if (current?.name === 'log') {
    content = (
      <div className="rw-screen">
        <AppBar title="سجل التفاعل" onBack={back} />
        <div className="rw-screen__body"><DevTools dataAvailable={dataAvailable} setDataAvailable={setDataAvailable} compact /></div>
      </div>
    );
  } else if (tab === 'timetable') {
    content = (
      <TimetableScreen trips={trips} stop={stopById(tt.stopId)} route={tt.route} direction={tt.direction} now={now}
        onRoute={(route) => setTt((v) => ({ ...v, route, stopId: stopById(v.stopId).route === route ? v.stopId : STOPS.find((x) => x.route === route).id }))} onDirection={(direction) => setTt((v) => ({ ...v, direction }))}
        onPickStop={() => push({ name: 'stops', target: 'timetable' })} onOpenTrip={openTrip} />
    );
  } else if (tab === 'alerts') {
    content = (
      <MyAlertsScreen returnSuggestion={returnSuggestion} devTools
        onEdit={(a) => { const t = tripById(a.tripId); if (t) openAlert(t, a); }}
        onAddReturn={(s) => openAlert(s.trip)} onAddNew={() => goTab('home')} />
    );
  } else if (tab === 'settings') {
    content = <SettingsScreen onEditFavorites={() => push({ name: 'stops', target: 'home' })} onOpenLog={() => push({ name: 'log' })} />;
  } else {
    content = (
      <HomeScreen stop={stop} next={next} upcoming={upcoming} alternative={alternative} now={now} simplified={simplified}
        banner={banner} toast={toast} dark={dark} selectedTripId={selectedTripId}
        onToggleTheme={() => update({ darkMode: !settings.darkMode })}
        onPickStop={() => push({ name: 'stops', target: 'home' })} onDetails={openTrip}
        onAlert={(t) => openAlert(t)} onLessCrowded={(t) => push({ name: 'lessCrowded', tripId: t.id })}
        onSelectTrip={(t) => { setSelectedTripId(t.id); openTrip(t); }} onFullSchedule={() => goTab('timetable')} />
    );
  }

  const showNav = !current || current.name === 'stops' || current.name === 'log';
  const appClass = ['rw-app', dark && 'rw-dark', hc && 'rw-hc', settings.largeText && 'rw-large-text'].filter(Boolean).join(' ');

  return (
    <div className="rw-page">
      <div className={appClass} dir="rtl" lang="ar">
        <a href="#rw-main" className="rw-skip">تخطي إلى المحتوى</a>
        <AlertBanner />
        {autoHc && !settings.highContrast && (
          <div className="rw-info-banner rw-info-banner--action rw-hc-note" role="status">
            <p>لاحظنا صعوبة، فرفعنا التباين لتسهيل القراءة</p>
            <button type="button" className="rw-link" onClick={() => update({ autoContrast: false })}>إيقاف</button>
          </div>
        )}
        <main id="rw-main" className="rw-main">{content}</main>
        {showNav && <BottomNav active={tab} onChange={goTab} badge={activeAlerts.length} />}
      </div>
      <aside className="rw-dev" dir="rtl" lang="ar" aria-label="أدوات التجربة للمطورين">
        <DevTools dataAvailable={dataAvailable} setDataAvailable={setDataAvailable} />
      </aside>
    </div>
  );
}
