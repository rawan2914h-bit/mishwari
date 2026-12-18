// الرئيسية (Figma: 01 Home) — يارا. تعرض أقرب رحلة من المحطة المفضلة مباشرة (سيناريو ريم).
// تتبع التردد على الشاشة (روان): إذا وقفت الطالبة بدون تفاعل، الشاشة تتبسط.
import NextBusCard from '../rawan/NextBusCard';
import UpcomingTrips from '../rawan/UpcomingTrips';
import { LastUpdated } from '../rawan/TripStatus';
import { useTaskTracker } from '../rawan/useFrictionTracker';
import { MoonIcon, SunIcon } from '../shared/Icons';

export default function HomeScreen({ stop, next, upcoming, alternative, now, simplified, banner, toast, dark,
  selectedTripId, onToggleTheme, onPickStop, onDetails, onAlert, onLessCrowded, onSelectTrip, onFullSchedule }) {
  const tracker = useTaskTracker('find_next_trip');
  const hour = new Date(now).getHours();

  return (
    <div ref={tracker.ref} className="rw-screen">
      <div className="rw-screen__body">
        <header className="rw-home-head">
          <div>
            <p className="rw-home-head__greet">{hour < 12 ? 'صباح الخير' : 'مساء الخير'}</p>
            <h1>مشواري</h1>
          </div>
          <div className="rw-home-head__actions">
            <button type="button" className="rw-theme-toggle" onClick={onToggleTheme}
              aria-label={dark ? 'تشغيل الوضع الفاتح' : 'تشغيل الوضع الداكن'} aria-pressed={dark}>
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
            <button type="button" className="rw-station" onClick={onPickStop} aria-label={`المحطة الحالية: ${stop.name}. تغيير المحطة`}>
              {stop.name} ⌄
            </button>
          </div>
        </header>

        {banner}
        {toast}

        <NextBusCard trip={next} alternative={alternative} now={now} focus={simplified}
          onDetails={() => onDetails(next)} onAlert={() => onAlert(next)} onShowLessCrowded={() => onLessCrowded(next)} />
        {next && <LastUpdated date={next.lastUpdated} />}

        <UpcomingTrips key={stop.id} trips={upcoming.filter((t) => t.id !== next?.id)} now={now}
          selectedId={selectedTripId} onSelectTrip={onSelectTrip} simplified={simplified} onFullSchedule={onFullSchedule} />
      </div>
    </div>
  );
}
