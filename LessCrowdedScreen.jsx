// شاشة "رحلات أقل ازدحاماً" (Figma: 04 Less Crowded + 04b Empty State).
// الرحلات القريبة مرتبة حسب الازدحام، وأفضل بديل يطلع في بطاقة خضراء.
import AppBar from '../shared/AppBar';
import TripRow from './TripRow';
import { LastUpdated } from './TripStatus';
import { arrivalTime, ar, formatTime, getLessCrowdedOptions, minutesText } from '../shared/tripUtils';
import { useTaskTracker } from './useFrictionTracker';

const ADJECTIVE = { empty: 'فارغة', moderate: 'متوسطة الازدحام', full: 'ممتلئة' };

export default function LessCrowdedScreen({ banner, trip, trips, now = Date.now(), simplified, onBack, onChoose, onNotifyWhenAvailable }) {
  const tracker = useTaskTracker('choose_alternative');
  const { options, recommended, windowMin } = getLessCrowdedOptions(trip, trips, now);
  const others = options.filter((t) => t !== recommended);
  const extraWait = recommended ? Math.round((arrivalTime(recommended) - arrivalTime(trip)) / 60000) : 0;

  function choose(t, withAlert) {
    tracker.reportSuccess({ tripId: t.id });
    onChoose?.(t, { withAlert });
  }

  return (
    <div ref={tracker.ref} className="rw-screen">
      <AppBar title="رحلات أقل ازدحاماً" onBack={onBack} />
      <div className="rw-screen__body">
        {banner}
        <div className="rw-info-banner">
          <p>رحلة {formatTime(trip.scheduled)} {ADJECTIVE[trip.crowding] ?? ''}، وهذه الرحلات القريبة</p>
          <p>مرتبة حسب الازدحام</p>
        </div>
        <LastUpdated date={trip.lastUpdated} />

        {recommended ? (
          <>
            <section className="rw-recommended" aria-label="الرحلة المقترحة">
              <p className="rw-recommended__title">
                الأقل ازدحاماً · {extraWait > 0 ? `انتظار إضافي ${minutesText(extraWait)}` : 'بدون انتظار إضافي'}
              </p>
              <TripRow trip={recommended} now={now} />
              <button type="button" className="rw-btn rw-btn--primary" onClick={() => choose(recommended, true)}>
                اختيار هذه الرحلة ونبهيني
              </button>
            </section>
            {/* وضع التبسيط: نخفي باقي الخيارات ونخلي الاقتراح الأفضل بس */}
            {!simplified && (
              <ul className="rw-trips">
                {others.map((t) => (
                  <li key={t.id}>
                    <TripRow trip={t} now={now} actionLabel="اختيار الرحلة" onAction={(x) => choose(x, false)} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="rw-empty-state">
            <div className="rw-empty-state__art" aria-hidden="true">
              <div className="rw-empty-state__bus"><i /><i /></div>
            </div>
            <h2>كل الرحلات القريبة مزدحمة حالياً</h2>
            <p>ما فيه رحلة أقل ازدحاماً خلال الـ {ar(windowMin)} دقيقة القادمة</p>
            <p>نقدر ننبهك أول ما تتوفر رحلة أخف</p>
          </div>
        )}
      </div>

      {!recommended && (
        <div className="rw-screen__footer">
          <button type="button" className="rw-btn rw-btn--primary" onClick={onNotifyWhenAvailable}>
            نبهيني عند توفر رحلة أقل ازدحاماً
          </button>
          <button type="button" className="rw-btn rw-btn--outline" onClick={onBack}>الرجوع لتفاصيل الرحلة</button>
        </div>
      )}
    </div>
  );
}
