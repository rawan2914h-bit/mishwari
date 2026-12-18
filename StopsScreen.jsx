// شاشة "اختيار المحطة" (Figma: 02 Stops) + اكتشاف الخطأ: البحث عن محطة غير موجودة.
// الشكل والتنقل من شغل يارا؛ اكتشاف الأخطاء والتكيف من شغل روان.
import { useEffect, useRef, useState } from 'react';
import AdaptiveMessage from '../rawan/AdaptiveMessage';
import AppBar from '../shared/AppBar';
import { searchStops } from '../shared/tripUtils';
import { useTaskTracker } from '../rawan/useFrictionTracker';

const NO_RESULT_DELAY_MS = 1200; // إذا وقفت عن الكتابة والنتيجة صفر = خطأ

export default function StopsScreen({ banner, stops, favoriteIds = [], defaultId, selectedId, simplified, onSelect, onBack, onToggleFavorite }) {
  const tracker = useTaskTracker('select_stop');
  const [query, setQuery] = useState('');
  const [failedQuery, setFailedQuery] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const lastReported = useRef(null);
  const { reportError } = tracker;

  const favorites = stops.filter((s) => favoriteIds.includes(s.id));
  const q = query.trim();
  const result = searchStops(q, stops);
  const filtered = q ? result.matches : stops.filter((s) => !favoriteIds.includes(s.id));
  const hideAllStops = simplified && !showAll && !q;

  function reportNotFound(text) {
    if (lastReported.current === text) return; // نفس الكلمة ما نحسبها مرتين
    lastReported.current = text;
    const r = searchStops(text, stops);
    reportError('stop_not_found', { query: text });
    setFailedQuery(text);
    setSuggestions(r.suggestions);
  }

  // اكتشاف تلقائي: إذا توقفت عن الكتابة والنتيجة صفر
  useEffect(() => {
    if (!q || result.matches.length) return undefined;
    const id = setTimeout(() => reportNotFound(q), NO_RESULT_DELAY_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, result.matches.length]);

  function choose(stop) {
    tracker.reportSuccess({ stopId: stop.id });
    lastReported.current = null;
    setQuery('');
    setFailedQuery(null);
    onSelect(stop);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!q) return;
    if (result.matches.length === 1) choose(result.matches[0]);
    else if (result.matches.length === 0) reportNotFound(q);
  }

  return (
    <div ref={tracker.ref} className="rw-screen">
      <AppBar title="اختيار المحطة" onBack={onBack} />
      <div className="rw-screen__body">
        {banner}
        <form className="rw-search" role="search" onSubmit={handleSubmit}>
          <label htmlFor="rw-stop-input">ابحثي عن محطة</label>
          <div className="rw-search__field">
            <span className="rw-search__icon" aria-hidden="true" />
            <input id="rw-stop-input" type="search" value={query} placeholder="مثال: كلية الحاسبات" autoComplete="off"
              enterKeyHint="search" onChange={(e) => { setQuery(e.target.value); if (!e.target.value) setFailedQuery(null); }}
              aria-invalid={failedQuery && q ? 'true' : 'false'} aria-describedby={failedQuery ? 'rw-stop-msg' : undefined} />
          </div>
        </form>

        {failedQuery && (
          <AdaptiveMessage
            id="rw-stop-msg"
            level={tracker.helpLevel}
            title={tracker.helpLevel === 1
              ? `ما لقينا محطة باسم «${failedQuery}»`
              : 'يبدو إنك تواجهين صعوبة في إيجاد المحطة'}
            hint="اكتبي جزء من الاسم فقط، مثل «الحاسبات» أو «السكن»، أو اختاري من المفضلة تحت."
            suggestions={suggestions}
            onPick={choose}
          />
        )}

        {!q && favorites.length > 0 && (
          <section className="rw-section" aria-labelledby="rw-fav-title">
            <h2 id="rw-fav-title">المفضلة</h2>
            <ul className={`rw-stops${simplified ? ' rw-stops--big' : ''}`}>
              {favorites.map((s) => {
                const sel = s.id === selectedId;
                return (
                  <li key={s.id} className={`rw-fav${sel ? ' is-selected' : ''}`}>
                    <button type="button" className="rw-fav__star" onClick={() => onToggleFavorite?.(s.id)}
                      aria-label={`إزالة ${s.name} من المفضلة`}>★</button>
                    <button type="button" className="rw-fav__main" onClick={() => choose(s)} aria-pressed={sel}>
                      <span className="rw-fav__text">
                        <span className="rw-fav__name">{s.name}</span>
                        <span className="rw-fav__line">{s.line}{s.id === defaultId ? ' (الافتراضية)' : ''}</span>
                      </span>
                      {sel && <span className="rw-fav__check" aria-hidden="true">✓</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {hideAllStops ? (
          <button type="button" className="rw-btn rw-btn--outline" onClick={() => setShowAll(true)}>عرض كل المحطات</button>
        ) : filtered.length > 0 && (
          <section className="rw-section" aria-labelledby="rw-all-title">
            <h2 id="rw-all-title">{q ? 'النتائج' : 'كل المحطات'}</h2>
            <ul className="rw-stops rw-stops--tight">
              {filtered.map((s) => (
                <li key={s.id} className="rw-stoprow">
                  <button type="button" className="rw-stoprow__main" onClick={() => choose(s)}>
                    <span className="rw-stoprow__name">{s.name}</span>
                    <span className="rw-stoprow__route">{s.route}</span>
                  </button>
                  {onToggleFavorite && (
                    <button type="button" className={`rw-stoprow__fav${favoriteIds.includes(s.id) ? ' is-on' : ''}`}
                      onClick={() => onToggleFavorite(s.id)} aria-pressed={favoriteIds.includes(s.id)}
                      aria-label={`${favoriteIds.includes(s.id) ? 'إزالة' : 'إضافة'} ${s.name} ${favoriteIds.includes(s.id) ? 'من' : 'إلى'} المفضلة`}>
                      {favoriteIds.includes(s.id) ? '★' : '☆'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
