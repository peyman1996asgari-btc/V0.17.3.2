/* FOXPIPO — main calculation + render (run)
   file: js/logic/run.js */
/* ===== اجرا / Run ===== */
let last=null;
function runCore(){
  syncSegs();
  if(!e2m){const m=(num('e1')+num('sl'))/2;$('e2').value=isFinite(m)?String(+m.toFixed(2)):''}
  const cent=$('acc').value==='cent';
  const out=[];const al=(c,k)=>out.push(`<div class="alert ${c}">${t(k)}</div>`);const wr=(c,k,o)=>out.push(`<div class="alert ${c}">${tf(k,o)}</div>`);
  const bl=document.querySelector('[data-k="bal"]');if(bl)bl.textContent=t('bal')+' '+(cent?t('balc'):t('bald'));
  document.querySelectorAll('#rc .chip').forEach(c=>c.classList.toggle('on',+c.dataset.v===num('rp')));
  document.querySelectorAll('#rrc .chip').forEach(c=>c.classList.toggle('on',+c.dataset.v===num('rr')));
  const balRaw=num('bal'),bal=cent?balRaw/100:balRaw;
  const base={dir:$('dir').value,spread:num('spr')||0,comm:num('comm')||0,contract:num('cs'),min:num('vmin'),max:num('vmax'),step:num('vstep'),lev:num('lev')||1,sl:num('sl')};
  if([bal,base.contract,base.min,base.max,base.step,base.sl,num('e1'),num('rp'),num('rr')].some(x=>!isFinite(x)||x<=0)){$('out').innerHTML=`<div class="alert warn">${t('e_fill')}</div>`;last=null;lastSnap=null;lastErr='e_fill';return}
  const sim=$('sim').checked,rp=num('rp');
  if(rp>10&&!sim)al('bad','e_10');
  if(rp>=10)al('warn','e_10w');
  const money=u=>cent?`${f(u,2)}$ (${f(u*100,0)} ${t('cents')})`:`${f(u,2)}$`;
  const t1=calcTrade({...base,entry:num('e1'),riskUSD:bal*rp/100,rr:num('rr')});
  if(t1.error){$('out').innerHTML=`<div class="alert bad">${t(t1.error)}</div>`;last=null;lastSnap=null;lastErr=t1.error;return}
  last={dir:base.dir,lots:t1.lots,entry:num('e1'),sl:num('sl'),tp:t1.tp};
  const rows=(r,title,rpc)=>{
    let h=`<div class="card"><h2>${title}</h2>`;
    if(r.blocked)h+=`<div class="alert bad">${t(r.blocked)}</div>`;
    const x=(a,b,c='')=>h+=`<div class="row"><span>${a}</span><b class="${c}">${b}</b></div>`;
    x(t('lots'),f(r.lots,2)+' '+t('unit'),'ok');x(t('ra'),money(bal*rpc/100));x(t('loss'),money(r.actual),'bad');
    x(t('rpct'),f(r.actual/bal*100,2)+'%');x(t('dist'),f(r.dist,2)+' $');x(t('tp'),f(r.tp,2),'ok');x(t('pf'),money(r.profit),'ok');x(t('mg'),money(r.margin));
    if(r.margin>bal)h+=`<div class="alert bad">${t('e_mg')}</div>`;
    return h+'</div>'};
  let total=t1.actual,blocked=!!t1.blocked;const act=[[t1,t('lp'),num('e1')]];
  let html=rows(t1,t('r1'),rp);
  if($('e2on').checked){
    const e1=num('e1');let e2=num('e2');if(!isFinite(e2))e2=(e1+base.sl)/2;
    const rp2=num('rp2'),rr2=num('rr2');
    if(!(rp2>0)||!(rr2>0))al('warn','e_2');
    else{const t2=calcTrade({...base,entry:e2,riskUSD:bal*rp2/100,rr:rr2});
      if(t2.error)al('bad',t2.error);
      else{html+=rows(t2,t('r2')+f(e2,2)+')',rp2);act.push([t2,t('lp2'),e2]);total+=t2.actual;blocked=blocked||!!t2.blocked;
        html+=`<div class="card"><div class="row"><span>${t('tot')}</span><b class="bad">${money(total)} (${f(total/bal*100,2)}%)</b></div></div>`;
        if(total/bal*100>10&&!sim)al('bad','e_tot')}}}
  lastErr=null;
  lastSnap={dir:base.dir,spread:base.spread,comm:base.comm,contract:base.contract,sl:base.sl,risk:total,blocked,legs:act.map(([r,nm,en],i)=>({lots:r.lots,entry:en,tp:r.tp,risk:r.actual}))};
  let dhtml='',lhtml='';const dp=num('dp'),du=num('du')||0;
  if(dp>0){
    const cap=bal*dp/100,rem=cap-du,n=t1.actual>0?Math.floor(Math.max(rem,0)/t1.actual):0;
    let d=`<div class="card"><h2>${t('dh')}</h2>`;
    const x=(a,b,c='')=>d+=`<div class="row"><span>${a}</span><b class="${c}">${b}</b></div>`;
    x(t('dcap'),money(cap));x(t('dused'),money(du)+` (${f(du/cap*100,0)}%)`);x(t('dthis'),money(total));x(t('drem'),money(rem),rem<0?'bad':'ok');x(t('dn'),n);
    d+='</div>';
    if(rem<=0)al('bad','e_stop');else if(du+total>cap+1e-9)wr('bad','w_day',{a:money(total),b:money(Math.max(rem,0))});
    dhtml=d}
  {const allowed=bal*rp/100,pct1=t1.actual/bal*100;
    if(t1.actual>allowed*1.0000001)wr('bad','w_big',{lots:f(t1.lots,2),loss:money(t1.actual),pct:f(pct1,2),ra:money(allowed)});
    if(base.spread>0&&t1.dist<3*base.spread)wr('warn','w_tight',{d:f(t1.dist,2)});
    if(rp>3&&rp<10)wr('warn','w_hi',{rp:f(rp,2)});
    let js=null;try{js=dailyRiskSnapshot(jLoad())}catch(e){}
    const pt=js?journalNumber(dailyRiskSettings.perTradePct,null):null;
    if(pt&&pct1>pt+1e-9)wr('warn','w_pt',{pct:f(pct1,2),lim:f(pt,2)});
    if(js&&js.lossLimit!==null&&total>js.remaining+1e-9)wr('bad','w_jday',{a:money(total),b:money(js.remaining)});
    if(js&&js.maxTrades!==null&&js.dailyCount>=js.maxTrades)wr('warn','w_cnt',{n:js.dailyCount,m:js.maxTrades})}
  $('out').innerHTML=out.join('')+(blocked?`<div class="alert bad">${t('e_ill')}</div>`:'')+dhtml+html+lhtml;
}

FP.mod('js/logic/run.js');
