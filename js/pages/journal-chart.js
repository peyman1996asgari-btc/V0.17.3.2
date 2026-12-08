/* FOXPIPO — performance chart + live tick chart
   file: js/pages/journal-chart.js */
/* ===== Performance chart: equity curve + per-trade bars, range filter, touch details ===== */
let jcRange='all',jcData=[];
const JC_DAYS={'7':7,'30':30,all:0};
function jcBuild(rec,init){            // pure: easy to test
  let eq=init,pk=init,dd=0,ddp=0,gp=0,gl=0,wins=0,losses=0,best=null,worst=null;const pts=[init];
  rec.forEach(r=>{eq+=r.p;pts.push(eq);if(eq>pk)pk=eq;dd=Math.max(dd,pk-eq);if(pk>0)ddp=Math.max(ddp,(pk-eq)/pk*100);
    if(r.p>0){gp+=r.p;wins++}else if(r.p<0){gl-=r.p;losses++}
    if(best===null||r.p>best)best=r.p;if(worst===null||r.p<worst)worst=r.p});
  return{pts,eq,net:eq-init,dd,ddp,gp,gl,wins,losses,best,worst,n:rec.length};
}
function renderLiveTicks(box,kp,info){
  info.hidden=true;const a=liveTicks;
  if(a.length<2){box.innerHTML=`<div class="sub" style="margin:6px 0">${esc(t('jc_live_empty'))}</div>`;kp.innerHTML='';return}
  const W=320,H=150,ps=a.map(x=>x.p),mn=Math.min(...ps),mx=Math.max(...ps),sp=(mx-mn)||1,t0=a[0].t,sT=(a[a.length-1].t-t0)||1,la=a[a.length-1];
  const X=x=>(6+(x.t-t0)/sT*(W-12)).toFixed(1),Y=x=>(H-10-(x.p-mn)/sp*(H-20)).toFixed(1),d=a.map((x,i)=>(i?'L':'M')+X(x)+' '+Y(x)).join(''),col=la.p>=a[0].p?'var(--ok)':'var(--bad)';
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr"><path d="${d}L${X(la)} ${H}L${X(a[0])} ${H}Z" fill="${col}" opacity=".12"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2"/><circle cx="${X(la)}" cy="${Y(la)}" r="4" fill="${col}"/></svg><div class="sub" style="margin:4px 0">${esc(t('jc_live_note'))}</div>`;
  const ch=la.p-a[0].p,row=(k,v,c='')=>`<div class="row"><span>${esc(t(k))}</span><b class="${c}">${v}</b></div>`;
  kp.innerHTML=row('open_cur',f(la.p,2))+row('jc_hi',f(mx,2))+row('jc_lo',f(mn,2))+row('pl',(ch>=0?'+':'')+f(ch,2),ch>=0?'ok':'bad');
}
function renderJChart(a){
  if(a)jcData=a;
  const box=$('jChart'),kp=$('jcKpi'),info=$('jcInfo');
  $('jcCap').textContent=t('jc_axis');
  $('jcChips').innerHTML=[['today','jc_today'],['7','jc_r7'],['30','jc_r30'],['all','jc_rall'],['live','jc_live']].map(([v,k])=>`<button type="button" class="chip${jcRange===v?' on':''}" data-jcr="${v}">${esc(t(k))}</button>`).join('');
  const empty=m=>{box.innerHTML=`<div class="sub" style="margin:6px 0">${esc(t(m))}</div>`;kp.innerHTML='';info.hidden=true};
  if(jcRange==='live'){renderLiveTicks(box,kp,info);return}
  const all=jcData.map(r=>({p:journalNumber(r.pl,null),k:Date.parse(`${r.date}T${r.time||'00:00'}`)||Number(r.created)||0,d:r.date||'',tm:r.time||'',sym:r.sym||'',dir:r.dir})).filter(r=>r.p!==null).sort((x,y)=>x.k-y.k);
  if(!all.length){empty('jc_empty');return}
  let init=acctBalanceUSD()||0,rec=all;const days=JC_DAYS[jcRange]||0;
  const cut=jcRange==='today'?new Date().setHours(0,0,0,0):days?Date.now()-days*864e5:0;if(cut){init+=all.filter(r=>r.k<cut).reduce((s,r)=>s+r.p,0);rec=all.filter(r=>r.k>=cut)}
  if(!rec.length){empty('jc_range_empty');return}
  info.hidden=false;
  const S=jcBuild(rec,init),pts=S.pts,eq=S.eq,n=pts.length,c=S.net>=0?'ok':'bad';
  const W=360,L=40,R=8,T0=10,H1=140,B0=186,H2=44;
  const mn=Math.min(...pts),mx=Math.max(...pts),pad=((mx-mn)||1)*.12,lo=mn-pad,hi=mx+pad;
  const X=i=>L+i*(W-L-R)/(n-1),Y=v=>T0+(hi-v)/(hi-lo)*H1,q=v=>v.toFixed(1);
  const ln=pts.map((v,i)=>`${i?'L':'M'}${q(X(i))} ${q(Y(v))}`).join('');
  const lab=v=>Math.abs(v)>=10000?(v/1000).toFixed(0)+'k':f(v,hi-lo<20?1:0);
  let g='';for(let i=0;i<4;i++){const v=lo+(hi-lo)*i/3,y=Y(v);g+=`<line class="jc-grid" x1="${L}" x2="${W-R}" y1="${q(y)}" y2="${q(y)}"/><text class="jc-t" x="${L-4}" y="${q(y+3)}" text-anchor="end">${lab(v)}</text>`}
  const mxp=Math.max(...rec.map(r=>Math.abs(r.p)))||1,bw=Math.max(1.5,Math.min(14,(W-L-R)/rec.length*.62)),zy=B0+H2/2;
  const bars=rec.map((r,i)=>{const h=Math.max(1,Math.abs(r.p)/mxp*(H2/2-2));return `<rect class="jc-${r.p>=0?'ok':'bad'}" x="${q(X(i+1)-bw/2)}" y="${q(r.p>=0?zy-h:zy)}" width="${q(bw)}" height="${q(h)}" rx="1.5" opacity=".85"/>`}).join('');
  const dots=n<=61?pts.map((v,i)=>i?`<circle class="jc-dot jc-l${c}" cx="${q(X(i))}" cy="${q(Y(v))}" r="2.4"/>`:'').join(''):'';
  const yrs=rec[0].d.slice(0,4)!==rec[rec.length-1].d.slice(0,4),sd=d=>yrs?d.slice(2):d.slice(5);
  const xi=[...new Set(n===2?[1]:[1,Math.round(n/2),n-1])];
  const xl=xi.map(i=>`<text class="jc-t" x="${q(X(i))}" y="${T0+H1+11}" text-anchor="${i===n-1?'end':i===1?'start':'middle'}">${esc(sd(rec[i-1].d))}</text>`).join('');
  box.innerHTML=`<svg viewBox="0 0 ${W} ${B0+H2+4}" role="img" aria-label="${esc(t('jc_title'))}"><defs><linearGradient id="jcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--${c});stop-opacity:.38"/><stop offset="1" style="stop-color:var(--${c});stop-opacity:0"/></linearGradient></defs>${g}<path d="${ln}L${q(X(n-1))} ${T0+H1}L${L} ${T0+H1}Z" fill="url(#jcg)"/><line class="jc-base" x1="${L}" x2="${W-R}" y1="${q(Y(pts[0]))}" y2="${q(Y(pts[0]))}"/><path class="jc-l${c}" d="${ln}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xl}<text class="jc-t" x="${L}" y="${B0-6}">${esc(t('jc_pt'))}</text><line class="jc-grid" x1="${L}" x2="${W-R}" y1="${zy}" y2="${zy}"/>${bars}<line class="jc-x" id="jcX" y1="${T0}" y2="${B0+H2}"/><circle class="jc-sel" id="jcM" r="4"/></svg>`;
  const svg=box.querySelector('svg'),cx=svg.querySelector('#jcX'),mk=svg.querySelector('#jcM');
  const sgn=v=>(v>0?'+':'')+f(v,2)+'$';
  const sel=i=>{i=Math.max(0,Math.min(n-1,i));const x=X(i),y=Y(pts[i]);
    cx.setAttribute('x1',q(x));cx.setAttribute('x2',q(x));mk.setAttribute('cx',q(x));mk.setAttribute('cy',q(y));
    if(i===0){info.innerHTML=`${esc(t('jc_start'))}: <b>${f(pts[0],2)}$</b>`;return}
    const r=rec[i-1];
    info.innerHTML=`<b>${esc(r.d)}${r.tm?' '+esc(r.tm):''}</b> · ${esc(r.sym||'—')} ${esc(t(r.dir==='buy'?'o_buy':'o_sell'))}<br>${esc(t('jc_pl'))}: <b class="${r.p>=0?'ok':'bad'}">${sgn(r.p)}</b> · ${esc(t('jc_bal'))}: <b>${f(pts[i],2)}$</b>`};
  const pick=e=>{const b=svg.getBoundingClientRect();if(!b.width)return;sel(Math.round(((e.clientX-b.left)/b.width*W-L)/(W-L-R)*(n-1)))};
  svg.addEventListener('pointerdown',pick);svg.addEventListener('pointermove',pick);
  sel(n-1);
  const dec=S.wins+S.losses,wr=dec?S.wins/dec*100:0,avgW=S.wins?S.gp/S.wins:0,avgL=S.losses?S.gl/S.losses:0,payoff=avgL>0?avgW/avgL:null;
  kp.innerHTML=[
    [t('jc_ret'),init>0?`${S.net>=0?'+':''}${f(S.net/init*100,2)}%`:'—',c],
    [t('jc_dd'),`${f(S.dd,2)}$ (${f(S.ddp,1)}%)`,S.dd>0?'bad':''],
    [t('jc_pf'),S.gl>0?f(S.gp/S.gl,2):S.gp>0?'∞':'—',S.gl>0?(S.gp/S.gl>=1?'ok':'bad'):''],
    [t('jc_exp'),sgn(S.net/S.n),c],
    [t('jc_wr'),dec?f(wr,1)+'%':'—',dec?(wr>=50?'ok':'warn'):''],
    [t('jc_payoff'),payoff===null?'—':f(payoff,2),payoff===null?'':(payoff>=1?'ok':'warn')],
    [t('jc_best'),sgn(S.best),S.best>0?'ok':S.best<0?'bad':''],
    [t('jc_worst'),sgn(S.worst),S.worst<0?'bad':S.worst>0?'ok':'']
  ].map(([l,v,k])=>`<div class="stat"><span>${esc(l)}</span><b class="${k}">${esc(v)}</b></div>`).join('');
}
$('jcChips').addEventListener('click',e=>{const b=e.target.closest('[data-jcr]');if(!b)return;jcRange=b.dataset.jcr;renderJChart()});
function beginJournalEdit(id){plAuto=false;jFromOpen=false;
  const record=jLoad().find(r=>String(r.id)===String(id));
  if(journalStorageError){renderJournal();return}
  if(!record){flash('jMsg','j_missing');return}
  editingJournalId=String(record.id);
  $('j_date').value=record.date||'';$('j_time').value=record.time||'';
  $('j_sym').value=record.sym||'XAUUSD';$('j_dir').value=record.dir==='sell'?'sell':'buy';
  $('j_vol').value=record.vol||'';$('j_entry').value=record.entry||'';$('j_exit').value=record.exit||'';
  $('j_sl').value=record.sl||'';$('j_tp').value=record.tp||'';
  $('j_pl').value=record.grossPl==null?'':String(record.grossPl);
  $('j_comm').value=String(record.commission??0);$('j_swap').value=String(record.swap??0);
  $('j_result').value=record.result||'be';$('j_note').value=record.note||'';
  syncSegs();updateJournalResult();syncJournalFormMode();flash('jMsg','j_editing');
  $('j_new').scrollIntoView({behavior:'smooth',block:'start'});
}
function resetJournalForm(){plAuto=false;jFromOpen=false;
  editingJournalId=null;jTimeAuto=true;
  $('j_date').value=localDateString();$('j_time').value=localTimeString();$('j_sym').value='XAUUSD';$('j_dir').value='buy';
  ['j_vol','j_entry','j_exit','j_sl','j_tp','j_pl','j_note'].forEach(id=>$(id).value='');
  $('j_comm').value='0';$('j_swap').value='0';$('j_result').value='be';$('jMsg').hidden=true;
  syncSegs();syncJournalFormMode();
}
function updateJournalResult(){
  const gross=journalNumber($('j_pl').value,null);
  const commission=$('j_comm').value.trim()===''?0:journalNumber($('j_comm').value,null);
  const swap=$('j_swap').value.trim()===''?0:journalNumber($('j_swap').value,null);
  if(gross===null||commission===null||swap===null)return;
  const net=gross-commission+swap;
  $('j_result').value=net>0?'profit':net<0?'loss':'be';
}
function journalId(records){
  let id;
  do{id=window.crypto&&typeof window.crypto.randomUUID==='function'?window.crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`}
  while(records.some(r=>String(r.id)===id));
  return id;
}
function localTradeTimestamp(dateValue,timeValue){
  if(!dateValue||!timeValue)return null;
  const [year,month,day]=dateValue.split('-').map(Number),[hour,minute]=timeValue.split(':').map(Number);
  const date=new Date(year,month-1,day,hour,minute);
  return Number.isFinite(date.getTime())?date.toISOString():null;
}
$('jList').addEventListener('click',e=>{
  const edit=e.target.closest('[data-edit]');
  if(edit){beginJournalEdit(edit.dataset.edit);return}
  const remove=e.target.closest('[data-del]');if(!remove)return;
  if(!confirm(t('j_confirm_del')))return;
  const records=jLoad();if(journalStorageError){renderJournal();return}
  const remaining=records.filter(r=>String(r.id)!==String(remove.dataset.del));
  if(remaining.length===records.length)return;
  if(jStore(remaining)){if(String(editingJournalId)===String(remove.dataset.del))resetJournalForm();renderJournal()}
  else renderJournal();
});
$('jDelAll').onclick=()=>{
  const records=jLoad();if(journalStorageError){renderJournal();return}
  if(!records.length||!confirm(t('j_confirm_delall')))return;
  if(jStore([])){resetJournalForm();renderJournal()}else renderJournal();
};
['j_pl','j_comm','j_swap'].forEach(id=>$(id).addEventListener('input',updateJournalResult));
let plAuto=false;
const csNow=()=>journalNumber($('cs').value,100);
function plHint(){$('j_pl_hint').textContent=tf(plAuto?'j_pl_auto':'j_pl_hint',{cs:csNow()})}
function autoPL(){
  const en=journalNumber($('j_entry').value,null),ex=journalNumber($('j_exit').value,null),v=journalNumber($('j_vol').value,null),cs=csNow();
  if([en,ex,v,cs].every(x=>x!==null&&x>0)){
    $('j_pl').value=String(+((($('j_dir').value==='buy')?ex-en:en-ex)*v*cs).toFixed(2));plAuto=true;updateJournalResult();
  }else if(plAuto){$('j_pl').value='';plAuto=false}
  plHint();
}
['j_entry','j_exit','j_vol'].forEach(id=>$(id).addEventListener('input',autoPL));
$('j_dir').addEventListener('change',autoPL);
$('j_pl').addEventListener('input',()=>{plAuto=false;plHint()});
$('jCancelEdit').onclick=resetJournalForm;
['input','change'].forEach(ev=>['j_date','j_time'].forEach(id=>$(id).addEventListener(ev,()=>{jTimeAuto=false;updateJTimeHint()})));
$('jNow').onclick=()=>{jNowFill();if(editingJournalId===null)jTimeAuto=true;updateJTimeHint()};
setInterval(tickJournalTime,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickJournalTime()});
$('jSave').onclick=()=>{
  if(editingJournalId===null&&jTimeAuto)jNowFill();   // save with the exact current time
  const date=$('j_date').value.trim(),time=$('j_time').value.trim(),symbol=$('j_sym').value.trim();
  const grossPl=journalNumber($('j_pl').value,null);
  const commission=$('j_comm').value.trim()===''?0:journalNumber($('j_comm').value,null);
  const swap=$('j_swap').value.trim()===''?0:journalNumber($('j_swap').value,null);
  const optionalPositive=['j_vol','j_entry','j_exit','j_sl','j_tp'].some(id=>{
    const value=$(id).value.trim();return value!==''&&(!Number.isFinite(journalNumber(value,null))||journalNumber(value,null)<=0)
  });
  const parsedDate=date?new Date(`${date}T${time||'00:00'}`):null;
  const invalid=!date||!symbol||!['buy','sell'].includes($('j_dir').value)||grossPl===null||commission===null||commission<0||swap===null||optionalPositive||!parsedDate||!Number.isFinite(parsedDate.getTime())||(time&&!/^\d{2}:\d{2}$/.test(time));
  if(invalid){flash('jMsg','j_invalid');return}
  const records=jLoad();if(journalStorageError){renderJournal();return}
  const netPl=grossPl-commission+swap;
  const tradeFields={date,time,sym:symbol,dir:$('j_dir').value,vol:$('j_vol').value.trim(),entry:$('j_entry').value.trim(),exit:$('j_exit').value.trim(),sl:$('j_sl').value.trim(),tp:$('j_tp').value.trim(),grossPl,commission,swap,pl:netPl,result:netPl>0?'profit':netPl<0?'loss':'be',note:$('j_note').value.trim(),timestampUtc:localTradeTimestamp(date,time),timeZone:time?Intl.DateTimeFormat().resolvedOptions().timeZone:'',updatedAt:new Date().toISOString()};
  const isEdit=editingJournalId!==null;
  if(isEdit){
    const index=records.findIndex(r=>String(r.id)===String(editingJournalId));
    if(index<0){flash('jMsg','j_missing');return}
    records[index]={...records[index],...tradeFields,id:records[index].id,created:records[index].created};
  }else records.push({...tradeFields,id:journalId(records),created:Date.now()});
  if(!jStore(records)){renderJournal();return}
  const closeOpen=!isEdit&&jFromOpen;
  if(isEdit)resetJournalForm();
  else{plAuto=false;plHint();['j_exit','j_pl','j_note'].forEach(id=>$(id).value='');$('j_comm').value='0';$('j_swap').value='0';$('j_result').value='be';jTimeAuto=true;jNowFill();updateJTimeHint()}
  if(closeOpen)closeOpenTrade(closeOpen,true);   // trade logged -> close it, live numbers reset
  renderJournal();flash('jMsg',isEdit?'j_saved_edit':'j_saved');checkDailyRiskAlerts(tradeFields,isEdit);window.scrollTo(0,0);
};
function fillDailyRiskForm(){
  syncInitialBalance();
  $('dailyPerTradePct').value=dailyRiskSettings.perTradePct||'';
  $('dailyLossMode').value=dailyRiskSettings.lossMode||'percent';
  $('dailyLossLimit').value=dailyRiskSettings.lossValue||'';
  $('dailyTargetMode').value=dailyRiskSettings.targetMode||'percent';
  $('dailyTarget').value=dailyRiskSettings.targetValue||'';
  $('dailyMaxTrades').value=dailyRiskSettings.maxTrades||'';
  $('dailyTrail').checked=dailyRiskSettings.trail==='1';
}
function loadDailyRiskSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(DAILY_RISK_KEY)||'null');
    if(saved&&typeof saved==='object'&&!Array.isArray(saved))dailyRiskSettings={...DAILY_RISK_DEFAULTS,...saved};
  }catch(e){}
  fillDailyRiskForm();
}
function saveDailyRiskSettings(){
  const candidate={
    initialBalance:$('dailyInitialBalance').value.trim(),
    perTradePct:$('dailyPerTradePct').value.trim(),
    lossMode:$('dailyLossMode').value,
    lossValue:$('dailyLossLimit').value.trim(),
    targetMode:$('dailyTargetMode').value,
    targetValue:$('dailyTarget').value.trim(),
    maxTrades:$('dailyMaxTrades').value.trim(),
    trail:$('dailyTrail').checked?'1':'0'
  };
  const initial=journalNumber(candidate.initialBalance,null),perTrade=journalNumber(candidate.perTradePct,null);
  const loss=journalNumber(candidate.lossValue,null),target=journalNumber(candidate.targetValue,null);
  const maxTrades=journalNumber(candidate.maxTrades,null);
  const invalid=initial===null||initial<=0||perTrade===null||perTrade<=0||perTrade>100||loss===null||loss<=0||(candidate.lossMode==='percent'&&loss>100)||target===null||target<=0||maxTrades===null||maxTrades<1||!Number.isInteger(maxTrades)||!['percent','amount'].includes(candidate.lossMode)||!['percent','amount'].includes(candidate.targetMode);
  if(invalid){flash('dailyRiskMsg','risk_invalid');return}
  candidate.initialBalance=String(initial);candidate.perTradePct=String(perTrade);candidate.lossValue=String(loss);candidate.targetValue=String(target);candidate.maxTrades=String(maxTrades);
  try{
    localStorage.setItem(DAILY_RISK_KEY,JSON.stringify(candidate));
    dailyRiskSettings=candidate;flash('dailyRiskMsg','risk_saved');renderJournal();
  }catch(e){$('dailyRiskMsg').textContent=t('risk_storage_error');$('dailyRiskMsg').hidden=false}
}
function resolveDailyLimit(mode,value,dayStart){
  const amount=journalNumber(value,null);
  if(amount===null||amount<=0)return null;
  if(mode==='percent')return dayStart>0?dayStart*amount/100:null;
  return amount;
}
function trailRisk(dayStart,pls,trail){            // pure: daily risk used; trail=true measures the drop from today's equity peak (profits count)
  let eq=dayStart,pk=dayStart;pls.forEach(p=>{eq+=p;if(eq>pk)pk=eq});
  return{eq,pk,base:trail?pk:dayStart,used:Math.max(0,(trail?pk:dayStart)-eq)};
}
function dailyRiskSnapshot(records){
  const today=localDateString();
  const initial=acctBalanceUSD();
  const todayRecs=[];let priorNet=0,lifetimeNet=0,dailyNet=0,dailyCount=0,dailyWins=0,dailyLosses=0,grossProfit=0,grossLoss=0;
  records.forEach(record=>{
    const date=String(record.date||''),p=journalNumber(record.pl,null);
    if(date&&date<=today&&p!==null)lifetimeNet+=p;
    if(date&&date<today&&p!==null)priorNet+=p;
    if(date===today){
      dailyCount++;if(p!==null)todayRecs.push({k:String(record.time||''),c:Number(record.created)||0,p});
      if(p!==null){dailyNet+=p;if(p>0){dailyWins++;grossProfit+=p}else if(p<0){dailyLosses++;grossLoss+=Math.abs(p)}}
    }
  });
  const dayStart=initial===null?null:initial+priorNet;
  const current=initial===null?null:initial+lifetimeNet;
  todayRecs.sort((x,y)=>x.k.localeCompare(y.k)||x.c-y.c);
  const trk=dayStart===null?null:trailRisk(dayStart,todayRecs.map(x=>x.p),dailyRiskSettings.trail==='1');
  const lossLimit=dayStart!==null&&dayStart>0?resolveDailyLimit(dailyRiskSettings.lossMode,dailyRiskSettings.lossValue,trk.base):null;
  const target=dayStart!==null&&dayStart>0?resolveDailyLimit(dailyRiskSettings.targetMode,dailyRiskSettings.targetValue,dayStart):null;
  const perTradePct=journalNumber(dailyRiskSettings.perTradePct,null);
  const tradeBudget=dayStart!==null&&dayStart>0&&perTradePct!==null?dayStart*perTradePct/100:null;
  const riskUsed=trk?trk.used:Math.max(0,-dailyNet);
  return{today,initial,dayStart,current,lossLimit,target,tradeBudget,riskUsed,remaining:lossLimit===null?null:Math.max(0,lossLimit-riskUsed),goalRemaining:target===null?null:Math.max(0,target-Math.max(0,dailyNet)),dailyNet,dailyCount,dailyWins,dailyLosses,grossProfit,grossLoss,winRate:(dailyWins+dailyLosses)?dailyWins/(dailyWins+dailyLosses)*100:null,maxTrades:journalNumber(dailyRiskSettings.maxTrades,null)};
}
function riskMoney(value){return value===null||!Number.isFinite(value)?'—':`${value<0?'−':''}$${f(Math.abs(value),2)}`}
function renderDailyRiskSummary(records){
  const box=$('dailyRiskSummary'),s=dailyRiskSnapshot(records);
  const measured=s.dailyWins+s.dailyLosses;
  const stats=[
    [t('risk_balance'),riskMoney(s.current),''],[t('risk_start_today'),riskMoney(s.dayStart),''],
    [t('risk_trades_today'),s.maxTrades===null?String(s.dailyCount):`${s.dailyCount} / ${s.maxTrades}`,''],[t('risk_wins_today'),String(s.dailyWins),'ok'],
    [t('risk_losses_today'),String(s.dailyLosses),'bad'],[t('risk_win_rate'),s.winRate===null?'—':`${f(s.winRate,1)}%`,s.winRate===null?'':s.winRate>=50?'ok':'warn'],
    [t('risk_total_profit'),riskMoney(s.grossProfit),'ok'],[t('risk_total_loss'),riskMoney(-s.grossLoss),'bad'],
    [t('risk_net_today'),riskMoney(s.dailyNet),s.dailyNet>=0?'ok':'bad']
  ];
  let html=`<div class="risk-summary">${stats.map(([label,value,cls])=>`<div class="risk-stat"><span>${esc(label)}</span><b class="${cls}">${esc(value)}</b></div>`).join('')}</div>`;
  if(s.tradeBudget!==null)html+=`<div class="risk-stat" style="margin-top:8px"><span>${esc(t('risk_trade_budget'))}</span><b>${esc(riskMoney(s.tradeBudget))}</b></div>`;
  if(s.lossLimit===null||s.target===null){
    html+=`<div class="alert warn" style="margin-top:10px">${esc(t('risk_need_config'))}</div>`;
    box.innerHTML=html;return;
  }
  const lossPct=s.lossLimit>0?Math.min(100,s.riskUsed/s.lossLimit*100):0;
  const lossTone=lossPct>=100?'bad':lossPct>=80?'warn':'';
  const targetPct=s.target>0?Math.min(100,Math.max(0,s.dailyNet)/s.target*100):0;
  html+=`<div class="risk-meter-wrap">
    <div class="risk-meter-label"><span>${esc(t('risk_progress'))}</span><b>${esc(riskMoney(s.riskUsed))} / ${esc(riskMoney(s.lossLimit))}</b></div>
    <div class="risk-track" role="progressbar" aria-label="${esc(t('risk_progress'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(lossPct)}"><div class="risk-fill ${lossTone}" style="width:${lossPct}%"></div></div>
    <div class="risk-meter-label" style="margin-top:10px"><span>${esc(t('risk_goal_progress'))}: ${esc(riskMoney(s.target))}</span><b>${esc(riskMoney(s.goalRemaining))} ${esc(t('risk_goal_remaining'))}</b></div>
    <div class="risk-track" role="progressbar" aria-label="${esc(t('risk_goal_progress'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(targetPct)}"><div class="risk-fill" style="width:${targetPct}%"></div></div>
    <p class="risk-footnote" style="margin-top:10px">${esc(t('risk_open_note'))}</p>
  </div>`;
  box.innerHTML=html;
}
function dailyAlertFlags(date){
  const key=`bitpey_risk_alerts_${date}`;
  try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&typeof stored==='object')return stored}catch(e){}
  try{return JSON.parse(sessionStorage.getItem(key)||'{}')||{}}catch(e){return{}}
}
function riskAlertWasShown(date,type){return dailyAlertFlags(date)[type]===true}
function markRiskAlertShown(date,type){
  const flags=dailyAlertFlags(date);flags[type]=true;
  try{localStorage.setItem(`bitpey_risk_alerts_${date}`,JSON.stringify(flags))}catch(e){try{sessionStorage.setItem(`bitpey_risk_alerts_${date}`,JSON.stringify(flags))}catch(ignore){}}
}
function showDailyRiskAlert(type,recordId,snapshot){
  const dialog=$('dailyRiskDialog'),title=$('dailyRiskDialogTitle'),message=$('dailyRiskDialogMessage'),actions=$('dailyRiskDialogActions');
  const keys={lossExceeded:['risk_alert_loss_title','risk_alert_loss_text'],lossReached:['risk_alert_stop_title','risk_alert_stop_text'],profit:['risk_alert_profit_title','risk_alert_profit_text'],count:['risk_alert_count_title','risk_alert_count_text'],win:['risk_alert_win_title','risk_alert_win_text'],loss:['risk_alert_loss_trade_title','risk_alert_loss_trade_text']};
  const [titleKey,messageKey]=keys[type];
  title.textContent=t(titleKey);
  message.textContent=`${t(messageKey)}\n\n${t('risk_net_today')}: ${riskMoney(snapshot.dailyNet)}${snapshot.lossLimit!==null?` · ${t('risk_limit_label')}: ${riskMoney(snapshot.lossLimit)}`:''}`;
  actions.replaceChildren();
  const addAction=(key,className,callback)=>{const button=document.createElement('button');button.type='button';button.className=`btn ${className}`;button.textContent=t(key);button.onclick=()=>{dialog.close();if(callback)callback()};actions.appendChild(button)};
  if(type==='lossExceeded'){
    addAction('risk_alert_confirm','ghost');
    addAction('risk_alert_review','gold',()=>beginJournalEdit(recordId));
  }else addAction('risk_alert_dismiss','gold');
  if(typeof dialog.showModal==='function')dialog.showModal();else window.alert(`${title.textContent}\n${message.textContent}`);
}
function checkDailyRiskAlerts(record,isEdit){
  if(!record||record.date!==localDateString())return;
  const records=jLoad();if(journalStorageError)return;
  const s=dailyRiskSnapshot(records),date=s.today;
  if(s.lossLimit!==null&&s.riskUsed>=s.lossLimit-1e-9){
    const type=s.riskUsed>s.lossLimit+0.005?'lossExceeded':'lossReached';
    if(!riskAlertWasShown(date,'daily-loss')){markRiskAlertShown(date,'daily-loss');showDailyRiskAlert(type,record.id,s)}
    return;
  }
  if(s.lossLimit!==null&&s.dailyNet>=2*s.lossLimit){
    if(!riskAlertWasShown(date,'daily-profit')){markRiskAlertShown(date,'daily-profit');showDailyRiskAlert('profit',record.id,s)}
    return;
  }
  if(s.maxTrades!==null&&s.dailyCount>s.maxTrades){
    if(!riskAlertWasShown(date,'daily-trades')){markRiskAlertShown(date,'daily-trades');showDailyRiskAlert('count',record.id,s)}
    return;
  }
  if(isEdit)return;
  const pnl=journalNumber(record.pl,null);
  if(pnl!==null&&pnl>0)showDailyRiskAlert('win',record.id,s);
  else if(pnl!==null&&pnl<0)showDailyRiskAlert('loss',record.id,s);
}
$('saveDailyRisk').addEventListener('click',saveDailyRiskSettings);
$('dailyTrail').addEventListener('change',()=>{dailyRiskSettings.trail=$('dailyTrail').checked?'1':'0';try{const s=JSON.parse(localStorage.getItem(DAILY_RISK_KEY)||'{}')||{};s.trail=dailyRiskSettings.trail;localStorage.setItem(DAILY_RISK_KEY,JSON.stringify(s))}catch(e){}renderJournal();run()});

$('toJournal').onclick=()=>{
  if(editingJournalId!==null)resetJournalForm();   // never overwrite a record that is being edited
  const p=x=>String(+x.toFixed(4));
  const ot=closeReq?openTrades.find(x=>x.id===closeReq):null;closeReq=null;
  if(ot){                                           // log the chosen trade (exit = current price)
    const tr=ot,tl=tr.legs.reduce((s,g)=>s+g.lots,0),avg=tr.legs.reduce((s,g)=>s+g.lots*g.entry,0)/tl,px=num('px');
    $('j_dir').value=tr.dir;$('j_vol').value=p(tl);$('j_entry').value=p(avg);$('j_sl').value=p(tr.sl);$('j_tp').value=p(tr.legs[0].tp);
    $('j_exit').value=(px>0&&pxUsableNow())?String(+px.toFixed(2)):'';
    jFromOpen=tr.id;
  }else if(last){$('j_dir').value=last.dir;$('j_vol').value=p(last.lots);$('j_entry').value=p(last.entry);$('j_sl').value=p(last.sl);$('j_tp').value=p(last.tp);jFromOpen=false}
  syncSegs();autoPL();
  if(editingJournalId===null&&jTimeAuto)jNowFill();else if(!$('j_date').value){$('j_date').value=localDateString();$('j_time').value=localTimeString()}
  show('journal');setTimeout(()=>$('j_exit').focus(),60);
};

FP.mod('js/pages/journal-chart.js');
