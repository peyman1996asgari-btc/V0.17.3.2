/* FOXPIPO — trade journal: records, editing, daily risk
   file: js/pages/journal.js */
/* ===== Journal records and editing ===== */
let journalStorageError=false,journalWriteError=false,editingJournalId=null,jTimeAuto=true;
const localDateString=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const localTimeString=(date=new Date())=>`${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
const DAILY_RISK_KEY='bitpey_daily_risk';
const DAILY_RISK_DEFAULTS={initialBalance:'',perTradePct:'',lossMode:'percent',lossValue:'',targetMode:'percent',targetValue:'',maxTrades:'',trail:'0'};
let dailyRiskSettings={...DAILY_RISK_DEFAULTS};
const journalNumber=(value,fallback=null)=>{const n=normNum(value);return Number.isFinite(n)?n:fallback};
function normalizeJournalRecord(record,index){
  const normalized={...record};
  if(normalized.id==null||String(normalized.id).trim()==='')normalized.id=`legacy-${index+1}`;
  normalized.date=typeof normalized.date==='string'?normalized.date:'';
  normalized.time=typeof normalized.time==='string'?normalized.time:'';
  normalized.commission=journalNumber(normalized.commission,0);
  normalized.swap=journalNumber(normalized.swap,0);
  const net=journalNumber(normalized.pl,null),gross=journalNumber(normalized.grossPl,null);
  normalized.grossPl=gross===null?net:gross;
  normalized.pl=net===null?gross:net;
  return normalized;
}
function acctBalanceUSD(){const b=num('bal');return isFinite(b)&&b>0?($('acc').value==='cent'?b/100:b):null}
function syncInitialBalance(){const b=acctBalanceUSD();$('dailyInitialBalance').value=b===null?'':String(+b.toFixed(2))}
function jLoad(){
  journalStorageError=false;
  let raw;
  try{raw=localStorage.getItem('bitpey_journal')}catch(e){journalStorageError=true;return[]}
  if(!raw)return[];
  let parsed;
  try{parsed=JSON.parse(raw)}catch(e){journalStorageError=true;return[]}
  if(!Array.isArray(parsed)||parsed.some(r=>!r||typeof r!=='object'||Array.isArray(r))){journalStorageError=true;return[]}
  return parsed.map(normalizeJournalRecord);
}
function jStore(records){
  if(journalStorageError)return false;
  try{localStorage.setItem('bitpey_journal',JSON.stringify(records));journalWriteError=false;return true}
  catch(e){journalWriteError=true;return false}
}
function jNowFill(){$('j_date').value=localDateString();$('j_time').value=localTimeString()}
function updateJTimeHint(){const auto=jTimeAuto&&editingJournalId===null,h=$('jTimeHint'),b=$('jNow');if(h)h.textContent=t(auto?'j_auto_on':'j_auto_off');if(b)b.hidden=auto}
function tickJournalTime(){
  if(!jTimeAuto||editingJournalId!==null)return;
  const ae=document.activeElement;if(ae&&(ae.id==='j_date'||ae.id==='j_time'))return;
  const d=localDateString(),m=localTimeString();
  if($('j_date').value!==d)$('j_date').value=d;if($('j_time').value!==m)$('j_time').value=m;
}
function syncJournalFormMode(){
  updateJTimeHint();
  $('jSaveTxt').textContent=editingJournalId===null?t('j_save'):t('j_update');$('jSaveTxt').dataset.k=editingJournalId===null?'j_save':'j_update';
  $('jCancelEdit').hidden=editingJournalId===null;plHint();
}
function renderJournal(){syncInitialBalance();tickJournalTime();
  const a=jLoad().slice().sort((x,y)=>(Number(y.created)||0)-(Number(x.created)||0));
  const warning=$('jStorageWarning');
  warning.hidden=!(journalStorageError||journalWriteError);
  warning.textContent=(journalStorageError||journalWriteError)?t('j_storage_error'):'';
  if(journalStorageError)return;
  let win=0,loss=0,tp=0,tl=0;
  a.forEach(r=>{const p=journalNumber(r.pl,null);if(p===null)return;if(p>0){win++;tp+=p}else if(p<0){loss++;tl+=p}});
  const net=tp+tl,dec=win+loss,wr=dec?win/dec*100:0;
  $('jstats').innerHTML=[
    [t('st_total'),a.length,''],[t('st_win'),win,'ok'],[t('st_loss'),loss,'bad'],
    [t('st_wr'),f(wr,1)+'%',wr>=50?'ok':'warn'],[t('st_profit'),'+'+f(tp,2)+'$','ok'],
    [t('st_loss2'),f(tl,2)+'$','bad'],[t('st_net'),(net>=0?'+':'')+f(net,2)+'$',net>=0?'ok':'bad']
  ].map(([label,value,cls])=>`<div class="stat"><span>${label}</span><b class="${cls}">${value}</b></div>`).join('');
  renderJChart(a);renderDailyRiskSummary(a);
  if(!a.length){$('jList').innerHTML=`<div class="sub" style="margin:6px 0">${t('j_empty')}</div>`;return}
  $('jList').innerHTML=jGroupsHtml(a);
}

FP.mod('js/pages/journal.js');
