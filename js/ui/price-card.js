/* FOXPIPO — live price card
   file: js/ui/price-card.js */
/* ===== Live price card ===== */
let lpPrev=null,lpStateNow='';
function pxState(){
  const px=num('px');if(!(px>0))return'none';
  if(pxSource==='feed')return pxUsableNow()?'live':'stale';
  if(pxSource==='manual')return'manual';
  return $('liveauto').checked?'stale':'manual';
}
function updateLivePx(){
  const card=$('c_s_live');if(!card)return;
  card.hidden=!$('liveon').checked;
  const st=pxState(),px=num('px');lpStateNow=st;card.dataset.st=st;
  $('lpState').textContent=t('px_st_'+st);
  const pe=$('lpPrice');pe.textContent=px>0?f(px,2):'—';
  if(px>0&&lpPrev!==null&&px!==lpPrev){pe.classList.remove('up','down');void pe.offsetWidth;pe.classList.add(px>lpPrev?'up':'down')}
  lpPrev=px>0?px:null;
  $('lpMeta').textContent=(pxSource==='feed'&&goldLastAt)?t('px_meta_feed')+' · '+new Date(goldLastAt).toLocaleTimeString([],{hour12:false}):(px>0&&st==='manual'?t('px_meta_manual'):'');
}
setInterval(()=>{if(pxState()!==lpStateNow)run();else updateLivePx()},5000);

FP.mod('js/ui/price-card.js');
