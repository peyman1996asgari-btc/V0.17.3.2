/* FOXPIPO — trade calculation core (calcTrade) — verified by tests, change only with tests
   file: js/logic/calc-core.js */
/* ===== هسته محاسبات / Core (unchanged, verified) ===== */
function calcTrade(p){
  const buy=p.dir==='buy';
  const fill=buy?p.entry+p.spread:p.entry;
  const dist=buy?fill-p.sl:p.sl+p.spread-p.entry;
  if(!(dist>0))return{error:'e_side'};
  const perLot=dist*p.contract+p.comm;
  let lots=Math.floor(p.riskUSD/perLot/p.step+1e-9)*p.step;lots=+lots.toFixed(8);
  let blocked=null;
  if(lots<p.min){lots=p.min;if(lots*perLot>p.riskUSD*1.0000001)blocked='e_min'}
  if(lots>p.max)lots=p.max;
  const tp=buy?fill+p.rr*dist:p.entry-p.rr*dist-p.spread;
  return{lots,dist,fill,actual:lots*perLot,tp,blocked,margin:lots*p.contract*p.entry/p.lev,profit:lots*p.rr*dist*p.contract-lots*p.comm};
}

FP.mod('js/logic/calc-core.js');
