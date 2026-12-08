/* FOXPIPO — simulated open trades (many at once, hedge, close)
   file: js/logic/open-trades.js */
/* ===== Simulated open trade (in progress) ===== */
let openTrades=[],lastSnap=null,lastErr=null,jFromOpen=null,closeReq=null;const MAX_OPEN=20,trOpen=new Set();
try{const o=JSON.parse(ld('open')||'null');const arr=Array.isArray(o)?o:(o&&typeof o==='object'?[o]:[]);   // migration: v0.16.3 stored one object, now an array
  openTrades=arr.filter(x=>x&&Array.isArray(x.legs)&&x.legs.length&&x.legs.every(g=>g.lots>0&&isFinite(g.entry))).map((x,i)=>({...x,id:x.id||String(x.at||Date.now())+'-'+i})).slice(0,MAX_OPEN)}catch(e){}
function saveOpen(){try{if(openTrades.length)localStorage.setItem('bitpey_open',JSON.stringify(openTrades));else localStorage.removeItem('bitpey_open')}catch(e){}}
function openPL(tr,px){          // pure: live P/L of a snapshot at price px
  let sum=0;const legs=tr.legs.map(g=>{const buy=tr.dir==='buy',p=((buy?px-(g.entry+tr.spread):g.entry-(px+tr.spread))*tr.contract-tr.comm)*g.lots;sum+=p;return p});
  return{sum,legs};
}
const moneyU=u=>$('acc').value==='cent'?`${f(u,2)}$ (${f(u*100,0)} ${t('cents')})`:`${f(u,2)}$`;
function renderOpenTrade(){
  const box=$('openOut');
  if(!openTrades.length){box.innerHTML='';return}
  const px=num('px'),liveOn=$('liveon').checked,ok=liveOn&&px>0&&pxUsableNow();
  let tot=0,nb=0,ns=0,lb=0,ls=0;
  const row=(a,b,c='')=>`<div class="row"><span>${a}</span><b class="${c}">${b}</b></div>`;
  const rows=openTrades.slice().reverse().map(tr=>{
    const buy=tr.dir==='buy',lots=tr.legs.reduce((s,g)=>s+g.lots,0),avg=tr.legs.reduce((s,g)=>s+g.lots*g.entry,0)/lots,tp=tr.legs[0].tp;
    if(buy){nb++;lb+=lots}else{ns++;ls+=lots}
    const hm=new Date(tr.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});
    let pl='<span class="tr-pl mu">—</span>',bar='',cls='',al='',det='';
    if(ok){
      const r=openPL(tr,px),R=tr.risk>0?r.sum/tr.risk:0;tot+=r.sum;
      pl=`<span class="tr-pl ${r.sum>=0?'ok':'bad'}">${r.sum>=0?'+':''}${f(r.sum,2)}$</span>`;
      const span=buy?tp-tr.sl:tr.sl-tp,cl=v=>Math.max(0,Math.min(100,v)),pos=span>0?cl((buy?px-tr.sl:tr.sl-px)/span*100):0,en=span>0?cl((buy?avg-tr.sl:tr.sl-avg)/span*100):0;
      bar=`<div class="tr-bar"><i style="left:${en}%"></i><i class="tr-px" style="left:${pos}%"></i></div>`;
      const slHit=buy?px<=tr.sl:px>=tr.sl,tpHit=buy?px>=tp:px<=tp;
      if(slHit){cls=' hit-sl';al=`<div class="alert bad">${t('open_sl_hit')}</div>`}else if(tpHit){cls=' hit-tp';al=`<div class="alert warn">${t('open_tp_hit')}</div>`}
      det=row('P/L',(r.sum>=0?'+':'')+moneyU(r.sum),r.sum>=0?'ok':'bad')+row('R',(R>=0?'+':'')+f(R,2));
    }
    tr.legs.forEach((g,i)=>{det+=row(tr.legs.length>1?`${t('open_entry')} ${i+1}`:t('open_entry'),`${f(g.entry,2)} · ${f(g.lots,2)} ${t('unit')}`)});
    det+=($('autoclose').checked?row(t('ot_auto'),(tr.armSL?t('ot_auto_on'):t('ot_auto_wait')),tr.armSL?'ok':''):'')+row(t('open_cur'),px>0?f(px,2):'—')+row(t('open_sl'),f(tr.sl,2),'bad')+row(t('open_tp'),tr.legs.map(g=>f(g.tp,2)).join(' / '),'ok');
    return `<details class="trc ${buy?'b':'s'}${cls}" data-id="${tr.id}"${trOpen.has(tr.id)?' open':''}><summary><span class="tr-dir">${t(buy?'o_buy':'o_sell')}</span><span class="tr-main"><b>${f(lots,2)} ${t('unit')}</b><small>@ ${f(avg,2)} · ${hm}</small></span>${pl}<button type="button" class="tr-x" data-open="journal" data-id="${tr.id}">${t('ot_close')}</button></summary><div class="trc-b">${bar}${al}${det}<div class="btnrow" style="margin-top:8px"><button type="button" class="btn ghost" data-open="cancel" data-id="${tr.id}">${icn('close')}<span>${t('open_cancel')}</span></button></div></div></details>`;
  }).join('');
  const hedge=nb&&ns?`<span class="tr-hedge">${t('ot_hedge')} ${f(lb,2)}/${f(ls,2)}</span>`:'';
  box.innerHTML=`<div class="card open" id="c_open"><div class="open-h"><span class="open-dot"></span><b>${t('ot_title')} (${openTrades.length})</b>${hedge}<span class="tr-tot ${tot>=0?'ok':'bad'}">${ok?(tot>=0?'+':'')+f(tot,2)+'$':''}</span></div>${liveOn&&!ok?`<div class="alert warn">${t('open_nopx')}</div>`:''}${rows}</div>`;
}
$('openOut').addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.id){if(d.open)trOpen.add(d.dataset.id);else trOpen.delete(d.dataset.id)}},true);
function updateOpenUi(){$('openRow').hidden=!($('openbtn').checked&&openTrades.length<MAX_OPEN)}
function closeOpenTrade(id,clear){          // remove one trade; clear=true after journaling: when none is left the trade boxes go back to empty
  openTrades=openTrades.filter(x=>x.id!==id);trOpen.delete(id);if(jFromOpen===id)jFromOpen=null;saveOpen();
  if(clear&&!openTrades.length){['e1','sl','e2'].forEach(k=>$(k).value='');$('e2on').checked=false;e2m=false;saveSettings()}
  run()}
