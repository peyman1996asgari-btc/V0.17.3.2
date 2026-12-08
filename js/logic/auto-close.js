/* FOXPIPO — auto close at SL/TP -> journal
   file: js/logic/auto-close.js */
/* ===== v0.16.6 Auto-close at SL / TP -> journal ===== */
function levelHit(dir,sl,tp,px){const buy=dir==='buy';return{sl:buy?px<=sl:px>=sl,tp:buy?px>=tp:px<=tp}}   // pure
function toast(text,kind){const e=$('toast');e.textContent=text;e.className='toast '+(kind||'');e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,4200)}
function autoRecord(tr,idx,level,kind){
  const legs=idx.map(i=>tr.legs[i]),buy=tr.dir==='buy',lots=legs.reduce((s,g)=>s+g.lots,0),avg=legs.reduce((s,g)=>s+g.lots*g.entry,0)/lots;
  const gross=legs.reduce((s,g)=>s+(buy?level-(g.entry+tr.spread):g.entry-(level+tr.spread))*tr.contract*g.lots,0);
  const comm=tr.comm*lots,net=gross-comm,d=localDateString(),tm=localTimeString(),r2=x=>String(+x.toFixed(2));
  return{date:d,time:tm,sym:'XAUUSD',dir:tr.dir,vol:String(+lots.toFixed(4)),entry:r2(avg),exit:r2(level),sl:r2(tr.sl),tp:r2(legs[0].tp),grossPl:gross,commission:comm,swap:0,pl:net,result:net>0?'profit':net<0?'loss':'be',note:t(kind==='sl'?'auto_note_sl':'auto_note_tp'),timestampUtc:localTradeTimestamp(d,tm),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,updatedAt:new Date().toISOString(),auto:kind};
}
function logAuto(rec){const records=jLoad();if(journalStorageError)return false;records.push({...rec,id:journalId(records),created:Date.now()});return jStore(records)}
function autoCloseCheck(px){
  if(!$('autoclose').checked||!(px>0)||!pxUsableNow()||!openTrades.length)return;
  let changed=false,lastRec=null;const notes=[];
  openTrades.slice().forEach(tr=>{
    const buy=tr.dir==='buy',slHit=levelHit(tr.dir,tr.sl,tr.legs[0].tp,px).sl;
    if(tr.armSL&&slHit){                                    // stop loss: every leg closes at the SL level
      const rec=autoRecord(tr,tr.legs.map((g,i)=>i),tr.sl,'sl');
      if(!logAuto(rec))return;
      lastRec=rec;notes.push([tr,rec,'sl']);openTrades=openTrades.filter(x=>x.id!==tr.id);trOpen.delete(tr.id);changed=true;return;
    }
    if(!slHit&&!tr.armSL){tr.armSL=true;changed=true}
    if(!Array.isArray(tr.armTP))tr.armTP=[];
    const done=[];
    tr.legs.forEach((g,i)=>{const hit=levelHit(tr.dir,tr.sl,g.tp,px).tp;if(hit){if(tr.armTP[i]){const rec=autoRecord(tr,[i],g.tp,'tp');if(logAuto(rec)){lastRec=rec;notes.push([tr,rec,'tp']);done.push(i)}}}else if(!tr.armTP[i]){tr.armTP[i]=true;changed=true}});
    if(done.length){
      changed=true;
      if(done.length===tr.legs.length){openTrades=openTrades.filter(x=>x.id!==tr.id);trOpen.delete(tr.id)}
      else{tr.armTP=tr.armTP.filter((v,i)=>!done.includes(i));tr.legs=tr.legs.filter((g,i)=>!done.includes(i));tr.risk=tr.legs.reduce((s,g)=>s+(g.risk||0),0)}
    }
  });
  if(!changed)return;
  saveOpen();
  if(lastRec){
    notes.forEach(([tr,rec,kind])=>toast(`${t(tr.dir==='buy'?'o_buy':'o_sell')} ${rec.vol} ${t('unit')} ${t('auto_toast_'+kind)}: ${rec.pl>=0?'+':''}${f(rec.pl,2)}$ · ${t('auto_toast_log')}`,rec.pl>=0?'ok':'bad'));
    if(!$('view-journal').hidden)renderJournal();
    try{checkDailyRiskAlerts(lastRec,true)}catch(e){}      // limit alerts only (no win/loss pop-up)
  }
  run();
}
function run(){runCore();renderOpenTrade();updateOpenUi();updateLivePx()}

FP.mod('js/logic/auto-close.js');
