// Real-Time Friction Log: يعرض كل خطأ وتردد وتعافي لحظة حدوثه، مع تصدير JSON للتقرير.
import { useState } from 'react';
import { loadLogs } from './db';
import { useFriction } from './useFrictionTracker';

export const TASK_LABELS = {
  find_next_trip: 'معرفة الرحلة القادمة',
  select_stop: 'اختيار المحطة',
  choose_trip: 'اختيار رحلة',
  choose_alternative: 'اختيار رحلة أقل ازدحاماً',
  alert_setup: 'إعداد التنبيه',
  system: 'النظام',
};

export const TYPE_LABELS = {
  stop_not_found: 'محطة غير موجودة',
  trip_unavailable: 'رحلة غير متاحة',
  alert_setup_failed: 'فشل إعداد التنبيه',
  dwell_time_exceeded: 'تجاوز مدة التردد',
  task_completed: 'إنجاز المهمة بعد صعوبة',
  bus_data_unavailable: 'بيانات الباص غير متاحة',
  notification_blocked: 'الإشعار ما ظهر (الإذن مقفل)',
  show_full_ui: 'طلبت الواجهة الكاملة',
};

const KIND_LABELS = { error: 'خطأ', hesitation: 'تردد', recovery: 'تعافي', system: 'نظام', user_override: 'تحكم المستخدم' };

function describe(entry) {
  const parts = [];
  if (entry.attempt) parts.push(`المحاولة ${entry.attempt}`);
  if (entry.durationMs) parts.push(`${(entry.durationMs / 1000).toFixed(1)} ث`);
  if (entry.failedAttempts) parts.push(`بعد ${entry.failedAttempts} أخطاء`);
  if (entry.details?.query) parts.push(`«${entry.details.query}»`);
  if (entry.details?.suppressed) parts.push('بدون تبسيط (المستخدم طلب الواجهة الكاملة)');
  return parts.join(' · ');
}

export default function FrictionLogPanel({ limit = 25 }) {
  const { log, recentErrorCount, needsHighContrast, isStruggling, clearLog } = useFriction();
  const count = (kind) => log.filter((e) => e.kind === kind).length;
  const [remote, setRemote] = useState(null);

  // البونص: استرجاع السجل من قاعدة البيانات (Firebase) لإثبات الحفظ والاسترجاع
  async function retrieve() {
    setRemote({ loading: true });
    const res = await loadLogs(100);
    setRemote({ ...res, at: new Date() });
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `friction-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rw-log" aria-labelledby="rw-log-title">
      <h2 id="rw-log-title">سجل التفاعل (Friction Log)</h2>

      <div className="rw-log__stats">
        <div><strong>{count('error')}</strong><span>أخطاء</span></div>
        <div><strong>{count('hesitation')}</strong><span>تردد</span></div>
        <div><strong>{count('recovery')}</strong><span>تعافي</span></div>
        <div><strong>{recentErrorCount}</strong><span>أخطاء آخر دقيقتين</span></div>
      </div>

      <p className="rw-log__state">
        الحالة: {isStruggling ? 'تواجه صعوبة ← الواجهة مبسطة' : 'طبيعية'}
        {needsHighContrast && ' · مطلوب تباين عالي'}
      </p>

      <div className="rw-log__db">
        <button type="button" className="rw-btn rw-btn--ghost" onClick={retrieve}>استرجاع السجل من قاعدة البيانات</button>
        {remote && !remote.loading && (
          <p className="rw-muted" role="status">
            تم استرجاع {remote.entries.length} من الأحداث من {remote.source === 'firebase' ? 'Firebase ✓' : 'الجهاز (Firebase غير مربوط)'}
          </p>
        )}
      </div>

      <div className="rw-log__actions">
        <button type="button" className="rw-btn rw-btn--ghost" onClick={exportJson} disabled={!log.length}>تصدير JSON</button>
        <button type="button" className="rw-btn rw-btn--ghost" onClick={clearLog} disabled={!log.length}>مسح السجل</button>
      </div>

      {log.length === 0 ? (
        <p className="rw-muted">ما فيه أحداث بعد. جربي تبحثين عن محطة غلط، أو اتركي الشاشة بدون لمس.</p>
      ) : (
        <ol className="rw-log__list">
          {log.slice(0, limit).map((e) => (
            <li key={e.id} className={`rw-log__item rw-log__item--${e.kind}`}>
              <time dateTime={e.timestamp}>{new Date(e.timestamp).toLocaleTimeString('en-GB')}</time>
              <span className="rw-log__kind">{KIND_LABELS[e.kind] ?? e.kind}</span>
              <span>{TASK_LABELS[e.task] ?? e.task}: {TYPE_LABELS[e.type] ?? e.type}</span>
              <span className="rw-muted">{describe(e)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
