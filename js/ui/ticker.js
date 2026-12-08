/* FOXPIPO v0.17.3 — thin live price bar at the very top (XAU/USD + BTC)
   file: js/ui/ticker.js   styles: css/ticker.css   markup: <div id="ticker"> in index.html
   - Prices are REAL, never mock: XAU/USD uses the same source and the same validation as the price card (GOLD_API in js/logic/price-feed.js);
     BTC uses public spot endpoints (Coinbase, Binance as fallback). If a source fails the bar shows the last value with an amber/red dot.
   - Auto refresh: XAU every 60 s (re-uses the price card's fresh value if it has one), BTC every 30 s, and again when the tab becomes visible.
   - The bar has a free area (#tkMsgs) for future scrolling notes (session times, tips). Use:
       FP.ticker.add('london','London session opens 10:00')   FP.ticker.remove('london')   -> shown as a slow ticker line, no other code needed. */
const TKR=(function(){
  const S={xau:{p:null,at:0,st:'wait'},btc:{p:null,at:0,st:'wait'}},msgs=[];let timers=[],started=false;
  const BTC_SRC=[
    {url:'https://api.coinbase.com/v2/prices/BTC-USD/spot',pick:j=>Number(j&&j.data&&j.data.amount)},
    {url:'https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT',pick:j=>Number(j&&j.price)}
  ];
  async function getJSON(url,ms){const c=new AbortController(),to=setTimeout(()=>c.abort(),ms||10000);try{const r=await fetch(url,{method:'GET',cache:'no-store',signal:c.signal,headers:{'Accept':'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(to)}}
  function paint(key,idv,idd){
    const o=S[key],el=$(idv),dot=$(idd);if(!el)return;
    const prev=el.dataset.p?+el.dataset.p:null;
    el.textContent=o.p>0?f(o.p,2):'—';
    if(o.p>0&&prev!==null&&o.p!==prev){el.classList.remove('up','down');void el.offsetWidth;el.classList.add(o.p>prev?'up':'down')}
    if(o.p>0)el.dataset.p=o.p;
    if(dot){dot.className='tk-dot '+o.st;dot.title=o.st}
  }
  function stateOf(o){return o.p>0&&Date.now()-o.at<=180000?'live':(o.p>0?'stale':'err')}
  async function xau(){
    try{
      if(typeof pxSource!=='undefined'&&pxSource==='feed'&&Date.now()-goldLastAt<55000&&num('px')>0){S.xau.p=num('px');S.xau.at=goldLastAt;S.xau.st='live';paint('xau','tkXau','tkXauDot');return}
      const d=await getJSON(GOLD_API,12000),price=Number(d.spot_usd_oz),stamp=Date.parse(d.updated_at||d.price_as_of||'');
      if(!Number.isFinite(price)||price<100||price>100000||!Number.isFinite(stamp))throw new Error('Invalid price payload');
      const age=(Date.now()-stamp)/1000;
      if(d.data_state&&(d.data_state.status==='unavailable'||d.data_state.status==='stale')||d.stale===true||age>180||age< -60){S.xau.st=S.xau.p>0?'stale':'err'}
      else{S.xau.p=price;S.xau.at=Date.now();S.xau.st='live'}
    }catch(e){S.xau.st=stateOf(S.xau)==='live'?'live':(S.xau.p>0?'stale':'err')}
    paint('xau','tkXau','tkXauDot');
  }
  async function btc(){
    for(const s of BTC_SRC){
      try{const p=s.pick(await getJSON(s.url));if(Number.isFinite(p)&&p>100&&p<10000000){S.btc.p=p;S.btc.at=Date.now();S.btc.st='live';paint('btc','tkBtc','tkBtcDot');return}}catch(e){}
    }
    S.btc.st=S.btc.p>0?'stale':'err';paint('btc','tkBtc','tkBtcDot');
  }
  function renderMsgs(){
    const box=$('tkMsgs');if(!box)return;
    box.hidden=!msgs.length;
    if(!msgs.length){box.innerHTML='';return}
    const line=msgs.map(m=>'<span>'+esc(m.text)+'</span>').join('');
    box.innerHTML='<div class="tk-run" style="--n:'+msgs.length+'">'+line+line+'</div>';
  }
  function start(){
    if(started||!$('ticker'))return;started=true;
    xau();btc();
    timers.push(setInterval(xau,60000),setInterval(btc,30000));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(Date.now()-S.xau.at>30000)xau();if(Date.now()-S.btc.at>20000)btc()}});
    renderMsgs();
  }
  return{
    start,state:S,refresh(){xau();btc()},
    add(id,text){const i=msgs.findIndex(m=>m.id===id);if(i>=0)msgs[i].text=text;else msgs.push({id,text});renderMsgs()},
    remove(id){const i=msgs.findIndex(m=>m.id===id);if(i>=0){msgs.splice(i,1);renderMsgs()}}
  };
})();
function initTicker(){TKR.start()}
FP.ticker=TKR;

FP.mod('js/ui/ticker.js');
