// Dynamic Error Adaptation: الرسالة تتغير حسب عدد الأخطاء.
// level 1 = أول خطأ → رسالة قصيرة. level 2 = خطأ متكرر → شرح المشكلة + طريقة الحل + اقتراحات.
// الألوان من لوحة Figma (#fff3de / #8a4f00 للتحذير، #e6f2f3 / #0a4c52 للمعلومة).

export default function AdaptiveMessage({ level, title, hint, suggestions = [], onPick, actionLabel, onAction, id }) {
  if (!level) return null;

  const chips = suggestions.length > 0 && (
    <div className="rw-msg__suggestions">
      <span>تقصدين:</span>
      {suggestions.map((s) => (
        <button key={s.id} type="button" className="rw-suggest" onClick={() => onPick?.(s)}>{s.name}</button>
      ))}
    </div>
  );

  if (level === 1) {
    return (
      <div id={id} className="rw-msg rw-msg--light" role="status">
        <p>{title}</p>
        {chips}
        {onAction && (
          <button type="button" className="rw-btn rw-btn--outline rw-btn--sm" onClick={onAction}>{actionLabel}</button>
        )}
      </div>
    );
  }

  return (
    <div id={id} className="rw-msg rw-msg--strong" role="alert">
      <p className="rw-msg__title">{title}</p>
      {hint && <p>{hint}</p>}
      {chips}
      {onAction && (
        <button type="button" className="rw-btn rw-btn--primary rw-btn--sm" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

/** شريط يظهر لما الواجهة تتبسط تلقائيًا (بنفس شكل Info Banner في Figma) */
export function AdaptiveBanner({ onShowAll }) {
  return (
    <div className="rw-info-banner rw-info-banner--action" role="status">
      <p>بسّطنا لك الشاشة عشان تشوفين الأهم أول</p>
      <button type="button" className="rw-link" onClick={onShowAll}>عرض كل الخيارات</button>
    </div>
  );
}
