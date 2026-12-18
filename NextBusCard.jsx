// بطاقة "الباص القادم" في الصفحة الرئيسية (Figma: 01 Home › Next Bus Card).
// شريط النصيحة (Tip) داخل البطاقة صار "سياقي": يتغير حسب حالة الباص.
import CrowdIndicator from './CrowdIndicator';
import { DelayChip } from './TripStatus';
import { arrivalTime, CROWDING, formatTime, getTripStatus, minutesText, minutesUntil } from '../shared/tripUtils';

/** يختار النصيحة المناسبة حسب الحالة — أهم معلومة تطلع للطالبة بدون ما تدور */
function getTip(trip, alternative, mins) {
  if (!trip.expected) return { text: 'ما فيه بيانات مباشرة الحين، نعرض لك الموعد المجدول فقط', tone: 'warn' };
  if (trip.crowding === 'full' && alternative) {
    return { text: `الباص ممتلئ · رحلة ${formatTime(arrivalTime(alternative))} أقل ازدحاماً`, tone: 'warn', action: true };
  }
  if (trip.crowding === 'full') return { text: 'الباص ممتلئ · ما فيه رحلة أقل ازدحاماً قريبة', tone: 'warn' };
  if (mins > 10) return { text: 'لديك وقت، انتظري في مكان مظلل' };
  return { text: 'الباص قريب، توجهي للمحطة الحين' };
}

export default function NextBusCard({ trip, alternative, now = Date.now(), focus, onDetails, onAlert, onShowLessCrowded }) {
  if (!trip) {
    return (
      <section className="rw-nextbus rw-nextbus--empty" aria-label="الباص القادم">
        <p>لا توجد رحلات قادمة من هذي المحطة حاليًا</p>
      </section>
    );
  }

  const mins = minutesUntil(arrivalTime(trip), now);
  const tip = getTip(trip, alternative, mins);
  const hasLive = !!trip.expected;
  const spoken = `الباص القادم ${trip.route} ${trip.direction}، يصل الساعة ${formatTime(arrivalTime(trip))}، بعد ${minutesText(mins)}، ${getTripStatus(trip).spoken}، الازدحام ${CROWDING[trip.crowding]?.label ?? 'غير معروف'}`;

  return (
    <section className={`rw-nextbus${focus ? ' rw-nextbus--focus' : ''}`} aria-label="الباص القادم">
      <p className="rw-sr-only">{spoken}</p>
      <div aria-hidden="true">
        <div className="rw-nextbus__top">
          <p className="rw-nextbus__title">الباص القادم · {trip.route} {trip.direction}</p>
          <DelayChip trip={trip} />
        </div>
        <div className="rw-nextbus__mid">
          <div>
            <p className="rw-nextbus__time">{formatTime(arrivalTime(trip))}</p>
            <p className="rw-nextbus__eta">{hasLive ? 'متوقع' : 'مجدول'} · بعد {minutesText(mins)}</p>
            <p className="rw-nextbus__sched">المجدول {formatTime(trip.scheduled)}</p>
          </div>
          <CrowdIndicator level={trip.crowding} />
        </div>
      </div>

      {tip.action ? (
        <button type="button" className="rw-nextbus__tip rw-nextbus__tip--warn rw-nextbus__tip--action" onClick={onShowLessCrowded}>
          {tip.text} <span className="rw-chevron" aria-hidden="true" />
        </button>
      ) : (
        <p className={`rw-nextbus__tip${tip.tone ? ` rw-nextbus__tip--${tip.tone}` : ''}`}>{tip.text}</p>
      )}

      <div className="rw-nextbus__actions">
        <button type="button" className="rw-btn rw-btn--on-dark" onClick={onAlert}>نبهيني</button>
        <button type="button" className="rw-btn rw-btn--on-dark-outline" onClick={onDetails}>تفاصيل الرحلة</button>
      </div>
    </section>
  );
}
