// طرق التنبيه: إشعار، صوت، اهتزاز، وتنبيه صوتي يقرأ الوقت (Voice Alert).
// كل طريقة تشتغل باستقلال، وإذا وحدة ما يدعمها الجهاز ما توقف الباقي.

/** طلب إذن الإشعارات. يرجع 'granted' | 'denied' | 'default' | 'unsupported' */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

export function supportsVibration() {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator; // غير مدعوم في سفاري آيفون
}

export function supportsVoice() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function showNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  try { new Notification(title, { body, lang: 'ar', dir: 'rtl', tag: 'mishwari-alert' }); return true; } catch { return false; }
}

/** صوت تنبيه قصير بـ Web Audio (بدون ملفات صوت) */
function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx();
    [0, 0.25].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = i === 0 ? 880 : 1175;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.25);
    });
    setTimeout(() => ctx.close(), 800);
    return true;
  } catch { return false; }
}

function vibrate() {
  if (!supportsVibration()) return false;
  try { return navigator.vibrate([250, 120, 250]); } catch { return false; }
}

export function speak(text) {
  if (!supportsVoice()) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-SA';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}

/**
 * يطلق التنبيه بكل الطرق المختارة.
 * يرجع ما نجح منها (للسجل والتجربة).
 */
export function fireAlertEffects({ methods, title, body, spokenText }) {
  return {
    notification: methods.notification ? showNotification(title, body) : null,
    sound: methods.sound ? playChime() : null,
    vibration: methods.vibration ? vibrate() : null,
    voice: methods.voice ? speak(spokenText ?? body) : null,
  };
}
