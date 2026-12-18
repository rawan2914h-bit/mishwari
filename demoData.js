// ⚠️ Demo Data — بيانات تجريبية لمحاكاة الرحلات.
// ليست بيانات GPS حقيقية ولا مرتبطة بنظام الجامعة.
// المحطات والمسارات مطابقة لتصميم Figma. الأوقات تُولَّد نسبةً للوقت الحالي
// عشان يكون فيه دائمًا رحلات قادمة وقت العرض.

export const STOPS = [
  { id: 'zahir', direction: 'ذهاب', name: 'محطة الزاهر', line: 'مسار ١ · ذهاب', route: 'مسار ١', aliases: ['الزاهر', 'زاهر'] },
  { id: 'cs', direction: 'عودة', name: 'كلية الحاسبات', line: 'مسار ١ · عودة', route: 'مسار ١', aliases: ['الحاسبات', 'الحاسب', 'حاسبات', 'computer'] },
  { id: 'gate', direction: 'ذهاب', name: 'البوابة الرئيسية', line: 'مسار ١', route: 'مسار ١', aliases: ['البوابة', 'gate'] },
  { id: 'health', direction: 'ذهاب', name: 'الكليات الصحية', line: 'مسار ٢', route: 'مسار ٢', aliases: ['الصحية', 'الطب', 'health'] },
  { id: 'lib', direction: 'ذهاب', name: 'المكتبة المركزية', line: 'مسار ١', route: 'مسار ١', aliases: ['المكتبة', 'library'] },
  { id: 'dorm', direction: 'ذهاب', name: 'سكن الطالبات', line: 'مسار ٢', route: 'مسار ٢', aliases: ['السكن', 'سكن', 'dorm'] },
];

export const ROUTES = ['مسار ١', 'مسار ٢'];
export const DEFAULT_STOP_ID = 'zahir';
export const DEFAULT_FAVORITE_STOP_IDS = ['zahir', 'cs'];

/** جدول المحاضرات التجريبي (لتذكير رحلة العودة في شاشة تنبيهاتي) */
export const DEMO_LAST_LECTURE_END_MIN = 13 * 60 + 50; // ١:٥٠ م

const MIN = 60 * 1000;

/**
 * يولّد رحلات تجريبية.
 * @param {number} now - الوقت المرجعي (ms)
 * @param {{dataAvailable?: boolean}} options - dataAvailable=false يحاكي انقطاع بيانات الباص
 */
export function generateTrips(now = Date.now(), { dataAvailable = true } = {}) {
  const make = (stopId, route, direction, from, to) =>
    (id, inMin, delayMin, crowding, status = 'active', stopsAway = 3) => {
      // الرحلات البعيدة (أكثر من ساعة) ما لها بيانات مباشرة بعد = "مجدولة"
      const live = dataAvailable && status === 'active';
      return {
        id,
        stopId,
        route,
        direction,
        from,
        to,
        stopsAway,
        scheduled: new Date(now + inMin * MIN),
        expected: live ? new Date(now + (inMin + delayMin) * MIN) : null,
        crowding: live ? crowding : null, // 'empty' | 'moderate' | 'full' | null
        status, // 'active' | 'cancelled' | 'scheduled'
        lastUpdated: live ? new Date(now - 20 * 1000) : null,
      };
    };

  const zahirGo = make('zahir', 'مسار ١', 'ذهاب', 'الزاهر', 'العابدية');
  const zahirBack = make('zahir', 'مسار ١', 'عودة', 'العابدية', 'الزاهر');
  const cs = make('cs', 'مسار ١', 'عودة', 'العابدية', 'الزاهر');
  const gate = make('gate', 'مسار ١', 'ذهاب', 'الزاهر', 'العابدية');
  const health = make('health', 'مسار ٢', 'ذهاب', 'العزيزية', 'العابدية');
  const healthBack = make('health', 'مسار ٢', 'عودة', 'العابدية', 'العزيزية');
  const lib = make('lib', 'مسار ١', 'ذهاب', 'الزاهر', 'العابدية');
  const dorm = make('dorm', 'مسار ٢', 'ذهاب', 'العزيزية', 'العابدية');
  const dormBack = make('dorm', 'مسار ٢', 'عودة', 'العابدية', 'العزيزية');

  return [
    // محطة الزاهر — ذهاب: نفس سيناريو Figma (٧:٣٠ متأخر ٨ د، متوسط)
    zahirGo('z0', -8, 0, 'moderate'), // انطلقت
    zahirGo('z1', 22, 8, 'moderate'),
    zahirGo('z2', 37, 2, 'empty'),
    zahirGo('z3', 52, 0, 'full'),
    zahirGo('z4', 67, 0, 'moderate'),
    zahirGo('z5', 82, 0, 'empty'),
    zahirGo('z6', 112, 0, null, 'scheduled'),
    zahirGo('z7', 172, 0, null, 'scheduled'),
    // محطة الزاهر — عودة
    zahirBack('zb1', 30, 0, 'empty'),
    zahirBack('zb2', 60, 4, 'moderate'),
    zahirBack('zb3', 120, 0, null, 'scheduled'),
    // كلية الحاسبات: الباص القادم ممتلئ + رحلة ملغاة (لاختبار الأخطاء)
    cs('c0', -5, 0, 'full'),
    cs('c1', 6, 0, 'full', 'active', 1),
    cs('c2', 12, 0, 'empty', 'cancelled'),
    cs('c3', 14, 5, 'moderate'),
    cs('c4', 25, 0, 'empty'),
    cs('c5', 95, 0, null, 'scheduled'),
    // الكليات الصحية: كل الرحلات ممتلئة (حالة "ما فيه بديل")
    health('h1', 9, 0, 'full', 'active', 2),
    health('h2', 24, 3, 'full'),
    health('h3', 100, 0, null, 'scheduled'),
    healthBack('hb1', 18, 0, 'moderate'),
    gate('g1', 5, 3, 'moderate', 'active', 1),
    gate('g2', 20, 0, 'empty'),
    gate('g3', 90, 0, null, 'scheduled'),
    lib('l1', 11, 0, 'empty', 'active', 2),
    lib('l2', 26, 0, 'moderate'),
    dorm('d1', 8, 10, 'moderate', 'active', 2),
    dorm('d2', 23, 0, 'empty'),
    dormBack('db1', 16, 0, 'empty'),
    dormBack('db2', 46, 2, 'moderate'),
  ];
}
