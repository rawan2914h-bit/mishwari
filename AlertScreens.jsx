// شاشات التأكيد (06 Confirmation) وتنبيهاتي (09 My Alerts + 09b) — راما.
import { useState } from 'react';
import AppBar from '../shared/AppBar';
import { formatTime, formatTimeAmPm, minutesText } from '../shared/tripUtils';
import TripRow from '../rawan/TripRow';
import { alertFireTime, useAlerts } from './alerts';

const METHOD_LABELS = { notification: 'إشعار', sound: 'صوت', vibration: 'اهتزاز', voice: 'تنبيه صوتي' };
const methodsText = (m) => Object.keys(METHOD_LABELS).filter((k) => m[k]).map((k) => METHOD_LABELS[k]).join(' · ');

export function ConfirmationScreen({ alert, trip, now, onHome, onMyAlerts, onChange }) {
  return (
    <div className="rw-screen">
      <div className="rw-screen__body rw-confirm">
        <div className="rw-success-icon" aria-hidden="true"><span /></div>
        <h1>تم ضبط التنبيه</h1>
        <p>سيصلك {alert.methods.notification ? 'إشعار' : 'تنبيه'} الساعة {formatTime(alertFireTime(alert))}، قبل {minutesText(alert.minutesBefore)}</p>
        <p>من وصول باص {formatTime(new Date(alert.arrivalAt))} إلى {alert.stopName}</p>
        {trip && <TripRow trip={trip} now={now} />}
      </div>
      <div className="rw-screen__footer">
        <button type="button" className="rw-btn rw-btn--primary" onClick={onHome}>العودة للرئيسية</button>
        <button type="button" className="rw-btn rw-btn--outline" onClick={onMyAlerts}>عرض تنبيهاتي</button>
        <button type="button" className="rw-link rw-link--center" onClick={onChange}>تغيير وقت التنبيه</button>
      </div>
    </div>
  );
}

export function MyAlertsScreen({ returnSuggestion, onEdit, onAddReturn, onAddNew, devTools }) {
  const { alerts, cancelAlert, fireNow } = useAlerts();
  const [justCancelled, setJustCancelled] = useState(false);
  const visible = alerts.filter((a) => a.status === 'active' || a.status === 'fired')
    .sort((a, b) => a.arrivalAt - b.arrivalAt);

  function cancel(id) {
    cancelAlert(id);
    setJustCancelled(true);
  }

  if (visible.length === 0) {
    return (
      <div className="rw-screen">
        <AppBar title="تنبيهاتي" />
        <div className="rw-screen__body rw-confirm">
          <div className="rw-empty-icon" aria-hidden="true"><span /></div>
          <h1>{justCancelled ? 'تم إلغاء التنبيه' : 'ما عندك تنبيهات'}</h1>
          <p>ما عندك تنبيهات مفعّلة حالياً</p>
          {returnSuggestion && <ReturnReminder suggestion={returnSuggestion} onAdd={onAddReturn} />}
        </div>
        <div className="rw-screen__footer">
          <button type="button" className="rw-btn rw-btn--primary" onClick={onAddNew}>إضافة تنبيه جديد</button>
        </div>
      </div>
    );
  }

  return (
    <div className="rw-screen">
      <AppBar title="تنبيهاتي" />
      <div className="rw-screen__body">
        <ul className="rw-trips" aria-label="التنبيهات">
          {visible.map((a) => (
            <li key={a.id} className="rw-card rw-alert-card">
              <span className={`rw-chip ${a.status === 'active' ? 'rw-chip--on_time' : 'rw-chip--no_data'}`}>
                {a.status === 'active' ? 'مفعّل' : 'تم التنبيه'}
              </span>
              <p className="rw-alert-card__time">{formatTime(new Date(a.arrivalAt))} · {a.route}</p>
              <p className="rw-alert-card__meta">{a.stopName} · تنبيه قبل {minutesText(a.minutesBefore)} ({formatTime(alertFireTime(a))})</p>
              <p className="rw-alert-card__meta">{methodsText(a.methods)}</p>
              {a.status === 'active' && (
                <div className="rw-alert-card__actions">
                  <button type="button" className="rw-btn rw-btn--primary rw-btn--sm" onClick={() => onEdit(a)}>تعديل</button>
                  <button type="button" className="rw-btn rw-btn--outline rw-btn--sm" onClick={() => cancel(a.id)}>إلغاء</button>
                </div>
              )}
              {devTools && a.status === 'active' && (
                <button type="button" className="rw-link" onClick={() => fireNow(a.id)}>تجربة: أطلقي التنبيه الآن</button>
              )}
            </li>
          ))}
        </ul>
        {returnSuggestion && <ReturnReminder suggestion={returnSuggestion} onAdd={onAddReturn} />}
        <p className="rw-footnote">يمكنك ضبط تنبيه من أي رحلة في الرئيسية أو الجدول</p>
      </div>
    </div>
  );
}

function ReturnReminder({ suggestion, onAdd }) {
  return (
    <section className="rw-card rw-return" aria-labelledby="rw-return-title">
      <h2 id="rw-return-title">تذكير رحلة العودة</h2>
      <p>آخر محاضرة لك تنتهي {formatTimeAmPm(suggestion.lectureEnd)} <span className="rw-demo-tag">جدول تجريبي</span></p>
      <p>أقرب رحلة عودة {formatTime(suggestion.trip.expected ?? suggestion.trip.scheduled)} من {suggestion.stop.name}</p>
      <button type="button" className="rw-btn rw-btn--outline rw-btn--sm" onClick={() => onAdd(suggestion)}>إضافة تنبيه للعودة</button>
    </section>
  );
}

