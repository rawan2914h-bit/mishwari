// حالة الرحلة (متأخر ٨ د / في الموعد) ووقت آخر تحديث، بنفس أشكال Figma.
import { useEffect, useState } from 'react';
import { formatLastUpdated, getTripStatus, isStale } from '../shared/tripUtils';

/** كبسولة الحالة (مثل "متأخر ٨ د" فوق بطاقة الباص القادم) */
export function DelayChip({ trip }) {
  const s = getTripStatus(trip);
  return <span className={`rw-chip rw-chip--${s.type}`} aria-label={s.spoken}>{s.label}</span>;
}

/** نص الحالة الملوّن (مثل "في الموعد" داخل صف الرحلة) */
export function DelayText({ trip }) {
  const s = getTripStatus(trip);
  return <span className={`rw-status rw-status--${s.type}`} aria-label={s.spoken}>{s.label}</span>;
}

export function LastUpdated({ date, onRefresh }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const stale = isStale(date, now);
  const text = date ? `آخر تحديث ${formatLastUpdated(date, now)}` : 'لا توجد بيانات مباشرة حاليًا';
  const Tag = onRefresh ? 'button' : 'p';

  return (
    <Tag type={onRefresh ? 'button' : undefined} onClick={onRefresh}
      className={`rw-updated${stale ? ' rw-updated--stale' : ''}`}>
      <span className="rw-updated__dot" aria-hidden="true" />
      <span>{text}{date && stale && ' · قد تكون البيانات قديمة'}</span>
      <span className="rw-demo-tag">بيانات تجريبية</span>
    </Tag>
  );
}
