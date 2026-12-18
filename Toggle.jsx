// مفتاح تشغيل/إيقاف (Figma: Toggle 52×30). role="switch" عشان TalkBack يقرأ "مفعّل/غير مفعّل".
export default function Toggle({ label, checked, onChange, disabled, hint, id }) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`rw-toggle-row${disabled ? ' is-disabled' : ''}`}>
      <div className="rw-toggle-row__text">
        <span id={`${id}-label`}>{label}</span>
        {hint && <span id={hintId} className="rw-toggle-row__hint">{hint}</span>}
      </div>
      {/* Phase 4 fix 4 (من تقييم ChatGPT): حالة المفتاح مكتوبة بالكلمة، مو بالموضع واللون بس */}
      <span className={`rw-switch__state${checked ? ' is-on' : ''}`} aria-hidden="true">{checked ? 'مفعّل' : 'متوقف'}</span>
      <button type="button" role="switch" id={id} aria-checked={checked} aria-labelledby={`${id}-label`}
        aria-describedby={hintId} disabled={disabled} className={`rw-switch${checked ? ' is-on' : ''}`}
        onClick={() => onChange(!checked)}>
        <span className="rw-switch__knob" aria-hidden="true">{checked ? '✓' : ''}</span>
      </button>
    </div>
  );
}
