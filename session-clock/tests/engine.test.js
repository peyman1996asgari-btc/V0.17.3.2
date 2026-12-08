/* Engine tests — run: node tests/engine.test.js  (no dependencies) */
require('../src/session-defaults.js'); require('../src/session-engine.js');
const FS = globalThis.FoxSession; let pass = 0, fail = 0;
function eq(name, got, exp) { const ok = JSON.stringify(got) === JSON.stringify(exp); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got=' + JSON.stringify(got) + ' exp=' + JSON.stringify(exp))); }
const T = s => Date.parse(s);
const E = (cfg) => FS.createEngine(cfg);

// 1) local-hours mode, winter: Frankfurt + London open at 10:00 UTC
let e = E(); eq('winter 10:00Z open', e.getSnapshot(T('2026-12-07T10:00:00Z')).activeIds, ['frankfurt', 'london']);
// 2) London + New York overlap at 16:30Z (Frankfurt closed at 16:00Z)
let s = e.getSnapshot(T('2026-12-07T16:30:00Z')); eq('LON+NYC overlap', s.activeIds, ['london', 'newyork']); eq('overlap highlight', s.overlap.highlight, true); eq('liquidity level 5', s.liquidity.level, 5);
// 3) DST: London 08:00 local = 07:00Z in July, closed at 07:30Z in December
eq('July 07:30Z London open', e.getSnapshot(T('2026-07-07T07:30:00Z')).activeIds.includes('london'), true);
eq('Dec 07:30Z London closed', e.getSnapshot(T('2026-12-07T07:30:00Z')).activeIds.includes('london'), false);
// 4) weekend closed, next open is Sydney Monday
s = e.getSnapshot(T('2026-12-12T12:00:00Z')); eq('weekend closed', s.activeIds, []); eq('weekend next = sydney', s.nextOpen.id, 'sydney');
// 5) Tehran GMT label and dial angle
s = e.getSnapshot(T('2026-12-07T05:24:27Z')); eq('Tehran gmt', s.gmt, 'GMT+3:30'); eq('Tehran clock', s.clock, '08:54:27'); eq('hand angle 08:54:27', +s.handAngle.toFixed(2), +((8 * 3600 + 54 * 60 + 27) / 86400 * 360).toFixed(2));
// 6) reference screenshot (fixed UTC preset): same hours / open list / countdown as the reference app
e = E(); e.updateConfig(FS.presets.utcFixed); s = e.getSnapshot(T('2026-12-07T05:24:27Z'));
const by = id => s.sessions.find(x => x.id === id);
eq('ref: open sessions', s.activeIds, ['sydney', 'tokyo']);
eq('ref: sydney hours (Tehran)', [by('sydney').startLabel, by('sydney').endLabel], ['01:30', '10:30']);
eq('ref: tokyo hours', [by('tokyo').startLabel, by('tokyo').endLabel], ['03:30', '12:30']);
eq('ref: frankfurt hours', [by('frankfurt').startLabel, by('frankfurt').endLabel], ['10:30', '19:30']);
eq('ref: london hours', [by('london').startLabel, by('london').endLabel], ['11:30', '20:30']);
eq('ref: newyork hours', [by('newyork').startLabel, by('newyork').endLabel], ['16:30', '01:30']);
eq('ref: next = frankfurt 01:35:33', [s.nextOpen.id, FS.util.fmtHMS(s.nextOpen.msLeft)], ['frankfurt', '01:35:33']);
eq('ref: sydney closes in 1h35m', FS.util.fmtHM(by('sydney').msToClose), '1س 35د');
eq('ref: tokyo closes in 3h35m', FS.util.fmtHM(by('tokyo').msToClose), '3س 35د');
// 7) rules
e = E({ rules: { enabled: true, allowedSessions: ['london'], avoidFirstMinutes: 15, avoidLastMinutes: 0 } });
eq('rule blocks first 15 min', e.canTradeNow(T('2026-12-07T08:10:00Z')).code, 'avoid-first-minutes');
eq('rule ok after 15 min', e.canTradeNow(T('2026-12-07T08:20:00Z')).ok, true);
eq('rule: NY-only time blocked', e.canTradeNow(T('2026-12-07T20:00:00Z')).code, 'session-not-allowed');
eq('rule: closed market', e.canTradeNow(T('2026-12-12T12:00:00Z')).code, 'market-closed');
// 8) events
e = E(); const ev = []; e.on('*', x => { if (x.type !== 'tick') ev.push(x.type + ':' + x.id + (x.minutes ? ':' + x.minutes : '')); });
for (let t = T('2026-12-07T06:44:00Z'); t <= T('2026-12-07T07:01:00Z'); t += 10000) e.tick(t);
eq('events around Frankfurt open', ev.filter(x => x.includes('frankfurt')), ['approach-open:frankfurt:15', 'approach-open:frankfurt:5', 'open:frankfurt']);
// 9) ticker
e = E(); e.updateConfig(FS.presets.utcFixed); eq('ticker', e.getTicker(T('2026-12-07T05:24:27Z')).text, 'باز: سیدنی · توکیو | همپوشانی: 1س 35د | سیدنی بسته می‌شود: 1س 35د');
// 10) display tz change
e = E({ timezone: 'UTC' }); eq('UTC label', e.getSnapshot(T('2026-12-07T10:00:00Z')).gmt, 'UTC');
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
