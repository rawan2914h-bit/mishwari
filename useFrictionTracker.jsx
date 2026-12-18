// "عقل" التطبيق: يراقب الأخطاء المتكررة ومدة التردد (dwell time) ويسجلها في Friction Log.
//
// الاستخدام:
//   1) لفّي التطبيق كله بـ <FrictionProvider>
//   2) في أي مكون: const tracker = useTaskTracker('select_stop')
//      - حطي ref={tracker.ref} على العنصر اللي يمثل المهمة (عشان نراقب التردد)
//      - نادي tracker.reportError('stop_not_found') لما يصير خطأ
//      - نادي tracker.reportSuccess() لما تنجح المهمة
//   3) useFriction() يعطيك الحالة العامة: isStruggling, needsHighContrast, log ...

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export const FRICTION_CONFIG = {
  errorThreshold: 2, // عدد الأخطاء في نفس المهمة قبل ما نعتبرها "تواجه صعوبة"
  hesitationMs: 10000, // مدة التردد بدون أي تفاعل قبل ما نسجلها
  contrastErrorThreshold: 4, // عدد الأخطاء خلال النافذة الزمنية لتفعيل التباين العالي (تستخدمه راما)
  contrastWindowMs: 2 * 60 * 1000,
  dismissCooldownMs: 60 * 1000, // بعد ما ترجع الطالبة الواجهة الكاملة، ما نبسطها تلقائيًا خلال هالمدة
  maxLogEntries: 200,
};

const STORAGE_KEY = 'mishwari.frictionLog';
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'input', 'focusin', 'scroll'];

function loadLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const FrictionContext = createContext(null);

export function FrictionProvider({ children, config, onLogEntry }) {
  const cfg = useMemo(() => ({ ...FRICTION_CONFIG, ...config }), [config]);
  const [log, setLog] = useState(loadLog);
  const [taskErrors, setTaskErrors] = useState({});
  const [taskHesitation, setTaskHesitation] = useState({});
  const [now, setNow] = useState(() => Date.now());
  const errorsRef = useRef({});
  const suppressUntilRef = useRef(0);
  const onLogRef = useRef(onLogEntry);

  useEffect(() => {
    onLogRef.current = onLogEntry;
  }, [onLogEntry]);

  // حفظ السجل محليًا (للبونص: onLogEntry يقدر يرسله لـ Firebase)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
    } catch {
      /* التخزين غير متاح — نكمل بدونه */
    }
  }, [log]);

  // تحديث "الآن" عشان نافذة الأخطاء الأخيرة تنتهي مع الوقت
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const addEntry = useCallback(
    (entry) => {
      const full = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      };
      setLog((prev) => [full, ...prev].slice(0, cfg.maxLogEntries));
      setNow(Date.now());
      onLogRef.current?.(full);
      return full;
    },
    [cfg.maxLogEntries]
  );

  const reportError = useCallback(
    (task, type, details = {}) => {
      const attempt = (errorsRef.current[task] || 0) + 1;
      errorsRef.current = { ...errorsRef.current, [task]: attempt };
      setTaskErrors(errorsRef.current);
      addEntry({ task, kind: 'error', type, attempt, details });
    },
    [addEntry]
  );

  const reportSuccess = useCallback(
    (task, { durationMs, details } = {}) => {
      const failedAttempts = errorsRef.current[task] || 0;
      if (failedAttempts > 0 || durationMs > cfg.hesitationMs) {
        // نسجل التعافي ومدة المهمة إذا كانت فيها صعوبة
        addEntry({ task, kind: 'recovery', type: 'task_completed', failedAttempts, durationMs, details });
      }
      errorsRef.current = { ...errorsRef.current, [task]: 0 };
      setTaskErrors(errorsRef.current);
      setTaskHesitation((prev) => ({ ...prev, [task]: false }));
    },
    [addEntry, cfg.hesitationMs]
  );

  const reportHesitation = useCallback(
    (task, durationMs) => {
      const suppressed = Date.now() < suppressUntilRef.current;
      addEntry({ task, kind: 'hesitation', type: 'dwell_time_exceeded', durationMs, details: { suppressed } });
      if (!suppressed) setTaskHesitation((prev) => ({ ...prev, [task]: true }));
    },
    [addEntry]
  );

  const reportSystemIssue = useCallback(
    (type, details = {}) => addEntry({ task: 'system', kind: 'system', type, details }),
    [addEntry]
  );

  /** الطالبة طلبت ترجع الواجهة الكاملة: نصفّر ونوقف التبسيط التلقائي فترة (احترام تحكم المستخدم) */
  const dismissAdaptation = useCallback(() => {
    suppressUntilRef.current = Date.now() + cfg.dismissCooldownMs;
    errorsRef.current = {};
    setTaskErrors({});
    setTaskHesitation({});
    addEntry({ task: 'system', kind: 'user_override', type: 'show_full_ui' });
  }, [addEntry, cfg.dismissCooldownMs]);

  const clearLog = useCallback(() => setLog([]), []);

  const recentErrorCount = useMemo(
    () => log.filter((e) => e.kind === 'error' && now - Date.parse(e.timestamp) < cfg.contrastWindowMs).length,
    [log, now, cfg.contrastWindowMs]
  );

  const isStruggling =
    Object.values(taskErrors).some((c) => c >= cfg.errorThreshold) || Object.values(taskHesitation).some(Boolean);

  const value = useMemo(
    () => ({
      config: cfg,
      log,
      taskErrors,
      taskHesitation,
      isStruggling,
      recentErrorCount,
      needsHighContrast: recentErrorCount >= cfg.contrastErrorThreshold,
      reportError,
      reportSuccess,
      reportHesitation,
      reportSystemIssue,
      dismissAdaptation,
      clearLog,
    }),
    [cfg, log, taskErrors, taskHesitation, isStruggling, recentErrorCount, reportError, reportSuccess,
      reportHesitation, reportSystemIssue, dismissAdaptation, clearLog]
  );

  return <FrictionContext.Provider value={value}>{children}</FrictionContext.Provider>;
}

