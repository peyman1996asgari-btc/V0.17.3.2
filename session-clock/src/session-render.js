/* FOXPIPO Session Clock — visual renderer (SVG dial + cards + timeline + controls)
   file: src/session-render.js   Depends only on session-defaults.js + session-engine.js. Styles: src/session-clock.css
   Persian names are NEVER drawn on the arcs: arcs carry one-letter badges, names live in horizontal cards / legend. */
(function (root) {
  'use strict';
  var FS = root.FoxSession, NS = 'http://www.w3.org/2000/svg', U = FS.util, C = 180;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function polar(r, deg) { var a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; }
  function arc(r, a0, a1) {
    var p0 = polar(r, a0), p1 = polar(r, a1);
    return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2);
  }
  var RINGS = [138, 121, 104, 87, 70], OV_R = 57, SW = 11;

  FS.mount = function (container, opts) {
    if (typeof container === 'string') container = document.querySelector(container);
    if (!container) throw new Error('FoxSession.mount: container not found');
    opts = Object.assign({ view: 'clock', cards: true, controls: true, rules: true, glass: false, tickMs: 1000, config: null, engine: null }, opts || {});
    var engine = opts.engine || FS.createEngine(opts.config);
    if (opts.now) engine.setNow(opts.now);
    if (opts.timezone) engine.setTimezone(opts.timezone);
    if (opts.marketFocus) engine.setMarketFocus(opts.marketFocus);

    var persist = engine.cfg.persist !== false && opts.persist !== false, KEY = engine.cfg.storageKey, view = opts.view, openCards = {}, destroyed = false;
    function loadPrefs() { try { var p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p) { if (p.timezone && !opts.timezone) engine.setTimezone(p.timezone); if (p.marketFocus && !opts.marketFocus) engine.setMarketFocus(p.marketFocus); if (p.rules) engine.updateConfig({ rules: p.rules }); if (p.view && !opts.view_) view = p.view; } } catch (e) {} }
    function savePrefs() { if (!persist) return; try { localStorage.setItem(KEY, JSON.stringify({ timezone: engine.cfg.timezone, marketFocus: engine.cfg.marketFocus, rules: engine.cfg.rules, view: view })); } catch (e) {} }
    if (persist) loadPrefs();

    /* ---------- skeleton ---------- */
    var root_ = document.createElement('div');
    root_.className = 'fsc' + (opts.glass ? ' fsc-glass' : ''); root_.setAttribute('dir', 'rtl');
    root_.innerHTML =
      '<div class="fsc-head"><h2 class="fsc-title" data-r="title"></h2><p class="fsc-sub" data-r="sub"></p></div>' +
      '<div class="fsc-seg fsc-tabs" role="tablist"><button data-view="clock" role="tab">ساعت</button><button data-view="timeline" role="tab">خط زمانی</button></div>' +
      '<div class="fsc-stage"><div class="fsc-clockwrap" data-r="clockwrap"><svg class="fsc-svg" viewBox="0 0 360 360" role="img" aria-label="ساعت ۲۴ ساعتهٔ سشن‌های معاملاتی"></svg>' +
        '<div class="fsc-center" aria-live="off"><div class="fsc-c-label" data-r="clabel"></div><div class="fsc-c-time fsc-num" data-r="ctime">--:--:--</div><div class="fsc-liq" data-r="liq"></div><div class="fsc-c-liql" data-r="liql"></div></div></div>' +
        '<div class="fsc-tlwrap" data-r="tlwrap"></div></div>' +
      '<div class="fsc-tzrow"><span class="fsc-num fsc-now" data-r="now">--:--:--</span><span class="fsc-gmt" data-r="gmt"></span>' +
        (opts.controls ? '<select class="fsc-select" data-r="tz" aria-label="منطقهٔ زمانی"></select>' : '') + '</div>' +
      (opts.controls ? '<div class="fsc-seg fsc-focus" role="group" aria-label="نمای بازار"><button data-focus="all">همهٔ بازارها</button><button data-focus="gold">طلا XAU/USD</button><button data-focus="crypto">کریپتو</button></div>' : '') +
      '<div class="fsc-ovnote" data-r="ovnote" hidden></div>' +
      (opts.cards ? '<div class="fsc-cards" data-r="cards"></div>' : '') +
      (opts.rules ? '<div class="fsc-rules" data-r="rules"></div>' : '') +
      '<p class="fsc-note">ساعت‌ها بر اساس ساعات جلسهٔ فارکس‌اند (نه ساعات بورس) و توضیحات رفتاری کلی‌اند؛ توصیهٔ معاملاتی نیستند.</p>';
    container.appendChild(root_);
    var R = {}; [].forEach.call(root_.querySelectorAll('[data-r]'), function (n) { R[n.getAttribute('data-r')] = n; });
    var svgEl = root_.querySelector('.fsc-svg'), G = {}, builtKey = '', cardRefs = {}, tlNow = null, tlRefs = null;

    /* ---------- dial (static parts) ---------- */
    function buildDial(snap) {
      svgEl.innerHTML = ''; G = {};
      var defs = svg('defs', {}, svgEl);
      var f = svg('filter', { id: 'fscg', x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
      svg('feGaussianBlur', { stdDeviation: '2.2', result: 'b' }, f); var m = svg('feMerge', {}, f); svg('feMergeNode', { 'in': 'b' }, m); svg('feMergeNode', { 'in': 'SourceGraphic' }, m);
      svg('circle', { cx: C, cy: C, r: 150, 'class': 'fsc-face' }, svgEl);
      svg('circle', { cx: C, cy: C, r: 150, 'class': 'fsc-rim' }, svgEl);
      for (var h = 0; h < 24; h++) {                           // hour ticks + hour numbers (no minute ticks)
        var major = h % 6 === 0, p0 = polar(major ? 143 : 146, h * 15), p1 = polar(150, h * 15);
        svg('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], 'class': 'fsc-tick' + (major ? ' major' : '') }, svgEl);
        var pt = polar(164, h * 15), t = svg('text', { x: pt[0], y: pt[1], 'class': 'fsc-hnum' + (major ? ' major' : ''), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svgEl);
        t.textContent = h === 0 ? '24' : (h < 10 ? '0' + h : '' + h);
      }
      G.rings = []; G.badges = [];
      snap.sessions.forEach(function (s, i) {
        var r = RINGS[i] || (RINGS[RINGS.length - 1] - (i - RINGS.length + 1) * 17), g = svg('g', { 'class': 'fsc-ring', 'data-id': s.id }, svgEl);
        svg('circle', { cx: C, cy: C, r: r, 'class': 'fsc-track', 'stroke-width': SW }, g);
        s.arcs.forEach(function (a) { svg('path', { d: arc(r, a.a0, Math.max(a.a1, a.a0 + .3)), stroke: s.color, 'stroke-width': SW, 'class': 'fsc-arc' + (a.trading ? '' : ' off'), 'stroke-linecap': 'round', fill: 'none' }, g); });
        var hl = svg('path', { d: '', stroke: s.color, 'stroke-width': SW, 'class': 'fsc-arc hl', 'stroke-linecap': 'round', fill: 'none', filter: 'url(#fscg)' }, g);
        var bg = svg('g', {}, g), first = s.arcs[0];
        s.arcs.forEach(function (a) { var pp = polar(r, a.a0), b = svg('g', { transform: 'translate(' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1) + ')', 'class': 'fsc-bdg' + (a.trading ? '' : ' off') }, bg);
          svg('circle', { r: 6.6, fill: s.color }, b); var tt = svg('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'class': 'fsc-bdgt' }, b); tt.textContent = s.badge; });
        G.rings.push({ id: s.id, r: r, hl: hl, g: g });
      });
      G.ov = svg('g', { 'class': 'fsc-ovring' }, svgEl);
      svg('circle', { cx: C, cy: C, r: OV_R, 'class': 'fsc-track', 'stroke-width': 6 }, G.ov);
      snap.overlapSegments.forEach(function (sg) { svg('path', { d: arc(OV_R, sg.a0, Math.max(sg.a1, sg.a0 + .3)), 'class': 'fsc-ovarc', 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none', filter: 'url(#fscg)', 'data-key': sg.key }, G.ov); });
      G.needle = svg('g', { 'class': 'fsc-needle' }, svgEl);
      var n0 = polar(54, 0), n1 = polar(152, 0);
      svg('line', { x1: n0[0], y1: n0[1], x2: n1[0], y2: n1[1], 'class': 'fsc-hand' }, G.needle); svg('circle', { cx: n1[0], cy: n1[1] + 0, r: 3.4, 'class': 'fsc-handdot' }, G.needle);
      svg('circle', { cx: C, cy: C, r: 52, 'class': 'fsc-hub' }, svgEl);
    }

    /* ---------- timeline view (horizontal 24h lanes, time runs left -> right) ---------- */
    function buildTimeline(snap) {
      var W = 360, L = 14, Rr = 74, X0 = L, X1 = W - Rr, lane = 26, top = 18, H = top + snap.sessions.length * lane + 14, ns = [];
      var x = function (a) { return X0 + a / 360 * (X1 - X0); };
      R.tlwrap.innerHTML = ''; var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'fsc-tl', role: 'img', 'aria-label': 'خط زمانی ۲۴ ساعته' }); R.tlwrap.appendChild(s);
      for (var h = 0; h <= 24; h += 3) { var xx = x(h * 15); svg('line', { x1: xx, y1: top - 4, x2: xx, y2: H - 10, 'class': 'fsc-tlgrid' }, s); var t = svg('text', { x: xx, y: 10, 'text-anchor': 'middle', 'class': 'fsc-hnum' }, s); t.textContent = h < 10 ? '0' + h : '' + h; }
      snap.overlapSegments.forEach(function (sg) { svg('rect', { x: x(sg.a0), y: top - 2, width: Math.max(2, x(sg.a1) - x(sg.a0)), height: snap.sessions.length * lane, 'class': 'fsc-tlov' }, s); });  /* overlap bands */
      snap.sessions.forEach(function (se, i) {
        var y = top + i * lane + 4;
        se.arcs.forEach(function (a) { svg('rect', { x: x(a.a0), y: y, width: Math.max(3, x(a.a1) - x(a.a0)), height: 14, rx: 7, fill: se.color, 'class': 'fsc-tlbar' + (a.trading ? '' : ' off') }, s); });
        var lb = svg('text', { x: W - 4, y: y + 8, 'text-anchor': 'end', 'dominant-baseline': 'central', 'class': 'fsc-tllbl' }, s); lb.textContent = se.name;
      });
      tlNow = svg('line', { x1: 0, y1: top - 6, x2: 0, y2: H - 8, 'class': 'fsc-tlnow' }, s); tlRefs = { x: x };
    }

    /* ---------- cards ---------- */
    function buildCards(snap) {
      if (!R.cards) return; cardRefs = {};
      R.cards.innerHTML = snap.sessions.map(function (s) {
        return '<article class="fsc-card" data-id="' + esc(s.id) + '" style="--c:' + esc(s.color) + '"><header class="fsc-card-h" role="button" tabindex="0" aria-expanded="false">' +
          '<span class="fsc-badge">' + esc(s.badge) + '</span><div class="fsc-cn"><b>' + esc(s.name) + '</b><small class="fsc-num" dir="ltr">' + s.startLabel + ' – ' + s.endLabel + '</small></div>' +
          '<span class="fsc-state"><i></i><em></em></span><svg class="fsc-chev" viewBox="0 0 24 24" width="18" height="18"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></header>' +
          '<div class="fsc-cd"></div><div class="fsc-bar"><i></i></div><div class="fsc-more" hidden><div class="fsc-liqrow"></div><p class="fsc-beh"></p></div></article>';
      }).join('');
      [].forEach.call(R.cards.querySelectorAll('.fsc-card'), function (c) {
        var id = c.getAttribute('data-id');
        cardRefs[id] = { el: c, em: c.querySelector('.fsc-state em'), cd: c.querySelector('.fsc-cd'), bar: c.querySelector('.fsc-bar i'), more: c.querySelector('.fsc-more'), beh: c.querySelector('.fsc-beh'), liq: c.querySelector('.fsc-liqrow'), head: c.querySelector('.fsc-card-h'), hours: c.querySelector('.fsc-cn small') };
        if (openCards[id]) { cardRefs[id].more.hidden = false; cardRefs[id].head.setAttribute('aria-expanded', 'true'); c.classList.add('x'); }
      });
    }
    function liqBars(level) { var o = ''; for (var i = 1; i <= 5; i++) o += '<i class="' + (i <= level ? 'on' : '') + '"></i>'; return o; }

    /* ---------- rules panel ---------- */
    function buildRules(snap) {
      if (!R.rules) return; var r = engine.cfg.rules, allowed = r.allowedSessions || [];
      R.rules.innerHTML = '<div class="fsc-rules-h"><b>قانون سشن من</b><label class="fsc-sw"><input type="checkbox" data-rule="enabled"' + (r.enabled ? ' checked' : '') + '><span></span></label></div>' +
        '<div class="fsc-rules-b"' + (r.enabled ? '' : ' hidden') + '><div class="fsc-chips">' + snap.sessions.map(function (s) { return '<button data-allow="' + esc(s.id) + '" class="' + (allowed.indexOf(s.id) >= 0 ? 'on' : '') + '" style="--c:' + esc(s.color) + '">' + esc(s.name) + '</button>'; }).join('') + '</div>' +
        '<label class="fsc-fld">پرهیز از دقایق اول سشن<select data-rule="avoidFirstMinutes">' + [0, 5, 15, 30, 60].map(function (m) { return '<option value="' + m + '"' + (+r.avoidFirstMinutes === m ? ' selected' : '') + '>' + (m ? m + ' دقیقه' : 'خاموش') + '</option>'; }).join('') + '</select></label>' +
        '<label class="fsc-fld">پرهیز از دقایق آخر سشن<select data-rule="avoidLastMinutes">' + [0, 5, 15, 30].map(function (m) { return '<option value="' + m + '"' + (+r.avoidLastMinutes === m ? ' selected' : '') + '>' + (m ? m + ' دقیقه' : 'خاموش') + '</option>'; }).join('') + '</select></label>' +
        '<p class="fsc-hint">اگر هیچ سشنی انتخاب نشود، همهٔ سشن‌ها مجازند.</p></div><div class="fsc-rule-status" data-r="rstatus"></div>';
      R.rstatus = R.rules.querySelector('[data-r=rstatus]');
    }

    /* ---------- tz select ---------- */
    if (R.tz) { R.tz.innerHTML = engine.cfg.zones.map(function (z) { return '<option value="' + esc(z.tz) + '">' + esc(z.label) + '</option>'; }).join(''); }

    /* ---------- per-tick paint ---------- */
    var lastTicker = '', tickerCbs = [], transCbs = [];
    function fmt(ms) { return U.fmtHM(ms); }
    function paint(snap) {
      var key = snap.tz + '|' + snap.dayStart + '|' + snap.configVersion + '|' + snap.sessions.length + '|' + snap.focus;
      if (key !== builtKey) { builtKey = key; buildDial(snap); buildTimeline(snap); buildCards(snap); buildRules(snap); syncControls(); }
      root_.classList.toggle('fsc-tl-on', view === 'timeline');
      [].forEach.call(root_.querySelectorAll('[data-view]'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); b.setAttribute('aria-selected', b.getAttribute('data-view') === view); });
      // header
      var open = snap.sessions.filter(function (s) { return s.open; });
      R.title.textContent = open.length ? 'جلسه‌های باز: ' + open.length + ' · ' + open.map(function (s) { return s.name; }).join('، ') : 'بازار بسته است';
      var ne = snap.nextOpen || snap.next;   // same wording as the reference app: "next: X opens in ..."
      R.sub.textContent = ne ? 'بعدی: ' + ne.name + ' ' + fmt(ne.msLeft) + (ne.type === 'close' ? ' دیگر بسته می‌شود' : ' دیگر باز می‌شود') : '';
      // needle + highlights
      if (G.needle) G.needle.setAttribute('transform', 'rotate(' + snap.handAngle.toFixed(3) + ' ' + C + ' ' + C + ')');
      snap.sessions.forEach(function (s, i) { var rg = G.rings && G.rings[i]; if (!rg) return; rg.g.classList.toggle('open', s.open);
        rg.hl.setAttribute('d', s.open && s.elapsedArc && s.elapsedArc.a1 > s.elapsedArc.a0 ? arc(rg.r, s.elapsedArc.a0, s.elapsedArc.a1) : ''); });
      if (G.ov) G.ov.classList.toggle('active', snap.overlap.active); root_.classList.toggle('fsc-ovhot', !!snap.overlap.highlight);
      // center
      var ev = snap.nextOpen ? { name: snap.nextOpen.name, type: 'open', msLeft: snap.nextOpen.msLeft } : snap.next, hot = snap.overlap.highlight;
      R.clabel.textContent = hot ? 'همپوشانی لندن + نیویورک' : (ev ? ev.name + (ev.type === 'open' ? ' باز می‌شود' : ' بسته می‌شود') : '—');
      R.ctime.textContent = hot ? U.fmtHMS(snap.overlap.msToEnd) : (ev ? U.fmtHMS(ev.msLeft) : '--:--:--');
      R.liq.innerHTML = liqBars(snap.liquidity.level); R.liql.textContent = 'نقدشوندگی: ' + snap.liquidity.label;
      R.clockwrap.className = 'fsc-clockwrap' + (hot ? ' ov' : '') + (snap.marketOpen ? ' live' : '');
      // overlap note
      if (snap.overlap.active && snap.overlap.note) { R.ovnote.hidden = false; R.ovnote.innerHTML = '<b>همپوشانی ' + esc(snap.overlap.names) + '</b><span>' + esc(snap.overlap.note) + '</span>'; } else R.ovnote.hidden = true;
      // clock row
      R.now.textContent = snap.clock; R.gmt.textContent = snap.gmt;
      // timeline now
      if (tlNow && tlRefs) { var tx = tlRefs.x(snap.handAngle); tlNow.setAttribute('x1', tx); tlNow.setAttribute('x2', tx); }
      // cards
      snap.sessions.forEach(function (s) { var c = cardRefs[s.id]; if (!c) return;
        c.el.classList.toggle('open', s.open); c.em.textContent = s.open ? 'باز' : 'بسته';
        c.cd.textContent = s.open ? 'بسته می‌شود در ' + fmt(s.msToClose) : (s.msToOpen != null ? 'باز می‌شود در ' + fmt(s.msToOpen) : '—');
        c.bar.style.width = (s.open ? Math.round(s.progress * 1000) / 10 : 0) + '%';
        c.hours.textContent = s.startLabel + ' – ' + s.endLabel;
        c.liq.innerHTML = '<span>نقدشوندگی</span><div class="fsc-liq sm">' + liqBars(s.liquidity) + '</div>'; c.beh.textContent = s.behavior; });
      // rules
      if (R.rstatus) { var ru = snap.rule; R.rstatus.className = 'fsc-rule-status ' + (!ru.enabled ? 'off' : (ru.ok ? 'ok' : 'no'));
        R.rstatus.textContent = !ru.enabled ? 'قانون سشن خاموش است' : (ru.ok ? '✓ ' + ru.reason : '⛔ ' + ru.reason + (ru.msUntilOk ? ' — ' + fmt(ru.msUntilOk) + ' دیگر' : '')); }
    }
    function syncControls() {
      if (R.tz) R.tz.value = engine.cfg.timezone;
      [].forEach.call(root_.querySelectorAll('[data-focus]'), function (b) { b.classList.toggle('on', b.getAttribute('data-focus') === engine.cfg.marketFocus); });
    }

    /* ---------- events ---------- */
    root_.addEventListener('click', function (e) {
      var t = e.target.closest('[data-view],[data-focus],[data-allow],.fsc-card-h'); if (!t) return;
      if (t.hasAttribute('data-view')) { view = t.getAttribute('data-view'); savePrefs(); refresh(); }
      else if (t.hasAttribute('data-focus')) { inst.setMarketFocus(t.getAttribute('data-focus')); }
      else if (t.hasAttribute('data-allow')) { var id = t.getAttribute('data-allow'), a = (engine.cfg.rules.allowedSessions || []).slice(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); inst.setRules({ allowedSessions: a }); }
      else { var card = t.closest('.fsc-card'), id2 = card.getAttribute('data-id'), c = cardRefs[id2]; openCards[id2] = c.more.hidden; c.more.hidden = !c.more.hidden; card.classList.toggle('x', !c.more.hidden); t.setAttribute('aria-expanded', String(!c.more.hidden)); }
    });
    root_.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('fsc-card-h')) { e.preventDefault(); e.target.click(); } });
    root_.addEventListener('change', function (e) {
      var t = e.target;
      if (t === R.tz) inst.setTimezone(t.value);
      else if (t.getAttribute('data-rule')) { var k = t.getAttribute('data-rule'), p = {}; p[k] = t.type === 'checkbox' ? t.checked : +t.value; inst.setRules(p); }
    });

    function refresh() { var s = engine.getSnapshot(); paint(s); return s; }
    var offTick = engine.on('tick', function (snap) {
      if (destroyed) return; paint(snap);
      if (tickerCbs.length) { var tk = engine.getTicker(snap); tickerCbs.forEach(function (f) { try { f(tk); } catch (er) {} }); }
    });
    var offTr = engine.on('*', function (ev) { if (ev.type !== 'tick') transCbs.forEach(function (f) { try { f(ev); } catch (er) {} }); });
    engine.start(opts.tickMs);

    /* ---------- public instance ---------- */
    var inst = {
      engine: engine, element: root_,
      getSnapshot: function (now) { return engine.getSnapshot(now); },
      getTicker: function (now) { return engine.getTicker(now); },
      setTimezone: function (tz) { engine.setTimezone(tz); savePrefs(); refresh(); return inst; },
      setMarketFocus: function (f) { engine.setMarketFocus(f); savePrefs(); refresh(); return inst; },
      updateConfig: function (p) { engine.updateConfig(p); savePrefs(); refresh(); return inst; },
      setRules: function (p) { engine.updateConfig({ rules: p }); savePrefs(); builtKey = ''; refresh(); return inst; },
      setView: function (v) { view = v === 'timeline' ? 'timeline' : 'clock'; savePrefs(); refresh(); return inst; },
      setNow: function (msOrFn) { engine.setNow(msOrFn); engine._prev = null; builtKey = ''; refresh(); return inst; },
      canTradeNow: function (now) { return engine.canTradeNow(now); },
      getSessionRuleStatus: function (now) { return engine.getSessionRuleStatus(now); },
      on: function (type, fn) { return engine.on(type, fn); },
      onTickerUpdate: function (fn) { tickerCbs.push(fn); try { fn(engine.getTicker()); } catch (er) {} return function () { tickerCbs = tickerCbs.filter(function (f) { return f !== fn; }); }; },
      onSessionTransition: function (fn) { transCbs.push(fn); return function () { transCbs = transCbs.filter(function (f) { return f !== fn; }); }; },
      unmount: function () { if (destroyed) return; destroyed = true; engine.stop(); offTick(); offTr(); if (root_.parentNode) root_.parentNode.removeChild(root_); },
      destroy: function () { inst.unmount(); }
    };
    refresh(); return inst;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* FOXPIPO integration: register with the module loader (no-op when the module runs standalone, e.g. demo.html) */
if (typeof FP !== 'undefined' && FP.mod) FP.mod('session-clock/src/session-render.js');
