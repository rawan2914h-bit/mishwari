// دوال منطق الرحلات: التأخير، الازدحام، الرحلات الأقل ازدحامًا، البحث عن المحطات.
// النصوص والأرقام بنفس صيغة تصميم Figma (أرقام عربية مثل ٧:٣٨).

export const CROWDING = {
  empty: { label: 'فارغ', en: 'Empty', level: 1, sentence: 'الباص فارغ، فيه مقاعد كثيرة' },
  moderate: { label: 'متوسط', en: 'Moderate', level: 2, sentence: 'الباص متوسط الازدحام، المقاعد المتاحة قليلة' },
  full: { label: 'ممتلئ', en: 'Full', level: 3, sentence: 'الباص ممتلئ، غالبًا بتوقفين' },
};

export const STALE_AFTER_MIN = 5; // بعدها نعتبر البيانات قديمة
export const LESS_CROWDED_WINDOW_MIN = 45; // نبحث عن بدائل خلال هالمدة بعد الرحلة الأصلية
const ON_TIME_TOLERANCE_MIN = 1;
const MIN = 60 * 1000;

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** يحوّل الأرقام الإنجليزية لعربية: 7:38 ← ٧:٣٨ */
export const ar = (value) => String(value).replace(/\d/g, (d) => AR_DIGITS[d]);

