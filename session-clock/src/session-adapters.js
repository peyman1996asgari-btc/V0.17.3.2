/* FOXPIPO Session Clock — connection adapters (optional; the module works without them)
   file: src/session-adapters.js
   Small helpers that connect a mounted instance (or a headless engine) to: the top ticker bar, the risk calculator / journal rules,
   and the hero banners. They only use the public API, so the module itself stays independent. */
(function (root) {
  'use strict';
  var FS = root.FoxSession, A = FS.adapters = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hub(x) { return x && x.engine ? x : { engine: x, onTickerUpdate: function (fn) { var off = x.on('tick', function (s) { fn(x.getTicker(s)); }); fn(x.getTicker()); return off; }, onSessionTransition: function (fn) { return x.on('*', function (e) { if (e.type !== 'tick') fn(e); }); }, canTradeNow: function (n) { return x.canTradeNow(n); }, getSessionRuleStatus: function (n) { return x.getSessionRuleStatus(n); }, getSnapshot: function (n) { return x.getSnapshot(n); } }; }

  /* 1) Top ticker bar (the thin bar with XAU/USD, BTC, ...). Writes a compact line into `el`. Returns an off() function. */
  A.ticker = function (instance, el, o) {
    o = o || {}; var h = hub(instance); if (typeof el === 'string') el = document.querySelector(el);
    return h.onTickerUpdate(function (tk) {
      el.innerHTML = tk.parts.map(function (p) { return '<span class="fsc-tk fsc-tk-' + p.key + '"><em>' + esc(p.label) + '</em> <b class="fsc-num">' + esc(p.value) + '</b></span>'; }).join(o.separator || '<i class="fsc-tk-sep">·</i>');
      el.setAttribute('data-overlap', tk.overlap ? '1' : '0'); if (o.onUpdate) o.onUpdate(tk);
    });
  };

  /* 2) Trade rules: guard a function (open trade / calculate risk) and show the rule status in `el`. */
  A.rules = {
    guard: function (instance, fn, o) {
      o = o || {}; var h = hub(instance);
      return function () { var r = h.canTradeNow(); if (r.ok) return fn.apply(this, arguments); if (o.onBlocked) o.onBlocked(r); return o.fallback; };
    },
    badge: function (instance, el) {
      var h = hub(instance); if (typeof el === 'string') el = document.querySelector(el);
      return h.onTickerUpdate(function () { var s = h.getSessionRuleStatus(); el.textContent = !s.enabled ? '' : (s.ok ? '✓ ' + s.reason : '⛔ ' + s.reason); el.className = 'fsc-rule-badge ' + (!s.enabled ? 'off' : (s.ok ? 'ok' : 'no')); });
    },
    /* data for the calculator / journal: which session is active when a trade is saved */
    context: function (instance) { var s = hub(instance).getSnapshot(); return { sessions: s.activeIds.slice(), overlap: s.overlap.active, liquidity: s.liquidity.level, liquidityLabel: s.liquidity.label, ruleOk: s.rule.ok, at: s.now, timezone: s.tz }; }
  };

  /* 3) Smart banners: returns banner descriptors in the same shape FoxPipo's hero banner uses ({kicker,title,text,cta,action}). */
  A.banner = {
    feed: function (instance, o) {
      o = o || {}; var h = hub(instance), mins = o.minutesBefore || 15;
      return function () {
        var s = h.getSnapshot(), out = [];
        if (s.overlap.highlight) out.push({ kicker: 'همپوشانی لندن + نیویورک', title: 'پرنوسان‌ترین بازهٔ روز فعال است', text: s.overlap.note, cta: 'ورود به آزمایشگاه معاملات', action: o.action || 'lab' });
        s.sessions.forEach(function (x) { if (!x.open && x.msToOpen != null && x.msToOpen <= mins * 60000 && (x.id === 'london' || x.id === 'newyork' || o.all))
          out.push({ kicker: 'یادآور سشن', title: x.name + ' نزدیک باز شدن است', text: 'حدود ' + Math.max(1, Math.round(x.msToOpen / 60000)) + ' دقیقه دیگر. ریسک و حد ضرر را از قبل آماده کنید.', cta: 'آمادگی قبل از سشن', action: o.action || 'lab' }); });
        return out;
      };
    },
    /* Calls cb(bannerDescriptor) when a session is about to open or opens (use for toast / banner insertion). */
    onAlert: function (instance, cb, o) {
      o = o || {}; var h = hub(instance);
      return h.onSessionTransition(function (e) {
        if (e.type === 'approach-open') cb({ kicker: 'یادآور سشن', title: e.name + ' تا ' + e.minutes + ' دقیقهٔ دیگر باز می‌شود', text: 'آمادهٔ ورود شوید.', cta: 'آزمایشگاه معاملات', action: o.action || 'lab', event: e });
        else if (e.type === 'open') cb({ kicker: 'سشن باز شد', title: 'سشن ' + e.name + ' باز شد', text: '', cta: 'آزمایشگاه معاملات', action: o.action || 'lab', event: e });
        else if (e.type === 'overlap-start' && e.snapshot.overlap.highlight) cb({ kicker: 'همپوشانی', title: 'همپوشانی لندن و نیویورک شروع شد', text: e.snapshot.overlap.note, cta: 'آزمایشگاه معاملات', action: o.action || 'lab', event: e });
      });
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* FOXPIPO integration: register with the module loader (no-op when the module runs standalone, e.g. demo.html) */
if (typeof FP !== 'undefined' && FP.mod) FP.mod('session-clock/src/session-adapters.js');
