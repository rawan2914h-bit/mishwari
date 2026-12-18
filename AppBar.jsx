// شريط العنوان بنفس Figma (أبيض، ارتفاع ٦٠، زر رجوع ٤٤×٤٤).
// ملاحظة: سهم الرجوع مرسوم بـ CSS مؤقتًا — يارا تبدله بأيقونة Back المصدّرة من Figma.
export default function AppBar({ title, onBack }) {
  return (
    <header className="rw-appbar">
      {onBack && (
        <button type="button" className="rw-appbar__back" onClick={onBack} aria-label="رجوع">
          <span className="rw-chevron rw-chevron--back" aria-hidden="true" />
        </button>
      )}
      <h1>{title}</h1>
    </header>
  );
}
