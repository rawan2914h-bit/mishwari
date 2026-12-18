// Phase 4 — تصاميم الأعمال المستقبلية (Context-Aware + ML). واجهات فقط، بدون تدريب نموذج فعلي.
// تفتح من /#future (الثلاث شاشات) أو /#future/1 ، /#future/2 ، /#future/3
import CrowdIndicator from '../rawan/CrowdIndicator';
import BottomNav from '../yara/BottomNav';

const Nav = () => <BottomNav active="home" onChange={() => {}} />;

function Phone({ children, nav = true }) {
  return (
    <div className="fw-phone">
      <div className="rw-app" dir="rtl" lang="ar">
        <main className="rw-main">{children}</main>
        {nav && <Nav />}
      </div>
    </div>
  );
}

// ١) وضع الاستعجال: الواجهة تتبسط تلقائيًا لما يكتشف النموذج إن الطالبة مستعجلة
function RushMode() {
  return (
    <Phone>
      <div className="rw-screen"><div className="rw-screen__body">
        <div className="fw-context">
          <span className="fw-context__dot" aria-hidden="true" />
          <p><strong>وضع الاستعجال</strong> · محاضرتك ٨:٠٠ وباقي ٢٢ دقيقة، فعرضنا لك الأهم بس</p>
          <button type="button" className="rw-link">الواجهة الكاملة</button>
        </div>
        <section className="fw-rush">
          <p className="fw-rush__label">اطلعي خلال</p>
          <p className="fw-rush__count">٤ دقائق</p>
          <p className="fw-rush__sub">باص مسار ١ يوصل محطة الزاهر ٧:٣٨ · متأخر ٨ د</p>
          <CrowdIndicator level="moderate" />
          <button type="button" className="rw-btn rw-btn--primary fw-rush__cta">نبهيني لما يقرب الباص</button>
        </section>
        <div className="rw-card fw-backup">
          <p className="fw-backup__title">إذا فاتك هذا الباص</p>
          <p className="fw-backup__row"><strong>٧:٥٢</strong> · يوصلك ٨:٠٤ (بعد بداية المحاضرة بـ٤ د)</p>
        </div>
      </div></div>
    </Phone>
  );
}

// ٢) ترتيب شخصي للرحلات (توصية)
function Personalized() {
  const trips = [
    { t: '٧:٤٥', why: 'تطلعين عادة بهذا الوقت · مقاعد متوفرة', level: 'empty', top: true },
    { t: '٧:٣٨', why: 'أقرب رحلة · ازدحام متوسط', level: 'moderate' },
    { t: '٨:٠٠', why: 'توصلك بعد بداية المحاضرة', level: 'empty', late: true },
  ];
  return (
    <Phone>
      <div className="rw-screen"><div className="rw-screen__body">
        <div className="rw-home-head">
          <div><p className="rw-home-head__greet">صباح الخير يا ريم</p><h1>رحلات مرتبة لك</h1></div>
          <button type="button" className="rw-station">محطة الزاهر ⌄</button>
        </div>
        <p className="fw-explain">رتبناها حسب مواعيد محاضراتك والرحلات اللي تختارينها عادة. <button type="button" className="rw-link">ليش هذا الترتيب؟</button></p>
        <ul className="fw-rank">
          {trips.map((x, i) => (
            <li key={x.t} className={`fw-rank__item${x.top ? ' is-top' : ''}`}>
              <span className="fw-rank__n">{['١', '٢', '٣'][i]}</span>
              <div className="fw-rank__main">
                <p className="fw-rank__time">{x.t}{x.top && <span className="fw-tag">الأنسب لك</span>}</p>
                <p className={`fw-rank__why${x.late ? ' is-late' : ''}`}>{x.why}</p>
              </div>
              <CrowdIndicator level={x.level} />
            </li>
          ))}
        </ul>
        <div className="fw-feedback">
          <p>هل الترتيب مناسب؟</p>
          <div><button type="button" className="rw-btn rw-btn--outline rw-btn--xs">👍 نعم</button>
            <button type="button" className="rw-btn rw-btn--outline rw-btn--xs">👎 لا</button></div>
        </div>
        <button type="button" className="rw-btn rw-btn--primary">نبهيني قبل رحلة ٧:٤٥</button>
      </div></div>
    </Phone>
  );
}

// ٣) تنبيه تنبؤي ذكي على شاشة القفل + شرح السبب
function Predictive() {
  return (
    <div className="fw-phone fw-lock" dir="rtl" lang="ar">
      <p className="fw-lock__time">٧:٢٨</p>
      <p className="fw-lock__date">الأحد، ٢٠ ديسمبر</p>
      <div className="fw-notif">
        <div className="fw-notif__head"><span className="fw-notif__app">مشواري</span><span>الآن</span></div>
        <p className="fw-notif__title">باص ٧:٣٠ بيتأخر غالبًا ١٠ دقائق</p>
        <p className="fw-notif__body">اطلعي الساعة ٧:٣٧ بدل ٧:٢٧، وانتظري في مكان مظلل. نبهك مرة ثانية قبل ٥ دقائق.</p>
        <div className="fw-notif__actions"><span>تمام</span><span>ليش؟</span><span>ما أبي هذا التنبيه</span></div>
      </div>
      <div className="fw-why">
        <p className="fw-why__title">ليش توقعنا التأخير؟</p>
        <ul>
          <li><span className="fw-bar" style={{ width: '82%' }} />تأخر هذا الباص ٤ من آخر ٥ أيام أحد</li>
          <li><span className="fw-bar" style={{ width: '55%' }} />زحمة الطريق الآن أعلى من المعتاد</li>
          <li><span className="fw-bar" style={{ width: '30%' }} />وقت صلاة قريب من موعد الرحلة</li>
        </ul>
        <p className="fw-why__conf">ثقة التوقع: عالية (٨٤٪)</p>
      </div>
    </div>
  );
}

const SCREENS = { 1: RushMode, 2: Personalized, 3: Predictive };

export default function FutureScreens({ only }) {
  const list = only && SCREENS[only] ? [only] : ['1', '2', '3'];
  return (
    <div className="fw-wrap">
      {list.map((k) => { const S = SCREENS[k]; return <S key={k} />; })}
    </div>
  );
}
