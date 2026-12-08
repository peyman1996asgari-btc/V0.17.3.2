/* FOXPIPO Session Clock — defaults (config, presets, behaviour texts)
   file: src/session-defaults.js   No DOM, no dependencies. Edit sessions / texts here or pass a partial config to mount()/updateConfig(). */
(function (root) {
  'use strict';
  var FS = root.FoxSession = root.FoxSession || {};
  FS.VERSION = '0.17.3.1';

  function B(all, gold, crypto) { return { all: all, gold: gold, crypto: crypto }; }

  FS.defaults = {
    timezone: 'Asia/Tehran',          // display timezone (IANA). Tehran = GMT+3:30
    marketFocus: 'all',               // 'all' | 'gold' | 'crypto'
    warnMinutes: [15, 5],             // "approach" events before an open / close
    persist: true,                    // keep timezone / focus / rules in localStorage
    storageKey: 'foxsession_prefs',
    rules: { enabled: false, allowedSessions: [], avoidFirstMinutes: 0, avoidLastMinutes: 0 },
    zones: [
      { tz: 'Asia/Tehran', label: 'تهران' }, { tz: 'UTC', label: 'UTC' }, { tz: 'Asia/Dubai', label: 'دبی' },
      { tz: 'Europe/Istanbul', label: 'استانبول' }, { tz: 'Europe/London', label: 'لندن' },
      { tz: 'Europe/Berlin', label: 'فرانکفورت' }, { tz: 'America/New_York', label: 'نیویورک' },
      { tz: 'Asia/Tokyo', label: 'توکیو' }, { tz: 'Australia/Sydney', label: 'سیدنی' }
    ],
    liquidityLabels: ['بازار بسته', 'خیلی کم', 'کم', 'متوسط', 'بالا', 'بسیار بالا'],
    /* Hours are LOCAL exchange hours in the session's own timezone, so daylight saving is handled automatically.
       weekdays = local weekdays (0=Sun..6=Sat) on which the session STARTS. */
    sessions: [
      { id: 'sydney', code: 'SYD', badge: 'S', name: { fa: 'سیدنی', en: 'Sydney' }, tz: 'Australia/Sydney', start: '08:00', end: '17:00',
        weekdays: [1, 2, 3, 4, 5], color: '#22D3EE', liquidity: 1,
        behavior: B('شروع روز بازار؛ نقدشوندگی کم و حرکت‌ها معمولاً آرام است.',
                    'طلا معمولاً در محدوده‌ای باریک می‌ماند؛ فرصت‌های سریع محدود است.',
                    'کریپتو ۲۴/۷ است؛ حجم کم و حرکت‌ها اغلب به گپ آخر هفته یا اخبار آسیا وابسته است.') },
      { id: 'tokyo', code: 'TYO', badge: 'T', name: { fa: 'توکیو', en: 'Tokyo' }, tz: 'Asia/Tokyo', start: '09:00', end: '18:00',
        weekdays: [1, 2, 3, 4, 5], color: '#8B6CFF', liquidity: 2,
        behavior: B('سشن آسیا؛ بیشتر حالت رنج و تثبیت قیمت.',
                    'رنج آسیا شکل می‌گیرد؛ بالا و پایین رنج برای لندن مرجع می‌شود.',
                    'حجم آسیایی بالا می‌رود؛ حرکت‌ها اغلب روان‌تر از ساعات بسیار خلوت است.') },
      { id: 'frankfurt', code: 'FRA', badge: 'F', name: { fa: 'فرانکفورت', en: 'Frankfurt' }, tz: 'Europe/Berlin', start: '08:00', end: '17:00',
        weekdays: [1, 2, 3, 4, 5], color: '#4B8DFF', liquidity: 3,
        behavior: B('آغاز فعالیت اروپا؛ حجم و نوسان بالا می‌رود.',
                    'احتمال شکست رنج آسیا و جمع‌آوری نقدینگی بالای/پایین رنج.',
                    'با باز شدن اروپا حجم کریپتو هم معمولاً بیشتر می‌شود.') },
      { id: 'london', code: 'LON', badge: 'L', name: { fa: 'لندن', en: 'London' }, tz: 'Europe/London', start: '08:00', end: '17:00',
        weekdays: [1, 2, 3, 4, 5], color: '#20C997', liquidity: 4,
        behavior: B('بزرگ‌ترین مرکز بازار فارکس؛ نقدشوندگی بالا.',
                    'بیشترین حرکت‌های روزانه طلا اغلب در همین سشن شکل می‌گیرد؛ شکست یا فیک‌اوت از رنج آسیا.',
                    'حجم کریپتو در ساعات اروپا معمولاً بالاتر از شب آسیاست.') },
      { id: 'newyork', code: 'NYC', badge: 'N', name: { fa: 'نیویورک', en: 'New York' }, tz: 'America/New_York', start: '08:00', end: '17:00',
        weekdays: [1, 2, 3, 4, 5], color: '#FF5A7A', liquidity: 4,
        behavior: B('بازار آمریکا؛ اخبار مهم آمریکایی نوسان ایجاد می‌کند.',
                    'ادامهٔ روند یا برگشت پس از لندن؛ داده‌های اقتصادی آمریکا نوسان شدید می‌دهد.',
                    'دقایق باز شدن بورس آمریکا و اخبار آن می‌تواند حجم و نوسان کریپتو را بالا ببرد.') }
    ],
    overlapNotes: {
      'london+newyork': B('پرنوسان‌ترین و پرنقدشوندگی‌ترین بازه روز.', 'معمولاً قوی‌ترین حرکت‌های طلا؛ مراقب دقایق اخبار آمریکا باشید.', 'حجم و نوسان معمولاً بالاست.'),
      'default': B('هم‌پوشانی چند سشن؛ نقدشوندگی بالاتر از حالت تکی.', 'نقدشوندگی و نوسان طلا معمولاً بالاتر می‌رود.', 'حجم معمولاً بیشتر می‌شود.')
    }
  };

  /* Preset that reproduces fixed-UTC session hours (same hours as the reference app screenshot, no daylight saving):
     engine.updateConfig(FoxSession.presets.utcFixed) */
  FS.presets = {
    utcFixed: { sessions: [
      { id: 'sydney',    tz: 'UTC', start: '22:00', end: '07:00', weekdays: [0, 1, 2, 3, 4] },
      { id: 'tokyo',     tz: 'UTC', start: '00:00', end: '09:00', weekdays: [1, 2, 3, 4, 5] },
      { id: 'frankfurt', tz: 'UTC', start: '07:00', end: '16:00', weekdays: [1, 2, 3, 4, 5] },
      { id: 'london',    tz: 'UTC', start: '08:00', end: '17:00', weekdays: [1, 2, 3, 4, 5] },
      { id: 'newyork',   tz: 'UTC', start: '13:00', end: '22:00', weekdays: [1, 2, 3, 4, 5] }
    ] }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* FOXPIPO integration: register with the module loader (no-op when the module runs standalone, e.g. demo.html) */
if (typeof FP !== 'undefined' && FP.mod) FP.mod('session-clock/src/session-defaults.js');
