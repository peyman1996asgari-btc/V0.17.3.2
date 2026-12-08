/* FOXPIPO v0.17.3.2 — trading-session settings and TEXTS (separate file on purpose: edit the sentences here, no code needed)
   file: config/sessions.config.js    used by: js/ui/session-alerts.js (logic), js/ui/session-box.js (home card), js/pages/sessions-page.js (page)
   Session hours themselves live in session-clock/src/session-defaults.js (local exchange hours of each city, daylight saving automatic). */
FP.config.sessions={
  box:{
    enabled:true,                 // the session card under the live price bar on the home page
    focusSession:'newyork'        // the session whose countdown the card shows ("time until New York opens")
  },
  /* High-volume warning around the New York open. Shown (a) in the card on the home page, (b) at the top of the Sessions page,
     (c) in the scrolling area of the live price bar. Texts are general behaviour notes, not advice. */
  nyWarning:{
    enabled:true,
    sessionId:'newyork',
    minutesBefore:15,             // starts this many minutes BEFORE the session opens
    minutesAfterOpen:60,          // stays this many minutes AFTER it opened
    showInTicker:true,
    textBefore:{
      fa:'هشدار: بازار نیویورک نزدیک باز شدن است؛ حجم معاملات و نوسان معمولاً بالا می‌رود. حجم معامله و حد ضرر را از قبل بررسی کنید.',
      en:'Warning: the New York market is about to open; trading volume and volatility usually rise. Check your position size and stop loss in advance.',
      ar:'تنبيه: سوق نيويورك على وشك الافتتاح؛ يرتفع حجم التداول والتذبذب عادةً. راجع حجم الصفقة ووقف الخسارة مسبقاً.'
    },
    textOpen:{
      fa:'هشدار: بازار نیویورک باز شد؛ حجم معاملات بالاست و اخبار آمریکا می‌تواند نوسان شدید ایجاد کند. با احتیاط و ریسک مشخص معامله کنید.',
      en:'Warning: the New York market is open; trading volume is high and US news can cause sharp moves. Trade carefully with a defined risk.',
      ar:'تنبيه: سوق نيويورك مفتوح؛ حجم التداول مرتفع وقد تسبب الأخبار الأمريكية تحركات حادة. تداول بحذر ومخاطرة محددة.'
    }
  },
  names:{                          // session names for English / Arabic (the module itself has Persian + English)
    ar:{sydney:'سيدني',tokyo:'طوكيو',frankfurt:'فرانكفورت',london:'لندن',newyork:'نيويورك'}
  }
};

FP.mod('config/sessions.config.js');
