// بيانات تجريبية للوحة المراقبة (Mock Data) — مبنية على نتائج المرحلة الثالثة ومتسقة معها.
export const ERROR_LABELS = {
  stop_not_found: 'البحث عن محطة غير موجودة',
  alert_setup_failed: 'فشل ضبط التنبيه',
  trip_unavailable: 'اختيار رحلة انطلقت أو أُلغيت',
};

export const TASK_SCREENS = {
  find_next_trip: 'الرئيسية',
  select_stop: 'اختيار المحطة',
  choose_alternative: 'رحلات أقل ازدحامًا',
  choose_trip: 'الرحلات القادمة',
  alert_setup: 'ضبط التنبيه',
};

export const MOCK = {
  kpi: { completion: 94, avgTime: 18.6, sus: 66.4, users: 212 },
  dropoff: [
    { label: 'الجدول', value: 18, flag: true },
    { label: 'ضبط التنبيه', value: 9 },
    { label: 'اختيار المحطة', value: 7 },
    { label: 'رحلات أقل ازدحامًا', value: 5 },
    { label: 'تفاصيل الرحلة', value: 3 },
  ],
  timeOnTask: [
    { label: 'معرفة الجدول', value: 24.1, dec: 1, flag: true },
    { label: 'تفاصيل الرحلة', value: 16.8, dec: 1 },
    { label: 'تفعيل الصوت', value: 11.2, dec: 1 },
    { label: 'ضبط تنبيه', value: 14.5, dec: 1 },
  ],
  susTrend: [
    { label: '1', value: 61.3 }, { label: '2', value: 62.0 }, { label: '3', value: 63.1 }, { label: '4', value: 64.0 },
    { label: '5', value: 64.8 }, { label: '6', value: 65.9 }, { label: '7', value: 66.2 }, { label: '8', value: 66.4 },
  ],
  errors: [
    { label: 'اختيار رحلة انطلقت أو أُلغيت', value: 64 },
    { label: 'البحث عن محطة غير موجودة', value: 41 },
    { label: 'فشل ضبط التنبيه', value: 23 },
  ],
  hesitation: [
    { label: 'الجدول', value: 57 },
    { label: 'اختيار المحطة', value: 38 },
    { label: 'رحلات أقل ازدحامًا', value: 19 },
    { label: 'الرئيسية', value: 12 },
  ],
  adaptive: [
    { label: 'تفعيل الوضع المبسّط', value: 96 },
    { label: 'رفع التباين تلقائيًا', value: 22 },
    { label: 'رجوع للواجهة الكاملة', value: 31 },
    { label: 'تشغيل النص الكبير', value: 18 },
  ],
  sentiment: {
    positive: 142, neutral: 61, negative: 37,
    themes: [
      { text: 'التنبيه قبل الباص وفّر علي الانتظار في الشمس', tone: 'positive', count: 58 },
      { text: 'الوقت المتوقع أحيانًا يتغير فجأة', tone: 'negative', count: 21 },
      { text: 'ودي أشوف كل المحطات على الخريطة', tone: 'neutral', count: 17 },
    ],
  },
};
