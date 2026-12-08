/* FOXPIPO — XAU/USD live price feed (XAUS)
   file: js/logic/price-feed.js */
/* ===== Global XAU/USD spot feed (XAUS) ===== */
const GOLD_API='https://xaus.com/api/v1/spot?compact=1';
const GOLD_MAX_AGE=180000;          // price older than 3 min is not used in P/L
let goldFeedTimer=null,goldLastAt=0,goldRequestBusy=false,pxSource=null; // pxSource: null | 'feed' | 'manual'
let goldStatusKey='',goldStatusExtra='';
function setGoldStatus(key,extra=''){goldStatusKey=key;goldStatusExtra=extra;refreshGoldStatus()}
function refreshGoldStatus(){const el=$('pxStatus');if(!el||!goldStatusKey)return;el.dataset.k=goldStatusKey;el.textContent=goldStatusKey==='px_status_ok'?'':t(goldStatusKey)+goldStatusExtra;el.classList.toggle('lp-err',goldStatusKey==='px_status_error'||goldStatusKey==='px_status_stale')}
function pxUsableNow(){
  if(pxSource==='feed')return(Date.now()-goldLastAt)<=GOLD_MAX_AGE;
  if(pxSource==='manual')return true;
  return !$('liveauto').checked;     // saved manual price is fine; with auto ON wait for the first feed price
}
/* restore the time of the last feed price so a reload never treats an old feed price as fresh */
{const at=Number(ld('pxat'));if(at>0){pxSource='feed';goldLastAt=at}}
let liveTicks=[];try{liveTicks=(JSON.parse(ld('ticks')||'[]')||[]).filter(x=>x&&x.p>0&&Date.now()-x.t<216e5)}catch(e){}
function pushTick(p){const n=Date.now();if(liveTicks.length&&n-liveTicks[liveTicks.length-1].t<20000)return;liveTicks.push({t:n,p});if(liveTicks.length>240)liveTicks.shift();sv('ticks',JSON.stringify(liveTicks));const j=$('view-journal');if(j&&!j.hidden&&jcRange==='live')renderJChart()}
async function fetchGoldPrice(){
  if(goldRequestBusy)return;goldRequestBusy=true;$('pxFetch').classList.add('spin');setGoldStatus('px_status_loading');
  try{
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
    let response;try{response=await fetch(GOLD_API,{method:'GET',cache:'no-store',signal:controller.signal,headers:{'Accept':'application/json'}})}finally{clearTimeout(timeout)}
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();const price=Number(data.spot_usd_oz);const stamp=Date.parse(data.updated_at||data.price_as_of||'');
    if(!Number.isFinite(price)||price<100||price>100000||!Number.isFinite(stamp))throw new Error('Invalid price payload');
    const age=(Date.now()-stamp)/1000;
    if(data.data_state?.status==='unavailable'||data.data_state?.status==='stale'||data.stale===true||age>180||age< -60){setGoldStatus('px_status_stale');run();return}
    $('px').value=price.toFixed(2);pxSource='feed';goldLastAt=Date.now();sv('pxat',String(goldLastAt));pushTick(price);
    setGoldStatus('px_status_ok',' · '+new Date(stamp).toLocaleTimeString());run();saveSettings();autoCloseCheck(price);
  }catch(err){setGoldStatus('px_status_error');run()}
  finally{goldRequestBusy=false;$('pxFetch').classList.remove('spin')}
}
function updateGoldFeed(){if(goldFeedTimer){clearInterval(goldFeedTimer);goldFeedTimer=null}if($('liveauto')?.checked){fetchGoldPrice();goldFeedTimer=setInterval(fetchGoldPrice,60000)}}
$('pxFetch').addEventListener('click',fetchGoldPrice);
$('px').addEventListener('input',()=>{pxSource='manual';goldLastAt=0;sv('pxat','')});   // typing a price = manual price
$('liveauto').addEventListener('change',()=>{saveSettings();updateGoldFeed();run()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('liveauto').checked&&Date.now()-goldLastAt>30000)fetchGoldPrice()});

FP.mod('js/logic/price-feed.js');
