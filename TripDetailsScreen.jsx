// تفاصيل الرحلة (Figma: 03 Trip Details) — يارا، مع بطاقة الازدحام (روان).
import AppBar from '../shared/AppBar';
import CrowdingCard from '../rawan/CrowdingCard';
import { DelayChip, LastUpdated } from '../rawan/TripStatus';
import { ar, formatTime, getTripStatus, minutesText, minutesUntil, arrivalTime } from '../shared/tripUtils';

export default function TripDetailsScreen({ trip, now, banner, onBack, onAlert, onMap, onLessCrowded }) {
  const status = getTripStatus(trip);
  return (
    <div className="rw-screen">
      <AppBar title="تفاصيل الرحلة" onBack={onBack} />
      <div className="rw-screen__body">
        {banner}
        <section className="rw-card rw-summary" aria-label="ملخص الرحلة">
          <p className="rw-summary__route">{trip.route} · {trip.from} ← {trip.to}</p>
          <div className="rw-summary__times">
            <div><span>المجدول</span><strong className="rw-summary__sched">{formatTime(trip.scheduled)}</strong></div>
            <div><span>المتوقع</span><strong className="rw-summary__exp">{trip.expected ? formatTime(trip.expected) : 'غير متاح'}</strong></div>
          </div>
          <p className="rw-sr-only">يصل بعد {minutesText(minutesUntil(arrivalTime(trip), now))}، {status.spoken}</p>
          <div className="rw-summary__chips">
            <DelayChip trip={trip} />
            {trip.expected && <span className="rw-chip rw-chip--info">على بعد {ar(trip.stopsAway)} محطات</span>}
          </div>
          <LastUpdated date={trip.lastUpdated} />
        </section>
        <CrowdingCard trip={trip} onShowLessCrowded={onLessCrowded} />
      </div>
      <div className="rw-screen__footer">
        <button type="button" className="rw-btn rw-btn--primary" onClick={onAlert}>نبهيني قبل وصول الباص</button>
        <button type="button" className="rw-btn rw-btn--outline" onClick={onMap} disabled={!trip.expected}>
          {trip.expected ? 'عرض الباص على الخريطة' : 'الخريطة غير متاحة بدون بيانات مباشرة'}
        </button>
      </div>
    </div>
  );
}