function startTrade(dir){
  if(openTrades.length>=MAX_OPEN){flash('openMsg','ot_max');return}
  $('dir').value=dir;syncSegs();runCore();          // recompute for the chosen direction
  if(!lastSnap){flash('openMsg',lastErr||'open_invalid');return}
  if(lastSnap.blocked){flash('openMsg','open_blocked');return}
  {const nt={...lastSnap,at:Date.now(),id:Date.now().toString(36)+Math.random().toString(36).slice(2,6)},p0=num('px'),ok0=p0>0&&pxUsableNow(),by=nt.dir==='buy';
    nt.armSL=ok0&&(by?p0>nt.sl:p0<nt.sl);nt.armTP=nt.legs.map(g=>ok0&&(by?p0<g.tp:p0>g.tp));openTrades.push(nt)}saveOpen();
  saveSettings();run();const c=$('c_open');if(c)c.scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth',block:'start'});
}
$('openBuy').onclick=()=>startTrade('buy');$('openSell').onclick=()=>startTrade('sell');
$('openOut').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;e.preventDefault();
  if(b.dataset.open==='cancel'){if(confirm(t('open_confirm_cancel')))closeOpenTrade(b.dataset.id)}
  else{closeReq=b.dataset.id;$('toJournal').click()}});

FP.mod('js/logic/open-trades.js');
