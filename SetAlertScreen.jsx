// ضبط التنبيه (Figma: 05 Set Alert + 05b Error) — راما.
// اكتشاف الأخطاء (روان): ما فيه طريقة تنبيه، أو الإشعارات مقفلة ← رسالة تتكيف + بديل.
import { useState } from 'react';
import AppBar from '../shared/AppBar';
import Toggle from '../shared/Toggle';
import AdaptiveMessage from '../rawan/AdaptiveMessage';
import TripRow from '../rawan/TripRow';
import { useTaskTracker } from '../rawan/useFrictionTracker';
import { arrivalTime, formatTime, minutesText } from '../shared/tripUtils';
import { requestNotificationPermission, supportsVibration, supportsVoice } from './alertEffects';
import { ALERT_OPTIONS, DEFAULT_METHODS, useAlerts } from './alerts';

const MIN = 60 * 1000;

export default function SetAlertScreen({ trip, stop, editing, now = Date.now(), banner, onBack, onConfirmed }) {
  const { createAlert } = useAlerts();
  const tracker = useTaskTracker('alert_setup', { hesitationMs: null });
  const arrival = arrivalTime(trip).getTime();
  const minsLeft = Math.floor((arrival - now) / MIN);
  const firstValid = ALERT_OPTIONS.find((m) => m < minsLeft) ?? ALERT_OPTIONS[0];
  const [minutesBefore, setMinutesBefore] = useState(editing?.minutesBefore ?? firstValid);
  const [methods, setMethods] = useState(editing?.methods ?? DEFAULT_METHODS);
  const [error, setError] = useState(null); // 'no_method' | 'blocked'

  const noMethod = !methods.notification && !methods.sound && !methods.vibration;
  const fireAt = new Date(arrival - minutesBefore * MIN);
  const setMethod = (key) => (val) => { setMethods((m) => ({ ...m, [key]: val })); setError(null); };

  function save(finalMethods) {
    const alert = createAlert({ trip, stop, minutesBefore, methods: finalMethods, replaceId: editing?.id });
    tracker.reportSuccess({ alertId: alert.id });
    onConfirmed(alert);
  }

  async function confirm() {
    if (noMethod) {
      tracker.reportError('alert_setup_failed', { reason: 'no_method' });
      setError('no_method');
      return;
    }
    if (methods.notification) {
      const permission = await requestNotificationPermission();
      if (permission !== 'granted') {
        tracker.reportError('alert_setup_failed', { reason: `notification_${permission}` });
        setError('blocked');
        return;
      }
    }
    save(methods);
  }

  return (
    <div className="rw-screen">
      <AppBar title="ضبط التنبيه" onBack={onBack} />
      <div className="rw-screen__body">
        {banner}
        <TripRow trip={trip} now={now} />

        <section className="rw-section" aria-labelledby="rw-when">
          <h2 id="rw-when">متى أنبّهك قبل وصول الباص؟</h2>
          <div className="rw-chips" role="radiogroup" aria-labelledby="rw-when">
            {ALERT_OPTIONS.map((m) => {
              const tooLate = m >= minsLeft;
              return (
                <button key={m} type="button" role="radio" aria-checked={minutesBefore === m} disabled={tooLate}
                  className={`rw-option${minutesBefore === m ? ' is-selected' : ''}`} onClick={() => setMinutesBefore(m)}>
                  {minutesText(m)}
                </button>
              );
            })}
          </div>
          {ALERT_OPTIONS.some((m) => m >= minsLeft) && (
            <p className="rw-hint">بعض الخيارات مقفلة لأن الباص يوصل بعد {minutesText(Math.max(minsLeft, 1))} فقط</p>
          )}
        </section>

        <section className="rw-section" aria-labelledby="rw-how">
          <h2 id="rw-how">طريقة التنبيه</h2>
          <div className="rw-card rw-card--list">
            <Toggle id="m-notif" label="إشعار" checked={methods.notification} onChange={setMethod('notification')} />
            <Toggle id="m-sound" label="نغمة" checked={methods.sound} onChange={setMethod('sound')} />
            <Toggle id="m-vib" label="اهتزاز" checked={methods.vibration} onChange={setMethod('vibration')}
              hint={supportsVibration() ? undefined : 'جهازك أو متصفحك ما يدعم الاهتزاز (مثل سفاري آيفون)'} />
            <Toggle id="m-voice" label="تنبيه صوتي يقرأ الوقت" checked={methods.voice} onChange={setMethod('voice')}
              disabled={!supportsVoice()} hint={supportsVoice() ? undefined : 'المتصفح ما يدعم القراءة الصوتية'} />
          </div>
        </section>

        {error === 'no_method' && (
          <div className="rw-error-box" role="alert">
            <span className="rw-error-box__icon" aria-hidden="true">!</span>
            <p>اختاري طريقة تنبيه وحدة على الأقل</p>
          </div>
        )}
        {error === 'blocked' && (
          <AdaptiveMessage
            level={Math.max(tracker.helpLevel, 1)}
            title={tracker.helpLevel >= 2 ? 'الإشعارات مقفلة في جهازك' : 'ما قدرنا نفعّل الإشعار'}
            hint="افتحي إعدادات المتصفح ← الموقع ← الإشعارات وفعّليها. أو كمّلي بتنبيه داخل التطبيق مع الصوت."
            actionLabel="كمّلي بتنبيه داخل التطبيق"
            onAction={() => save({ ...methods, notification: false, sound: true })}
          />
        )}
      </div>

      <div className="rw-screen__footer">
        <p className={`rw-footnote${noMethod ? ' rw-footnote--warn' : ''}`} aria-live="polite">
          {noMethod ? 'فعّلي إشعار أو صوت أو اهتزاز للمتابعة' : `سيصلك التنبيه الساعة ${formatTime(fireAt)}`}
        </p>
        <button type="button" className="rw-btn rw-btn--primary" onClick={confirm} aria-disabled={noMethod}>
          {editing ? 'حفظ التعديل' : 'تأكيد التنبيه'}
        </button>
      </div>
    </div>
  );
}
