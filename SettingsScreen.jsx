// الإعدادات (Figma: 10 Settings) — راما: إمكانية الوصول، اللغة، المظهر، المفضلة.
// إضافات: التباين التلقائي (Auto-Contrast)، حالة قاعدة البيانات، وسجل التفاعل.
import { useEffect, useState } from 'react';
import AppBar from '../shared/AppBar';
import Toggle from '../shared/Toggle';
import { getStatus } from '../rawan/db';
import { STOPS } from '../shared/demoData';
import { speak, supportsVoice } from './alertEffects';
import { useSettings } from './settings';

export default function SettingsScreen({ onEditFavorites, onOpenLog }) {
  const { settings, update, favorites } = useSettings();
  const [db, setDb] = useState(null);
  const [langNote, setLangNote] = useState(false);
  useEffect(() => { getStatus().then(setDb); }, []);
  const favStops = STOPS.filter((s) => favorites.includes(s.id));

  return (
    <div className="rw-screen">
      <AppBar title="الإعدادات" />
      <div className="rw-screen__body">
        {/* Phase 4 fix 3: قسم «التنبيهات» أول الإعدادات، بنفس أسماء خيارات شاشة ضبط التنبيه */}
        <section className="rw-section" aria-labelledby="set-alerts">
          <h2 id="set-alerts">التنبيهات</h2>
          <p className="rw-section__lead">تنطبق على كل تنبيه جديد تضبطينه</p>
          <div className="rw-card rw-card--list">
            <Toggle id="s-voice" label="تنبيه صوتي يقرأ الوقت" checked={settings.voiceAlerts} onChange={(v) => update({ voiceAlerts: v })}
              disabled={!supportsVoice()} hint="مثال: «الباص يوصل بعد ٥ دقائق»" />
            <Toggle id="s-vib" label="اهتزاز" checked={settings.vibration} onChange={(v) => update({ vibration: v })} />
          </div>
          {supportsVoice() && (
            <button type="button" className="rw-link" onClick={() => speak('هذا مثال على التنبيه الصوتي من مشواري. الباص يوصل بعد خمس دقائق.')}>
              جرّبي التنبيه الصوتي
            </button>
          )}
        </section>

        <section className="rw-section" aria-labelledby="set-a11y">
          <h2 id="set-a11y">إمكانية الوصول</h2>
          <div className="rw-card rw-card--list">
            <Toggle id="s-large" label="نص كبير" checked={settings.largeText} onChange={(v) => update({ largeText: v })} />
            <Toggle id="s-hc" label="تباين عالٍ" checked={settings.highContrast} onChange={(v) => update({ highContrast: v })} />
            <Toggle id="s-auto" label="تباين تلقائي عند الصعوبة" checked={settings.autoContrast}
              onChange={(v) => update({ autoContrast: v })} hint="يرفع التباين لحاله إذا تكررت الأخطاء" />
          </div>
        </section>

        <section className="rw-section" aria-labelledby="set-lang">
          <h2 id="set-lang">اللغة</h2>
          <div className="rw-segment" role="radiogroup" aria-labelledby="set-lang">
            <button type="button" role="radio" aria-checked="true" className="rw-segment__opt is-selected">العربية</button>
            <button type="button" role="radio" aria-checked="false" className="rw-segment__opt" onClick={() => setLangNote(true)}>English</button>
          </div>
          {langNote && <p className="rw-hint" role="status">النسخة الإنجليزية غير متوفرة في هذا الإصدار</p>}
        </section>

        <section className="rw-section" aria-labelledby="set-look">
          <h2 id="set-look">المظهر</h2>
          <div className="rw-card rw-card--list">
            <Toggle id="s-dark" label="الوضع الداكن" checked={settings.darkMode} onChange={(v) => update({ darkMode: v })} />
          </div>
        </section>

        <section className="rw-section" aria-labelledby="set-fav">
          <h2 id="set-fav">المحطات المفضلة</h2>
          <ul className="rw-card rw-card--list">
            {favStops.map((s) => (
              <li key={s.id} className="rw-toggle-row">
                <span>{s.name}</span>
                <button type="button" className="rw-btn rw-btn--outline rw-btn--xs" onClick={onEditFavorites}
                  aria-label={`تعديل ${s.name}`}>تعديل</button>
              </li>
            ))}
            {favStops.length === 0 && <li className="rw-toggle-row"><span className="rw-muted">ما فيه محطات مفضلة</span></li>}
          </ul>
        </section>

        <section className="rw-section" aria-labelledby="set-db">
          <h2 id="set-db">البيانات</h2>
          <div className="rw-card">
            <p className="rw-db-status">
              <span className={`rw-dot${db?.connected ? ' is-on' : ''}`} aria-hidden="true" />
              {db == null ? 'جاري الفحص…' : db.connected ? 'متصل بقاعدة البيانات (Firebase)' : 'التخزين في الجهاز فقط (Firebase غير مربوط)'}
            </p>
            {db && <p className="rw-hint">معرّف الجهاز: {db.deviceId}</p>}
            <button type="button" className="rw-link" onClick={onOpenLog}>سجل التفاعل (Friction Log)</button>
            <a className="rw-link" href="#dashboard">لوحة المراقبة (للفريق)</a>
          </div>
        </section>
      </div>
    </div>
  );
}
