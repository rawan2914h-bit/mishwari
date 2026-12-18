// الخريطة الثانوية (Figma: 07 Live Map) — يارا.
// تظهر فقط عند طلب المستخدمة. الموقع محاكاة (Demo Data)، لذلك مكتوب "تجريبي" بدل "مباشر".
import AppBar from '../shared/AppBar';
import CrowdIndicator from '../rawan/CrowdIndicator';
import { DelayChip } from '../rawan/TripStatus';
import { ar, arrivalTime, CROWDING, formatTime, minutesText, minutesUntil } from '../shared/tripUtils';
import { BusIcon } from '../shared/Icons';

// مسار الباص على الخريطة: من أعلى اليمين إلى محطتك أسفل اليسار
const PATH = 'M291 31 C 280 120, 230 150, 221 201 S 120 290, 71 350';
const STOP_POINTS = [{ x: 291, y: 31 }, { x: 221, y: 201 }, { x: 71, y: 350 }];

/** نقطة على المسار حسب نسبة التقدم (0 = البداية، 1 = محطتك) — تقريب خطي بين المحطات */
function pointAt(progress) {
  const p = Math.min(1, Math.max(0, progress));
  const seg = p < 0.5 ? 0 : 1;
  const local = p < 0.5 ? p / 0.5 : (p - 0.5) / 0.5;
  const a = STOP_POINTS[seg];
  const b = STOP_POINTS[seg + 1];
  return { x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local };
}

export default function MapScreen({ trip, stop, now, onBack, onAlert }) {
  const mins = minutesUntil(arrivalTime(trip), now);
  const progress = 1 - Math.min(mins, 30) / 30; // كل ما قرب الوقت، يقرب الباص من محطتك
  const bus = pointAt(progress);
  const summary = `خريطة تجريبية: الباص على بعد ${ar(trip.stopsAway)} محطات من ${stop.name}، يصل بعد ${minutesText(mins)}`;

  return (
    <div className="rw-screen">
      <AppBar title="موقع الباص" onBack={onBack} />
      <div className="rw-map" role="img" aria-label={summary}>
        <svg viewBox="0 0 360 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect className="rw-map__bg" width="360" height="430" />
          <rect className="rw-map__block" x="30" y="40" width="90" height="70" rx="8" />
          <rect className="rw-map__block" x="200" y="30" width="120" height="90" rx="8" />
          <rect className="rw-map__block" x="40" y="260" width="110" height="90" rx="8" />
          <rect className="rw-map__block" x="220" y="300" width="100" height="70" rx="8" />
          <path className="rw-map__route" d={PATH} />
          {STOP_POINTS.map((p, i) => (
            <circle key={i} className={`rw-map__stop${i === 2 ? ' is-mine' : ''}`} cx={p.x} cy={p.y} r="7" />
          ))}
          <g transform={`translate(${bus.x - 16} ${bus.y - 16})`} className="rw-map__bus">
            <circle cx="16" cy="16" r="16" />
            <g transform="translate(7 7)"><BusIcon /></g>
          </g>
        </svg>
        <p className="rw-map__legend">الباص (تجريبي) · محطتك: {stop.name.replace('محطة ', '')}</p>
      </div>

      <div className="rw-screen__body">
        <section className="rw-card rw-busstatus" aria-label="حالة الباص">
          <h2>الباص على بعد {ar(trip.stopsAway)} محطات</h2>
          <div className="rw-summary__chips">
            <span className="rw-chip rw-chip--info">يصل {formatTime(arrivalTime(trip))}</span>
            <DelayChip trip={trip} />
            <CrowdIndicator level={trip.crowding} />
          </div>
          <p className="rw-sr-only">الازدحام {CROWDING[trip.crowding]?.label ?? 'غير معروف'}</p>
          <button type="button" className="rw-btn rw-btn--primary" onClick={onAlert}>نبهيني</button>
        </section>
      </div>
    </div>
  );
}
