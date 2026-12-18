// Phase 4 — لوحة مراقبة ما بعد الإطلاق (Post-Launch Monitoring Dashboard)
// تفتح من: /#dashboard أو من الإعدادات ← «لوحة المراقبة».
// البطاقات المعلّمة «مباشر» تُحسب من Firestore (collectionGroup logs) إذا كانت القراءة مسموحة،
// وغيرها بيانات تجريبية واقعية مبنية على نتائج اختبار المرحلة الثالثة (٦ مشاركات، SUS = 61.25).
import { useEffect, useMemo, useState } from 'react';
import { loadAllLogs } from '../rawan/db';
import { MOCK, ERROR_LABELS, TASK_SCREENS } from './dashboardData';

const fmt = (n, d = 0) => Number(n).toLocaleString('ar-SA', { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (n) => `${fmt(n)}٪`;

function summarizeLive(entries) {
  const errors = {};
  const hes = {};
  let simplified = 0;
  let overrides = 0;
  const byDevice = {};
  for (const e of entries) {
    if (e.kind === 'error') {
      errors[e.type] = (errors[e.type] ?? 0) + 1;
      if ((e.attempt ?? 1) >= 2) simplified += 1;
      (byDevice[e.deviceId ?? 'x'] ??= []).push(Date.parse(e.timestamp));
    }
    if (e.kind === 'hesitation') { hes[e.task] = (hes[e.task] ?? 0) + 1; simplified += 1; }
    if (e.kind === 'user_override') overrides += 1;
  }
  let autoContrast = 0;
  for (const ts of Object.values(byDevice)) {
    ts.sort((a, b) => a - b);
    for (let i = 3; i < ts.length; i++) if (ts[i] - ts[i - 3] < 120000) { autoContrast += 1; i += 3; }
  }
  return {
    errors: Object.entries(errors).map(([k, v]) => ({ label: ERROR_LABELS[k] ?? k, value: v })).sort((a, b) => b.value - a.value),
    hesitation: Object.entries(hes).map(([k, v]) => ({ label: TASK_SCREENS[k] ?? k, value: v })).sort((a, b) => b.value - a.value),
    adaptive: [
      { label: 'تفعيل الوضع المبسّط', value: simplified },
      { label: 'رفع التباين تلقائيًا', value: autoContrast },
      { label: 'رجوع للواجهة الكاملة', value: overrides },
    ],
    events: entries.length,
  };
}

function Badge({ live }) {
  return <span className={`dash-badge${live ? ' is-live' : ''}`}>{live ? '● مباشر من Firebase' : 'بيانات تجريبية'}</span>;
}

function Card({ title, sub, live, children, className = '' }) {
  return (
    <section className={`dash-card ${className}`}>
      <header className="dash-card__head">
        <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
        <Badge live={live} />
      </header>
      {children}
    </section>
  );
}

function Kpi({ label, value, note, status, live }) {
  return (
    <div className="dash-kpi">
      <div className="dash-kpi__top"><span>{label}</span><Badge live={live} /></div>
      <strong>{value}</strong>
      <p className={`dash-kpi__note${status ? ` is-${status}` : ''}`}>{note}</p>
    </div>
  );
}

function Bars({ rows, unit = '', max, target, targetLabel }) {
  const top = max ?? Math.max(...rows.map((r) => r.value), target ?? 0, 1);
  if (!rows.length) return <p className="dash-empty">ما فيه بيانات بعد</p>;
  return (
    <ul className="dash-bars">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${fmt(r.value, r.dec ?? 0)}${unit}`}>
          <span className="dash-bars__label">{r.label}</span>
          <span className="dash-bars__track">
            <span className={`dash-bars__fill${r.flag ? ' is-flag' : ''}`} style={{ width: `${(r.value / top) * 100}%` }} />
            {target != null && <span className="dash-bars__target" style={{ insetInlineStart: `${(target / top) * 100}%` }} />}
          </span>
          <span className="dash-bars__value">{fmt(r.value, r.dec ?? 0)}{unit}</span>
        </li>
      ))}
      {target != null && <li className="dash-bars__legend"><span className="dash-bars__target-key" /> {targetLabel}</li>}
    </ul>
  );
}

function SusTrend({ points, benchmark = 68 }) {
  const W = 420, H = 180, P = { l: 34, r: 14, t: 16, b: 34 };
  const ys = [40, 80];
  const x = (i) => P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = (v) => P.t + ((ys[1] - v) * (H - P.t - P.b)) / (ys[1] - ys[0]);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  return (
    <svg className="dash-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="متوسط SUS الأسبوعي" style={{ direction: 'ltr' }}>
      {[50, 60, 70, 80].map((g) => (
        <g key={g}><line x1={P.l} x2={W - P.r} y1={y(g)} y2={y(g)} className="dash-grid" />
          <text x={P.l - 6} y={y(g) + 4} className="dash-axis" textAnchor="end">{g}</text></g>
      ))}
      <line x1={P.l} x2={W - P.r} y1={y(benchmark)} y2={y(benchmark)} className="dash-bench" />
      <text x={P.l + 4} y={y(benchmark) - 5} className="dash-axis" textAnchor="start">المتوسط العالمي ٦٨</text>
      <path d={d} className="dash-line__path" />
      <text x={(W + P.l) / 2} y={H - 2} className="dash-axis" textAnchor="middle">الأسبوع</text>
      {points.map((p, i) => (
        <g key={p.label}>
          <circle cx={x(i)} cy={y(p.value)} r="4.5" className="dash-line__dot"><title>{`${p.label}: ${p.value}`}</title></circle>
          <text x={x(i)} y={H - 16} className="dash-axis" textAnchor="middle">{p.label}</text>
        </g>
      ))}
      <text x={x(points.length - 1)} y={y(points.at(-1).value) - 10} className="dash-line__end" textAnchor="middle">{points.at(-1).value}</text>
    </svg>
  );
}

function Sentiment({ data }) {
  const total = data.positive + data.neutral + data.negative;
  const seg = [
    { k: 'positive', label: 'إيجابي', v: data.positive },
    { k: 'neutral', label: 'محايد', v: data.neutral },
    { k: 'negative', label: 'سلبي', v: data.negative },
  ];
  return (
    <div>
      <div className="dash-stack" role="img" aria-label="توزيع آراء المستخدمات">
        {seg.map((s) => <span key={s.k} className={`dash-stack__seg is-${s.k}`} style={{ flexGrow: s.v }} title={`${s.label}: ${s.v}`} />)}
      </div>
      <ul className="dash-legend">
        {seg.map((s) => <li key={s.k}><span className={`dash-key is-${s.k}`} />{s.label} <strong>{pct((s.v / total) * 100)}</strong> ({fmt(s.v)})</li>)}
      </ul>
      <ul className="dash-quotes">{data.themes.map((t) => <li key={t.text}><span className={`dash-key is-${t.tone}`} />{t.text} <em>({fmt(t.count)})</em></li>)}</ul>
    </div>
  );
}

export default function DashboardScreen({ onBack }) {
  const [live, setLive] = useState(null);
  useEffect(() => { loadAllLogs().then((r) => setLive(r.source === 'firebase' && r.entries.length ? { ...summarizeLive(r.entries), users: r.users } : false)); }, []);
  const L = useMemo(() => live || null, [live]);
  const m = MOCK;

  return (
    <div className="dash" dir="rtl" lang="ar">
      <header className="dash-top">
        <div>
          <p className="dash-top__eyebrow">مشواري · لوحة مراقبة ما بعد الإطلاق</p>
          <h1>تجربة المستخدمات خلال آخر ٣٠ يوم</h1>
          <p className="dash-top__meta">
            {live == null ? 'جاري الاتصال بـ Firebase…' : L ? `متصل بـ Firestore · ${fmt(L.events)} حدث من ${fmt(L.users)} جهاز`
              : 'Firebase غير متاح للقراءة، كل البطاقات تعرض بيانات تجريبية'}
          </p>
        </div>
        {onBack && <button type="button" className="dash-back" onClick={onBack}>رجوع للتطبيق</button>}
      </header>

      <div className="dash-kpis">
        <Kpi label="نسبة إكمال المهام" value={pct(m.kpi.completion)} note="الهدف أكثر من ٩٠٪ ✓" status="good" />
        <Kpi label="متوسط الوقت للمهمة" value={`${fmt(m.kpi.avgTime, 1)} ث`} note="كان ٢٣٫٣ ث في اختبار المرحلة ٣ ↓" status="good" />
        <Kpi label="متوسط SUS (آخر ٤ أسابيع)" value={fmt(m.kpi.sus, 1)} note="تحت المتوسط العالمي ٦٨، الهدف ٦٨+" status="warn" />
        <Kpi label="مستخدمات نشطات" value={fmt(L ? L.users : m.kpi.users)} note={L ? 'أجهزة سجّلت أحداث في Firestore' : 'أجهزة مختلفة فتحت التطبيق'} live={Boolean(L)} />
      </div>

      <div className="dash-grid3">
        <Card title="شاشات الخروج" sub="نسبة الجلسات اللي انتهت في الشاشة بدون إكمال المهمة">
          <Bars rows={m.dropoff} unit="٪" />
        </Card>
        <Card title="الوقت لكل مهمة" sub="متوسط بالثواني مقارنة بهدف المرحلة الأولى">
          <Bars rows={m.timeOnTask} unit=" ث" max={30} target={20} targetLabel="الهدف: أقل من ٢٠ ثانية" />
        </Card>
        <Card title="SUS أسبوعيًا" sub="بدأ ٦١٫٢٥ في اختبار المرحلة ٣">
          <SusTrend points={m.susTrend} />
        </Card>
      </div>

      <div className="dash-grid4">
        <Card title="أخطاء النماذج المتكررة" sub="عدد مرات الخطأ حسب النوع" live={Boolean(L)}>
          <Bars rows={L ? L.errors : m.errors} />
        </Card>
        <Card title="تنبيهات التردد" sub="بقاء أكثر من ١٠ ثوانٍ بدون تفاعل" live={Boolean(L)}>
          <Bars rows={L ? L.hesitation : m.hesitation} />
        </Card>
        <Card title="تفعيلات الواجهة التكيفية" sub="كم مرة تكيّف التطبيق مع صعوبة المستخدمة" live={Boolean(L)}>
          <Bars rows={L ? L.adaptive : m.adaptive} />
        </Card>
        <Card title="آراء المستخدمات" sub="تقييم داخل التطبيق + تحليل النص (NLP)">
          <Sentiment data={m.sentiment} />
        </Card>
      </div>

      <details className="dash-table">
        <summary>عرض الأرقام كجدول</summary>
        <table>
          <thead><tr><th>المؤشر</th><th>القيمة</th></tr></thead>
          <tbody>
            {[...m.dropoff.map((r) => [`خروج: ${r.label}`, `${r.value}٪`]), ...m.timeOnTask.map((r) => [`وقت: ${r.label}`, `${r.value} ث`]),
              ...m.susTrend.map((r) => [`SUS ${r.label}`, r.value]), ...(L ? L.errors : m.errors).map((r) => [`خطأ: ${r.label}`, r.value]),
              ...(L ? L.hesitation : m.hesitation).map((r) => [`تردد: ${r.label}`, r.value]), ...(L ? L.adaptive : m.adaptive).map((r) => [r.label, r.value])]
              .map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}
          </tbody>
        </table>
      </details>
      <p className="dash-foot">البطاقات بدون علامة «مباشر» بيانات تجريبية (Mock Data) لأن التطبيق ما أُطلق للعامة بعد.</p>
    </div>
  );
}
