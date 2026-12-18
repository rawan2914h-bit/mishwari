// طبقة قاعدة البيانات (البونص): تحفظ وتسترجع سجل التفاعل والمحطات المفضلة والإعدادات والتنبيهات.
// - إذا firebaseConfig معبأ: Firestore (يتحمّل Firebase من CDN مباشرة، بدون npm install)
// - إذا فاضي أو صار خطأ: localStorage — التطبيق ما يتوقف أبدًا بسبب قاعدة البيانات
//
// هيكل Firestore:
//   users/{deviceId}                 ← { favorites, settings, updatedAt }
//   users/{deviceId}/logs/{auto}     ← سجل التفاعل (Friction Log)
//   users/{deviceId}/alerts/{id}     ← التنبيهات
import { firebaseConfig } from '../firebaseConfig';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
const LOCAL = { user: 'mishwari.user', alerts: 'mishwari.alerts', logs: 'mishwari.frictionLog', device: 'mishwari.deviceId' };

let fs = null; // دوال Firestore بعد التحميل
let db = null;
let initPromise = null;
let lastError = null;

const local = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* التخزين غير متاح */ }
  },
};

/** معرّف مجهول للجهاز (بدون تسجيل دخول) */
export function getDeviceId() {
  let id = local.get(LOCAL.device, null);
  if (!id) {
    id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    local.set(LOCAL.device, id);
  }
  return id;
}

export function isConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

/** يحمّل Firebase مرة وحدة. يرجع true إذا الاتصال جاهز */
export function initDb() {
  if (!isConfigured()) return Promise.resolve(false);
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const [{ initializeApp }, firestore] = await Promise.all([
          import(/* @vite-ignore */ `${SDK}/firebase-app.js`),
          import(/* @vite-ignore */ `${SDK}/firebase-firestore.js`),
        ]);
        const app = initializeApp(firebaseConfig);
        fs = firestore;
        db = firestore.getFirestore(app);
        return true;
      } catch (err) {
        lastError = err.message;
        console.warn('[db] Firebase غير متاح، نستخدم التخزين المحلي:', err);
        return false;
      }
    })();
  }
  return initPromise;
}

export async function getStatus() {
  const connected = await initDb();
  return { connected, configured: isConfigured(), error: lastError, deviceId: getDeviceId() };
}

const userRef = () => fs.doc(db, 'users', getDeviceId());

// ---------- بيانات المستخدمة (المفضلة + الإعدادات) ----------
export async function loadUserData() {
  const cached = local.get(LOCAL.user, {});
  if (!(await initDb())) return { ...cached, source: 'local' };
  try {
    const snap = await fs.getDoc(userRef());
    const data = snap.exists() ? snap.data() : {};
    local.set(LOCAL.user, { ...cached, ...data });
    return { ...cached, ...data, source: 'firebase' };
  } catch (err) {
    lastError = err.message;
    return { ...cached, source: 'local' };
  }
}

export async function saveUserData(partial) {
  local.set(LOCAL.user, { ...local.get(LOCAL.user, {}), ...partial });
  if (!(await initDb())) return false;
  try {
    await fs.setDoc(userRef(), { ...partial, updatedAt: fs.serverTimestamp() }, { merge: true });
    return true;
  } catch (err) { lastError = err.message; return false; }
}

// ---------- سجل التفاعل ----------
export async function saveLogEntry(entry) {
  if (!(await initDb())) return false; // المحلي يحفظه FrictionProvider بنفسه
  try {
    await fs.addDoc(fs.collection(userRef(), 'logs'), { ...entry, deviceId: getDeviceId() });
    return true;
  } catch (err) { lastError = err.message; return false; }
}

export async function loadLogs(max = 100) {
  if (!(await initDb())) return { entries: local.get(LOCAL.logs, []), source: 'local' };
  try {
    const q = fs.query(fs.collection(userRef(), 'logs'), fs.orderBy('timestamp', 'desc'), fs.limit(max));
    const snap = await fs.getDocs(q);
    return { entries: snap.docs.map((d) => ({ ...d.data(), id: d.id })), source: 'firebase' };
  } catch (err) {
    lastError = err.message;
    return { entries: local.get(LOCAL.logs, []), source: 'local' };
  }
}

// ---------- التنبيهات ----------
export async function loadAlerts() {
  const cached = local.get(LOCAL.alerts, []);
  if (!(await initDb())) return { alerts: cached, source: 'local' };
  try {
    const snap = await fs.getDocs(fs.collection(userRef(), 'alerts'));
    const alerts = snap.docs.map((d) => d.data());
    local.set(LOCAL.alerts, alerts);
    return { alerts, source: 'firebase' };
  } catch (err) {
    lastError = err.message;
    return { alerts: cached, source: 'local' };
  }
}

export async function saveAlerts(alerts) {
  local.set(LOCAL.alerts, alerts);
  if (!(await initDb())) return false;
  try {
    await Promise.all(alerts.map((a) => fs.setDoc(fs.doc(userRef(), 'alerts', a.id), a)));
    return true;
  } catch (err) { lastError = err.message; return false; }
}

// ---------- Phase 4: لوحة المراقبة (كل الأجهزة) ----------
// تقرأ سجلات كل المستخدمات عبر collectionGroup('logs'). تحتاج قاعدة أمان تسمح بالقراءة:
//   match /{path=**}/logs/{doc} { allow read: if true; }
export async function loadAllLogs(max = 3000) {
  if (!(await initDb())) return { entries: [], users: 0, source: 'none' };
  try {
    const snap = await fs.getDocs(fs.query(fs.collectionGroup(db, 'logs'), fs.limit(max)));
    const entries = snap.docs.map((d) => d.data());
    let users = new Set(entries.map((e) => e.deviceId).filter(Boolean)).size;
    try { users = Math.max(users, (await fs.getDocs(fs.collection(db, 'users'))).size); } catch { /* اختياري */ }
    return { entries, users, source: 'firebase' };
  } catch (err) {
    lastError = err.message;
    return { entries: [], users: 0, source: 'none', error: err.message };
  }
}