/** "دقيقة" / "دقيقتين" / "٥ دقائق" / "٢٨ دقيقة" */
export function minutesText(n) {
  if (n === 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  if (n >= 3 && n <= 10) return `${ar(n)} دقائق`;
  return `${ar(n)} دقيقة`;
}

function secondsText(n) {
  if (n === 1) return 'ثانية';
  if (n === 2) return 'ثانيتين';
  if (n >= 3 && n <= 10) return `${ar(n)} ثوانٍ`;
  return `${ar(n)} ثانية`;
}

export function formatTime(date) {
  if (!date) return '—';
  const h = date.getHours() % 12 || 12;
  return `${ar(h)}:${ar(String(date.getMinutes()).padStart(2, '0'))}`;
}

/** وقت الوصول الأفضل المتاح: المتوقع، وإذا ما فيه نرجع للمجدول */
export function arrivalTime(trip) {
  return trip.expected ?? trip.scheduled;
}

export function minutesUntil(date, now = Date.now()) {
  return Math.max(0, Math.round((date - now) / MIN));
}

export function getDelayMinutes(trip) {
  if (!trip.expected) return null;
  return Math.round((trip.expected - trip.scheduled) / MIN);
}

/**
 * حالة الرحلة. label = النص المختصر في الواجهة ("متأخر ٨ د")،
 * spoken = النص الكامل لقارئ الشاشة ("متأخر ٨ دقائق").
 */
export function getTripStatus(trip) {
  if (trip.status === 'cancelled') return { type: 'cancelled', label: 'ملغاة', spoken: 'الرحلة ملغاة' };
  if (trip.status === 'scheduled') return { type: 'scheduled', label: 'مجدولة', spoken: 'رحلة مجدولة، لا توجد بيانات مباشرة بعد' };
  const delay = getDelayMinutes(trip);
  if (delay === null) return { type: 'no_data', label: 'بدون بيانات مباشرة', spoken: 'لا توجد بيانات مباشرة' };
  if (delay <= ON_TIME_TOLERANCE_MIN) return { type: 'on_time', label: 'في الموعد', spoken: 'في الموعد' };
  return { type: 'late', label: `متأخر ${ar(delay)} د`, spoken: `متأخر ${minutesText(delay)}`, minutes: delay };
}

export function formatLastUpdated(date, now = Date.now()) {
  if (!date) return null;
  const sec = Math.max(1, Math.floor((now - date) / 1000));
  if (sec < 60) return `قبل ${secondsText(sec)}`;
  return `قبل ${minutesText(Math.floor(sec / 60))}`;
}

export function isStale(date, now = Date.now()) {
  return !date || now - date > STALE_AFTER_MIN * MIN;
}

/** الرحلات القادمة لمحطة، مرتبة حسب وقت الوصول (تشمل الملغاة عشان تبان في القائمة) */
export function getUpcomingTrips(trips, stopId, now = Date.now(), direction) {
  return trips
    .filter((t) => t.stopId === stopId && (!direction || t.direction === direction) && arrivalTime(t) > now)
    .sort((a, b) => arrivalTime(a) - arrivalTime(b));
}

/** للجدول: انطلقت / متأخر · متوقع / في الموعد / مجدولة / ملغاة */
export function getTimetableStatus(trip, now = Date.now()) {
  if (arrivalTime(trip) <= now && trip.status !== 'cancelled') return { type: 'departed', label: 'انطلقت' };
  const s = getTripStatus(trip);
  if (s.type === 'late') return { ...s, label: `${s.label} · متوقع ${formatTime(trip.expected)}` };
  return s;
}

/** رحلات الجدول لمسار + اتجاه + محطة، مرتبة بالوقت المجدول */
export function getTimetable(trips, { stopId, route, direction }) {
  return trips
    .filter((t) => t.stopId === stopId && t.route === route && t.direction === direction)
    .sort((a, b) => a.scheduled - b.scheduled);
}

export function formatTimeAmPm(date) {
  return `${formatTime(date)} ${date.getHours() < 12 ? 'ص' : 'م'}`;
}

export function isTripAvailable(trip, now = Date.now()) {
  return trip.status !== 'cancelled' && arrivalTime(trip) > now;
}

export function getNextTrip(trips, stopId, now = Date.now(), direction) {
  return getUpcomingTrips(trips, stopId, now, direction).find((t) => isTripAvailable(t, now)) ?? null;
}

/**
 * شاشة "رحلات أقل ازدحاماً": الرحلات القريبة من نفس المحطة مرتبة حسب الازدحام ثم الوقت.
 * recommended = أول رحلة أقل ازدحامًا من الأصلية، أو null (حالة "كل الرحلات مزدحمة").
 */
export function getLessCrowdedOptions(trip, trips, now = Date.now(), windowMin = LESS_CROWDED_WINDOW_MIN) {
  const limit = arrivalTime(trip).getTime() + windowMin * MIN;
  const options = trips
    .filter((t) => t.id !== trip.id && t.stopId === trip.stopId && t.route === trip.route && t.direction === trip.direction && isTripAvailable(t, now)
      && t.crowding && arrivalTime(t) <= limit)
    .sort((a, b) => CROWDING[a.crowding].level - CROWDING[b.crowding].level || arrivalTime(a) - arrivalTime(b));
  const originalLevel = CROWDING[trip.crowding]?.level ?? 4;
  const recommended = options[0] && CROWDING[options[0].crowding].level < originalLevel ? options[0] : null;
  return { options, recommended, windowMin };
}

/** أقرب رحلة أقل ازدحامًا (للاقتراح السريع في بطاقة الباص القادم) */
export function findAlternative(trip, trips, now = Date.now()) {
  const original = CROWDING[trip.crowding]?.level ?? 4;
  return trips
    .filter((t) => t.id !== trip.id && t.stopId === trip.stopId && t.route === trip.route && t.direction === trip.direction && isTripAvailable(t, now)
      && t.crowding && CROWDING[t.crowding].level < original)
    .sort((a, b) => arrivalTime(a) - arrivalTime(b))[0] ?? null;
}

// ---------- البحث عن المحطات ----------

/** توحيد الكتابة العربية: يشيل التشكيل و"ال" ويوحّد الألف والتاء المربوطة والياء */
export function normalizeArabic(text = '') {
  return text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/(^|\s)ال/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function searchableTerms(stop) {
  const full = [stop.name, ...(stop.aliases ?? [])].map(normalizeArabic);
  const words = full.flatMap((t) => t.split(' '));
  return [...new Set([...full, ...words])].filter((t) => t && t !== 'محطه');
}

/**
 * يبحث عن محطة.
 * matches: المحطات المطابقة. suggestions: أقرب الأسماء إذا ما فيه تطابق (لاقتراح "تقصدين...؟").
 */
export function searchStops(query, stops) {
  const q = normalizeArabic(query);
  if (!q) return { matches: stops, suggestions: [] };

  const matches = stops.filter((s) => searchableTerms(s).some((term) => term.includes(q)));
  if (matches.length) return { matches, suggestions: [] };

  const maxDistance = Math.max(2, Math.floor(q.length / 3));
  const suggestions = stops
    .map((s) => ({ stop: s, distance: Math.min(...searchableTerms(s).map((t) => levenshtein(q, t))) }))
    .filter((x) => x.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map((x) => x.stop);

  return { matches: [], suggestions };
}