export function useFriction() {
  const ctx = useContext(FrictionContext);
  if (!ctx) throw new Error('useFriction لازم يُستخدم داخل <FrictionProvider>');
  return ctx;
}

/**
 * يتتبع مهمة وحدة (مثل اختيار المحطة).
 * options.hesitationMs: مدة التردد لهالمهمة. حطي null لإيقاف تتبع التردد فيها.
 */
export function useTaskTracker(task, options = {}) {
  const ctx = useFriction();
  const hesitationMs = options.hesitationMs === undefined ? ctx.config.hesitationMs : options.hesitationMs;
  const ref = useRef(null);
  const ctxRef = useRef(ctx);
  const startedAtRef = useRef(Date.now());
  const isHesitating = !!ctx.taskHesitation[task];
  const errorCount = ctx.taskErrors[task] || 0;

  useEffect(() => {
    ctxRef.current = ctx;
  });

  // مراقبة التردد: أي تفاعل داخل العنصر يعيد تشغيل المؤقت. إذا خلص المؤقت بدون تفاعل = تردد.
  useEffect(() => {
    const el = ref.current;
    if (!el || !hesitationMs) return undefined;
    let timer;
    let armedAt;

    const arm = () => {
      clearTimeout(timer);
      armedAt = Date.now();
      if (isHesitating || document.hidden) return;
      timer = setTimeout(() => ctxRef.current.reportHesitation(task, Date.now() - armedAt), hesitationMs);
    };
    const onVisibility = () => (document.hidden ? clearTimeout(timer) : arm());

    ACTIVITY_EVENTS.forEach((e) => el.addEventListener(e, arm, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    arm();
    return () => {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((e) => el.removeEventListener(e, arm));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [task, hesitationMs, isHesitating]);

  const reportError = useCallback((type, details) => ctxRef.current.reportError(task, type, details), [task]);
  const reportSuccess = useCallback(
    (details) => {
      ctxRef.current.reportSuccess(task, { durationMs: Date.now() - startedAtRef.current, details });
      startedAtRef.current = Date.now();
    },
    [task]
  );

  return {
    ref,
    errorCount,
    isHesitating,
    isStruggling: errorCount >= ctx.config.errorThreshold || isHesitating,
    // 0 = ما فيه مشكلة، 1 = خطأ أول (رسالة بسيطة)، 2 = خطأ متكرر (رسالة مفصلة + حل)
    helpLevel: errorCount === 0 ? 0 : errorCount < ctx.config.errorThreshold ? 1 : 2,
    reportError,
    reportSuccess,
  };
}
