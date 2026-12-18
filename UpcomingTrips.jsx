// قسم "الرحلات القادمة" في الرئيسية + اكتشاف خطأ: اختيار رحلة لم تعد متاحة (ملغاة).
// في وضع التبسيط ينطوي القسم (Hick's Law: خيارات أقل وقت الحيرة).
import { useState } from 'react';
import AdaptiveMessage from './AdaptiveMessage';
import TripRow from './TripRow';
import { arrivalTime, formatTime, isTripAvailable } from '../shared/tripUtils';
import { useTaskTracker } from './useFrictionTracker';

export default function UpcomingTrips({ trips, now = Date.now(), selectedId, onSelectTrip, simplified, onFullSchedule }) {
  const tracker = useTaskTracker('choose_trip', { hesitationMs: null });
  const [unavailableTrip, setUnavailableTrip] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const nextAvailable = trips.find((t) => isTripAvailable(t, now));

  function handleSelect(trip) {
    if (!isTripAvailable(trip, now)) {
      tracker.reportError('trip_unavailable', { tripId: trip.id, reason: trip.status });
      setUnavailableTrip(trip);
      return;
    }
    tracker.reportSuccess({ tripId: trip.id });
    setUnavailableTrip(null);
    onSelectTrip?.(trip);
  }

  const collapsed = simplified && !expanded;

  return (
    <section className="rw-section" aria-labelledby="rw-upcoming-title">
      <div className="rw-section__head">
        <h2 id="rw-upcoming-title">الرحلات القادمة</h2>
        {onFullSchedule && <button type="button" className="rw-link" onClick={onFullSchedule}>الجدول الكامل</button>}
      </div>

      {unavailableTrip && (
        <AdaptiveMessage
          level={tracker.helpLevel}
          title={tracker.helpLevel === 1
            ? `رحلة ${formatTime(unavailableTrip.scheduled)} لم تعد متاحة`
            : 'الرحلات المشطوبة ملغاة ولا يمكن اختيارها'}
          hint={nextAvailable ? `أقرب رحلة متاحة الساعة ${formatTime(arrivalTime(nextAvailable))}` : undefined}
          actionLabel={nextAvailable ? `اختيار رحلة ${formatTime(arrivalTime(nextAvailable))}` : undefined}
          onAction={nextAvailable ? () => handleSelect(nextAvailable) : undefined}
        />
      )}

      {collapsed ? (
        <button type="button" className="rw-btn rw-btn--outline" onClick={() => setExpanded(true)}>
          عرض الرحلات القادمة ({trips.length})
        </button>
      ) : trips.length === 0 ? (
        <p className="rw-empty-text">لا توجد رحلات أخرى اليوم</p>
      ) : (
        <ul className="rw-trips">
          {trips.map((t) => (
            <li key={t.id}><TripRow trip={t} now={now} onSelect={handleSelect} selected={t.id === selectedId} /></li>
          ))}
        </ul>
      )}
    </section>
  );
}
