/* FOXPIPO — broker + settings save/reset buttons
   file: js/pages/settings.js */
/* ===== broker save ===== */
$('saveBrokerBtn').onclick=()=>{const v=id=>num(id);const ok=['bal','cs','lev','vmin','vmax','vstep'].every(id=>v(id)>0)&&v('vmin')<=v('vmax')&&!(v('comm')<0);
  const m=$('brokerMsg');if(ok){saveSettings();syncInitialBalance();run();m.className='ok-alert';m.textContent=t('saved_ok')}else{m.className='alert bad';m.textContent=t(!(v('bal')>0)?'broker_bal_invalid':'broker_invalid')}
  m.hidden=false;clearTimeout(m._t);m._t=setTimeout(()=>m.hidden=true,2600)};
/* ===== settings buttons ===== */
$('saveBtn').onclick=()=>saveSettings(true);
$('resetBtn').onclick=()=>{if(!confirm(t('confirm_reset')))return;
  try{localStorage.removeItem('bitpey_settings')}catch(e){}
  applyDefaults();e2m=false;prevAcc=$('acc').value;saveSettings();applyLang();flash('saveMsg','reset_ok')};

/* account type -> contract size default (keeps customized values) */
let prevAcc='std';
$('acc').addEventListener('change',()=>{
  const nt=$('acc').value;
  if(+num('cs')===DEF_CS[prevAcc])$('cs').value=DEF_CS[nt];
  prevAcc=nt;run();saveSettings();
});

/* global input -> recalc + autosave (so refresh never loses data) */
let e2m=false;
['input','change'].forEach(ev=>document.addEventListener(ev,e=>{
  const el=e.target;if(!el||!el.id)return;
  if(el.closest('#view-calc')||el.closest('#view-lab')||el.closest('#view-settings')||el.closest('#view-broker')){
    if(el.id==='e2')e2m=$('e2').value.trim()!=='';
    if(el.id==='bal'||el.id==='acc')syncInitialBalance();
    run();saveSettings();
  }
}));

FP.mod('js/pages/settings.js');
