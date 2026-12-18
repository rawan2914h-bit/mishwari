// الجدول (Figma: 08 Timetable + 08b/c/d) — يارا: المسار، المحطة، الاتجاه، والأوقات.
import AppBar from '../shared/AppBar';
import { ROUTES } from '../shared/demoData';
import { formatTimeAmPm, getTimetable, getTimetableStatus } from '../shared/tripUtils';

export default function TimetableScreen({ trips, stop, route, direction, now, onRoute, onDirection, onPickStop, onOpenTrip }) {
  const rows = getTimetable(trips, { stopId: stop.id, route, direction });
  const nextId = rows.find((t) => { const st = getTimetableStatus(t, now).type; return st !== 'departed' && st !== 'cancelled'; })?.id;

  return (
    <div className="rw-screen">
      <AppBar title="الجدول" />
      <div className="rw-screen__body">
        {/* Phase 4 fix 1: كل اختيار له عنوان مرقّم بترتيب الخطوات، والمحطة زر كامل العرض */}
        <div className="rw-tt-steps">
          <div className="rw-tt-step">
            <p className="rw-tt-step__label" id="tt-route"><span aria-hidden="true">١</span> المسار</p>
            <div className="rw-segment rw-segment--full" role="radiogroup" aria-labelledby="tt-route">
              {ROUTES.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={route === r}
                  className={`rw-segment__opt${route === r ? ' is-selected' : ''}`} onClick={() => onRoute(r)}>{r}</button>
              ))}
            </div>
          </div>
          <div className="rw-tt-step">
            <p className="rw-tt-step__label" id="tt-stop"><span aria-hidden="true">٢</span> المحطة</p>
            <button type="button" className="rw-station rw-station--full" onClick={onPickStop} aria-describedby="tt-stop"
              aria-label={`المحطة: ${stop.name}. تغيير`}>
              <span>{stop.name}</span><span className="rw-station__change">تغيير ⌄</span>
            </button>
          </div>
          <div className="rw-tt-step">
            <p className="rw-tt-step__label" id="tt-dir"><span aria-hidden="true">٣</span> الاتجاه</p>
            <div className="rw-segment rw-segment--full" role="radiogroup" aria-labelledby="tt-dir">
              {['ذهاب', 'عودة'].map((d) => (
                <button key={d} type="button" role="radio" aria-checked={direction === d}
                  className={`rw-segment__opt${direction === d ? ' is-selected' : ''}`} onClick={() => onDirection(d)}>
                  {d === 'ذهاب' ? 'ذهاب إلى الجامعة' : 'عودة من الجامعة'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="rw-tt-summary" role="status">
          تعرضين: <strong>{route}</strong> · <strong>{direction}</strong> · من <strong>{stop.name}</strong>
        </p>

        {rows.length === 0 ? (
          <p className="rw-empty-text">ما فيه رحلات {direction} على {route} من {stop.name}. جربي اتجاه أو محطة ثانية.</p>
        ) : (
          <ul className="rw-tt-list" aria-label={`أوقات ${route} ${direction} من ${stop.name}`}>
            {rows.map((t, i) => {
              const s = getTimetableStatus(t, now);
              const isNext = t.id === nextId;
              const clickable = s.type !== 'departed' && s.type !== 'cancelled';
              return (
                <li key={t.id}>
                  <button type="button" className={`rw-tt-row rw-tt-row--${s.type}${isNext ? ' is-next' : ''}`} disabled={!clickable}
                    onClick={() => onOpenTrip(t)} aria-label={`${formatTimeAmPm(t.scheduled)}، ${s.spoken ?? s.label}`}>
                    <span className="rw-tt-row__time">{formatTimeAmPm(t.scheduled)}{isNext && <span className="rw-tt-next">الرحلة القادمة</span>}</span>
                    <span className={`rw-status rw-status--${s.type === 'departed' ? 'no_data' : s.type}`}>{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="rw-demo-note">الأوقات بيانات تجريبية (Demo Data)</p>
      </div>
    </div>
  );
}
