/* FOXPIPO v0.17.3.2 — trading-session alerts (New York high-volume warning)
   file: js/ui/session-alerts.js    texts + switches: config/sessions.config.js -> nyWarning
   FP.sessionAlerts.current(snapshot) -> {kind:'before'|'open', text, session} or null.  Pure logic, no DOM. */
FP.sessionAlerts={
  current(snap){
    const C=FP.config.sessions&&FP.config.sessions.nyWarning;if(!C||!C.enabled||!snap)return null;
    const s=snap.sessions.find(x=>x.id===C.sessionId);if(!s)return null;
    const L=(typeof lang==='string'&&C.textOpen[lang])?lang:'fa';
    if(!s.open&&s.msToOpen!=null&&s.msToOpen<=C.minutesBefore*60000)return{kind:'before',text:C.textBefore[L]||C.textBefore.fa,session:s};
    if(s.open&&(snap.now-s.startMs)<=C.minutesAfterOpen*60000)return{kind:'open',text:C.textOpen[L]||C.textOpen.fa,session:s};
    return null;
  }
};

FP.mod('js/ui/session-alerts.js');
