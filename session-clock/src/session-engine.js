/* FOXPIPO Session Clock — pure logic engine (no DOM)
   file: src/session-engine.js
   Computes, for any instant: open sessions, overlaps, next open/close, countdowns, angles on the 24h dial,
   liquidity level, personal-rule status, and emits transition events. Works in browser and Node. */
(function (root) {
  'use strict';
  var FS = root.FoxSession;
  var MIN = 60000, DAY = 86400000;

  /* ---------- time-zone helpers (Intl only) ---------- */
  var dtfCache = {};
  function dtf(tz) {
    return dtfCache[tz] || (dtfCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  }
  function parts(ms, tz) {
    var p = dtf(tz).formatToParts(new Date(ms)), o = {};
    for (var i = 0; i < p.length; i++) if (p[i].type !== 'literal') o[p[i].type] = +p[i].value;
    return { y: o.year, mo: o.month, d: o.day, h: o.hour === 24 ? 0 : o.hour, mi: o.minute, s: o.second };
  }
  function offsetMin(tz, ms) {
    var p = parts(ms, tz);
    return Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / MIN);
  }
  function zonedToUtc(y, mo, d, h, mi, tz) {
    var guess = Date.UTC(y, mo - 1, d, h, mi), o1 = offsetMin(tz, guess), u = guess - o1 * MIN, o2 = offsetMin(tz, u);
    if (o2 !== o1) u = guess - o2 * MIN;
    return u;
  }
  function addDays(y, mo, d, k) {
    var t = new Date(Date.UTC(y, mo - 1, d + k));
    return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
  }
  function hm(s) { var a = String(s).split(':'); return (+a[0]) * 60 + (+a[1] || 0); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clockLabel(ms, tz) { var p = parts(ms, tz); return pad(p.h) + ':' + pad(p.mi); }
  function clockLabelSec(ms, tz) { var p = parts(ms, tz); return pad(p.h) + ':' + pad(p.mi) + ':' + pad(p.s); }
  function gmtLabel(tz, ms) {
    if (tz === 'UTC') return 'UTC';
    var o = offsetMin(tz, ms), a = Math.abs(o), h = Math.floor(a / 60), m = a % 60;
    return 'GMT' + (o < 0 ? '-' : '+') + h + (m ? ':' + pad(m) : '');
  }
  function fmtHMS(ms) { ms = Math.max(0, Math.floor(ms / 1000)); return pad(Math.floor(ms / 3600)) + ':' + pad(Math.floor(ms % 3600 / 60)) + ':' + pad(ms % 60); }
  function fmtHM(ms) {
    var m = Math.max(0, Math.floor(ms / MIN)), h = Math.floor(m / 60);
    if (ms < MIN) return Math.max(0, Math.ceil(ms / 1000)) + 'ث';
    return h ? h + 'س ' + (m % 60) + 'د' : (m % 60) + 'د';
  }

  /* ---------- session instances ---------- */
  function instances(s, now, fromDay, toDay, ignoreWd) {
    var loc = parts(now, s.tz), out = [], sm = hm(s.start), em = hm(s.end), dur = ((em - sm) + 1440) % 1440 || 1440;
    for (var k = fromDay; k <= toDay; k++) {
      var dd = addDays(loc.y, loc.mo, loc.d, k), trading = !s.weekdays || s.weekdays.indexOf(dd.wd) >= 0;
      if (!trading && !ignoreWd) continue;
      var st = zonedToUtc(dd.y, dd.mo, dd.d, Math.floor(sm / 60), sm % 60, s.tz);
      out.push({ start: st, end: st + dur * MIN, trading: trading });
    }
    return out;
  }

  /* ---------- config merge ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function applyPartial(cfg, p) {
    if (!p) return cfg;
    Object.keys(p).forEach(function (k) {
      if (k === 'sessions' && Array.isArray(p.sessions)) {
        p.sessions.forEach(function (ps) {
          var cur = cfg.sessions.filter(function (s) { return s.id === ps.id; })[0];
          if (cur) Object.keys(ps).forEach(function (kk) { cur[kk] = ps[kk]; }); else cfg.sessions.push(clone(ps));
        });
      } else if (k === 'rules') { cfg.rules = Object.assign({}, cfg.rules, p.rules); }
      else cfg[k] = p[k];
    });
    return cfg;
  }

  /* ---------- engine ---------- */
  function Engine(userCfg) {
    this.cfg = applyPartial(clone(FS.defaults), userCfg);
    this.version = 0; this._ls = {}; this._prev = null; this._fired = {}; this._timer = null;
    this.nowFn = function () { return Date.now(); };
  }
  var P = Engine.prototype;

  P.updateConfig = function (partial) { applyPartial(this.cfg, partial); this.version++; this._prev = null; return this; };
  P.setTimezone = function (tz) { this.cfg.timezone = tz; this.version++; return this; };
  P.setMarketFocus = function (f) { if (['all', 'gold', 'crypto'].indexOf(f) >= 0) { this.cfg.marketFocus = f; this.version++; } return this; };
  P.setNow = function (msOrFn) { this.nowFn = typeof msOrFn === 'function' ? msOrFn : (msOrFn == null ? function () { return Date.now(); } : function () { return msOrFn; }); return this; };

  P.on = function (type, fn) {
    var L = this._ls; (L[type] = L[type] || []).push(fn);
    return function () { L[type] = (L[type] || []).filter(function (f) { return f !== fn; }); };
  };
  P._emit = function (type, payload) {
    var self = this, call = function (t) { (self._ls[t] || []).slice().forEach(function (f) { try { f(payload); } catch (e) { if (root.console) console.error('[FoxSession]', e); } }); };
    call(type); call('*');
  };

  P.getSnapshot = function (now) {
    now = now == null ? this.nowFn() : now;
    var cfg = this.cfg, tz = cfg.timezone, focus = cfg.marketFocus;
    var dp = parts(now, tz), dayStart = zonedToUtc(dp.y, dp.mo, dp.d, 0, 0, tz), nx = addDays(dp.y, dp.mo, dp.d, 1),
        dayEnd = zonedToUtc(nx.y, nx.mo, nx.d, 0, 0, tz), span = dayEnd - dayStart;
    var ang = function (ms) { return (ms - dayStart) / span * 360; };
    var sessions = [], active = [], allInst = {};

    cfg.sessions.forEach(function (s) {
      if (s.enabled === false) return;
      var trad = instances(s, now, -2, 4, false), sched = instances(s, now, -2, 2, true), cur = null, next = null, i;
      allInst[s.id] = trad;
      for (i = 0; i < trad.length; i++) {
        if (trad[i].start <= now && now < trad[i].end) cur = trad[i];
        else if (trad[i].start > now && !next) next = trad[i];
      }
      var arcs = [];
      sched.forEach(function (x) {
        var a = Math.max(x.start, dayStart), b = Math.min(x.end, dayEnd);
        if (b > a) arcs.push({ a0: ang(a), a1: ang(b), trading: x.trading });
      });
      var ref = cur || next || sched[0];
      var o = { id: s.id, code: s.code, badge: s.badge || (s.code || s.id).charAt(0).toUpperCase(), name: s.name.fa || s.name.en || s.id,
        nameEn: s.name.en || s.id, color: s.color, liquidity: s.liquidity || 1, open: !!cur, state: cur ? 'open' : 'closed',
        startLabel: clockLabel(ref.start, tz), endLabel: clockLabel(ref.end, tz), arcs: arcs,
        behavior: (s.behavior && s.behavior[focus]) || '', msToOpen: null, msToClose: null, progress: 0, elapsedArc: null };
      if (cur) {
        o.msToClose = cur.end - now; o.progress = (now - cur.start) / (cur.end - cur.start); o.startMs = cur.start; o.endMs = cur.end;
        o.elapsedArc = { a0: ang(Math.max(cur.start, dayStart)), a1: ang(Math.min(now, dayEnd)) };
        active.push(o);
      } else if (next) { o.msToOpen = next.start - now; o.startMs = next.start; o.endMs = next.end; }
      sessions.push(o);
    });

    /* overlap segments on the displayed day (sweep over boundaries) */
    var pts = [dayStart, dayEnd];
    Object.keys(allInst).forEach(function (id) { allInst[id].forEach(function (x) { [x.start, x.end].forEach(function (t) { if (t > dayStart && t < dayEnd) pts.push(t); }); }); });
    pts.sort(function (a, b) { return a - b; });
    var segs = [];
    for (var q = 0; q < pts.length - 1; q++) {
      if (pts[q + 1] <= pts[q]) continue;
      var mid = (pts[q] + pts[q + 1]) / 2, ids = [];
      Object.keys(allInst).forEach(function (id) { if (allInst[id].some(function (x) { return x.start <= mid && mid < x.end; })) ids.push(id); });
      if (ids.length >= 2) {
        var key = ids.slice().sort().join('+'), last = segs[segs.length - 1];
        if (last && last.key === key && Math.abs(last.end - pts[q]) < 1) { last.end = pts[q + 1]; last.a1 = ang(pts[q + 1]); }
        else segs.push({ key: key, ids: ids, start: pts[q], end: pts[q + 1], a0: ang(pts[q]), a1: ang(pts[q + 1]) });
      }
    }

    /* active overlap now */
    var activeIds = active.map(function (a) { return a.id; }), overlap = { active: false, ids: [], names: '', msToEnd: null, highlight: false, note: '' };
    if (active.length >= 2) {
      var okey = activeIds.slice().sort().join('+'), ov = cfg.overlapNotes || {};
      overlap = { active: true, ids: activeIds.slice(), names: active.map(function (a) { return a.name; }).join(' + '),
        msToEnd: Math.min.apply(null, active.map(function (a) { return a.msToClose; })),
        highlight: activeIds.indexOf('london') >= 0 && activeIds.indexOf('newyork') >= 0,
        note: ((ov['london+newyork'] && activeIds.indexOf('london') >= 0 && activeIds.indexOf('newyork') >= 0 ? ov['london+newyork'] : (ov[okey] || ov['default'] || {}))[focus]) || '' };
    }

    /* next event */
    var next = null, nextOpen = null;
    sessions.forEach(function (s) {
      var ev = s.open ? { type: 'close', id: s.id, name: s.name, msLeft: s.msToClose, at: s.endMs } : (s.msToOpen != null ? { type: 'open', id: s.id, name: s.name, msLeft: s.msToOpen, at: s.startMs } : null);
      if (ev && (!next || ev.msLeft < next.msLeft)) next = ev;
      if (!s.open && s.msToOpen != null && (!nextOpen || s.msToOpen < nextOpen.msLeft)) nextOpen = { id: s.id, name: s.name, msLeft: s.msToOpen, at: s.startMs };
    });

    /* liquidity 0..5 */
    var liq = 0;
    if (active.length) { liq = Math.max.apply(null, active.map(function (a) { return a.liquidity; })); if (active.length > 1) liq = Math.min(5, liq + 1); }
    var snap = { now: now, tz: tz, gmt: gmtLabel(tz, now), clock: clockLabelSec(now, tz), focus: focus, dayStart: dayStart, dayEnd: dayEnd,
      handAngle: ang(now), sessions: sessions, activeIds: activeIds, openCount: active.length,
      overlap: overlap, overlapSegments: segs, next: next, nextOpen: nextOpen,
      liquidity: { level: liq, label: cfg.liquidityLabels[liq] }, marketOpen: active.length > 0, configVersion: this.version };
    snap.rule = this._rule(snap);
    return snap;
  };

  /* ---------- personal rules ---------- */
  P._rule = function (snap) {
    var r = this.cfg.rules || {};
    if (!r.enabled) return { enabled: false, ok: true, code: 'rules-off', reason: 'قانون سشن فعال نیست', sessionIds: snap.activeIds.slice() };
    if (!snap.marketOpen) return { enabled: true, ok: false, code: 'market-closed', reason: 'هیچ سشنی باز نیست', sessionIds: [], msUntilOk: snap.nextOpen ? snap.nextOpen.msLeft : null };
    var allowed = r.allowedSessions && r.allowedSessions.length ? r.allowedSessions : null,
        cand = snap.sessions.filter(function (s) { return s.open && (!allowed || allowed.indexOf(s.id) >= 0); });
    if (!cand.length) {
      var nx = snap.sessions.filter(function (s) { return !s.open && allowed.indexOf(s.id) >= 0 && s.msToOpen != null; }).sort(function (a, b) { return a.msToOpen - b.msToOpen; })[0];
      return { enabled: true, ok: false, code: 'session-not-allowed', reason: 'سشن فعال جزو سشن‌های مجاز شما نیست', sessionIds: [], msUntilOk: nx ? nx.msToOpen : null };
    }
    var fm = (r.avoidFirstMinutes || 0) * MIN, lm = (r.avoidLastMinutes || 0) * MIN;
    var good = cand.filter(function (s) { return (snap.now - s.startMs) >= fm && s.msToClose > lm; });
    if (!good.length) {
      var s0 = cand[0], early = (snap.now - s0.startMs) < fm;
      return { enabled: true, ok: false, code: early ? 'avoid-first-minutes' : 'avoid-last-minutes',
        reason: early ? 'دقایق ابتدایی سشن ' + s0.name + ' (طبق قانون شما)' : 'دقایق پایانی سشن ' + s0.name + ' (طبق قانون شما)',
        sessionIds: cand.map(function (s) { return s.id; }), msUntilOk: early ? fm - (snap.now - s0.startMs) : s0.msToClose };
    }
    return { enabled: true, ok: true, code: 'ok', reason: 'طبق قانون شما مجاز است', sessionIds: good.map(function (s) { return s.id; }) };
  };
  P.canTradeNow = function (now) { var r = this.getSnapshot(now).rule; return { ok: r.ok, code: r.code, reason: r.reason, sessionIds: r.sessionIds, msUntilOk: r.msUntilOk == null ? null : r.msUntilOk }; };
  P.getSessionRuleStatus = function (now) { var s = this.getSnapshot(now); return Object.assign({ rules: clone(this.cfg.rules) }, s.rule, { activeIds: s.activeIds, liquidity: s.liquidity }); };

  /* ---------- ticker text ---------- */
  P.getTicker = function (snapOrNow) {
    var s = (snapOrNow && typeof snapOrNow === 'object') ? snapOrNow : this.getSnapshot(snapOrNow), parts = [], text;
    var names = s.sessions.filter(function (x) { return x.open; }).map(function (x) { return x.name; });
    parts.push({ key: 'open', label: names.length ? 'باز' : 'بازار', value: names.length ? names.join(' · ') : 'بسته' });
    if (s.overlap.active) parts.push({ key: 'overlap', label: 'همپوشانی', value: fmtHM(s.overlap.msToEnd) });
    if (s.next) parts.push({ key: 'next', label: s.next.name + (s.next.type === 'open' ? ' باز می‌شود' : ' بسته می‌شود'), value: fmtHM(s.next.msLeft) });
    text = parts.map(function (p) { return p.label + ': ' + p.value; }).join(' | ');
    return { text: text, parts: parts, activeIds: s.activeIds, overlap: s.overlap.active, next: s.next, liquidity: s.liquidity, snapshot: s };
  };

  /* ---------- transitions ---------- */
  P.tick = function (now) {
    var snap = this.getSnapshot(now), prev = this._prev, self = this;
    if (prev) {
      snap.activeIds.forEach(function (id) { if (prev.activeIds.indexOf(id) < 0) self._emit('open', { type: 'open', id: id, name: nameOf(snap, id), snapshot: snap }); });
      prev.activeIds.forEach(function (id) { if (snap.activeIds.indexOf(id) < 0) self._emit('close', { type: 'close', id: id, name: nameOf(snap, id), snapshot: snap }); });
      if (snap.overlap.active && !prev.overlap.active) self._emit('overlap-start', { type: 'overlap-start', ids: snap.overlap.ids, snapshot: snap });
      if (!snap.overlap.active && prev.overlap.active) self._emit('overlap-end', { type: 'overlap-end', ids: prev.overlap.ids, snapshot: snap });
    }
    snap.sessions.forEach(function (s) {
      var isOpen = s.open, left = isOpen ? s.msToClose : s.msToOpen, base = (isOpen ? 'close|' : 'open|') + s.id + '|' + (s.startMs || 0) + '|' + (s.endMs || 0);
      if (left == null) return;
      var sat = (self.cfg.warnMinutes || []).filter(function (w) { return left <= w * MIN && !self._fired[base + '|' + w]; });
      sat.forEach(function (w) { self._fired[base + '|' + w] = 1; });
      if (sat.length && prev) { var m = Math.min.apply(null, sat); self._emit(isOpen ? 'approach-close' : 'approach-open', { type: isOpen ? 'approach-close' : 'approach-open', id: s.id, name: s.name, minutes: m, msLeft: left, snapshot: snap }); }
    });
    var keys = Object.keys(this._fired); if (keys.length > 300) keys.slice(0, 150).forEach(function (k) { delete self._fired[k]; });
    this._prev = snap; this._emit('tick', snap);
    return snap;
  };
  function nameOf(snap, id) { var s = snap.sessions.filter(function (x) { return x.id === id; })[0]; return s ? s.name : id; }
  P.start = function (ms) { var self = this; this.stop(); this.tick(); this._timer = setInterval(function () { self.tick(); }, ms || 1000); return this; };
  P.stop = function () { if (this._timer) { clearInterval(this._timer); this._timer = null; } return this; };

  FS.createEngine = function (cfg) { return new Engine(cfg); };
  FS.util = { parts: parts, offsetMin: offsetMin, zonedToUtc: zonedToUtc, clockLabel: clockLabel, clockLabelSec: clockLabelSec, gmtLabel: gmtLabel, fmtHMS: fmtHMS, fmtHM: fmtHM };
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* FOXPIPO integration: register with the module loader (no-op when the module runs standalone, e.g. demo.html) */
if (typeof FP !== 'undefined' && FP.mod) FP.mod('session-clock/src/session-engine.js');
