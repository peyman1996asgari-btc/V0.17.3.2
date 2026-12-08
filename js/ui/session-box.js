/* FOXPIPO v0.17.3.2 — session card on the home page (under the live price bar)
   file: js/ui/session-box.js   styles: css/session-box.css   markup: <div id="sessionBox"> in index.html   settings: config/sessions.config.js
   Shows: the clock in the chosen time zone, which sessions are open (S T F L N dots), market status + liquidity, and the countdown to the New York
   open (or to its close while it is open). During the New York window the high-volume warning appears inside the card too.
   One shared engine (FP.session.engine) feeds this card AND the Sessions page, so the time zone you pick there is used here. Tap the card = open Sessions. */
const SBX=(function(){
  let eng=null,built='',fmts={},lastWarn='';
  const $$=id=>document.getElementById(id);
  function sname(s){return lang==='en'?s.nameEn:(lang==='ar'&&FP.config.sessions.names.ar[s.id])||s.name}
  function clock(ms,tz){const f=fmts[tz]||(fmts[tz]=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));return f.format(new Date(ms))}
  function cd(ms){ms=Math.max(0,Math.floor(ms/1000));const d=Math.floor(ms/86400),h=Math.floor(ms%86400/3600),m=Math.floor(ms%3600/60),s=ms%60,p=n=>String(n).padStart(2,'0');return(d?d+(lang==='en'?'d ':lang==='ar'?'ي ':'ر '):'')+p(h)+':'+p(m)+':'+p(s)}
  function tzLabel(tz){return tz==='Asia/Tehran'?t('sb_tz_tehran'):tz.replace('_',' ').split('/').pop()}
  function build(snap){
    const box=$$('sessionBox');if(!box)return;
    const key=lang+'|'+snap.sessions.map(s=>s.id).join();if(key===built)return;built=key;
    box.setAttribute('aria-label',t('sb_title'));
    box.innerHTML=`<div class="sb-top"><div class="sb-clock"><b id="sbTime" class="sb-num">--:--:--</b><small id="sbTz"></small></div>
      <div class="sb-status"><span id="sbState" class="sb-state"></span><small id="sbLiq"></small></div></div>
      <div class="sb-chips" id="sbChips">${snap.sessions.map(s=>`<i class="sb-chip" data-id="${s.id}" style="--c:${s.color}" title="${esc(sname(s))}"><u>${esc(s.badge)}</u><em>${esc(sname(s))}</em></i>`).join('')}</div>
      <div class="sb-cd"><span id="sbCdLab"></span><b id="sbCd" class="sb-num">--:--:--</b></div>
      <div class="sb-warn" id="sbWarn" role="alert" hidden></div>`;
  }
  function paint(snap){
    const box=$$('sessionBox');if(!box||box.hidden)return;build(snap);
    $$('sbTime').textContent=clock(snap.now,snap.tz);$$('sbTz').textContent=tzLabel(snap.tz);
    const open=snap.sessions.filter(s=>s.open),ST=$$('sbState');
    ST.textContent=open.length?t('sb_open')+' '+open.map(sname).join(' · '):t('sb_closed');ST.dataset.open=open.length?'1':'0';
    $$('sbLiq').textContent=t('sb_liq')+': '+(snap.liquidity&&snap.liquidity.label||'');
    box.querySelectorAll('.sb-chip').forEach(c=>c.dataset.open=snap.activeIds.indexOf(c.dataset.id)>=0?'1':'0');
    const fid=FP.config.sessions.box.focusSession,fs=snap.sessions.find(s=>s.id===fid);
    if(fs){const isOpen=fs.open;$$('sbCdLab').textContent=t(isOpen?'sb_cd_close':'sb_cd_open').replace('{s}',sname(fs));$$('sbCd').textContent=cd(isOpen?fs.msToClose:fs.msToOpen);box.dataset.focus=isOpen?'open':'closed'}
    const a=FP.sessionAlerts.current(snap),w=$$('sbWarn');
    if(a){if(w.textContent!==a.text)w.textContent=a.text;w.hidden=false;w.dataset.kind=a.kind}else{w.hidden=true}
    const wk=a?a.kind+lang:'';if(wk!==lastWarn){lastWarn=wk;const C=FP.config.sessions.nyWarning;if(FP.ticker&&C.showInTicker){if(a)FP.ticker.add('sess-warn',a.text);else FP.ticker.remove('sess-warn')}}
    FP.session.lastAlert=a;
  }
  function start(){
    const box=$$('sessionBox');if(!box)return;
    if(!FP.config.sessions.box.enabled||typeof FoxSession==='undefined'){box.hidden=true;return}
    if(!eng){
      eng=FoxSession.createEngine();
      try{const p=JSON.parse(localStorage.getItem(eng.cfg.storageKey)||'null');if(p){if(p.timezone)eng.setTimezone(p.timezone);if(p.marketFocus)eng.setMarketFocus(p.marketFocus);if(p.rules)eng.updateConfig({rules:p.rules})}}catch(e){}
      FP.session.engine=eng;eng.on('tick',paint);
    }
    box.hidden=false;eng.start(1000);
  }
  function setVisible(v){const box=$$('sessionBox');if(!box||!eng||!FP.config.sessions.box.enabled)return;box.hidden=!v;if(v){built='';paint(eng.getSnapshot())}}   // the card lives on the home page only
  function rebuild(){built='';if(eng)paint(eng.getSnapshot())}
  function open(){show('sess')}
  document.addEventListener('click',e=>{if(e.target.closest('#sessionBox'))open()});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.id==='sessionBox'){e.preventDefault();open()}});
  return{start,rebuild,setVisible};
})();
FP.session=FP.session||{engine:null,lastAlert:null};
function initSessionBox(){SBX.start()}
function renderSessionBox(){SBX.rebuild()}

FP.mod('js/ui/session-box.js');
