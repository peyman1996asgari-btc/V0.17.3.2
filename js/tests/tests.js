/* FOXPIPO — built-in formula tests (drawer: Run formula tests)
   file: js/tests/tests.js */
/* ===== Tests ===== */
function tests(){
  const b={spread:0,comm:0,contract:100,min:0.01,max:100,step:0.01,lev:500,rr:2};const R=[];
  const ck=(n,a,e)=>R.push((Math.abs(a-e)<1e-6?'✅ ':'❌ ')+n+` → ${+a.toFixed(6)} (expected ${e})`);
  const ckf=(n,ok)=>R.push((ok?'✅ ':'❌ ')+n);
  let r;
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1990,riskUSD:10});ck('buy lots (risk 10$, stop 10$)',r.lots,0.01);ck('buy target (R2)',r.tp,2020);
  r=calcTrade({...b,dir:'sell',entry:2000,sl:2010,riskUSD:10});ck('sell target (R2)',r.tp,1980);ck('sell lots',r.lots,0.01);
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1999,riskUSD:10});ck('buy lots (stop 1$)',r.lots,0.10);
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1990,spread:0.5,riskUSD:105});ck('buy lots w/ spread',r.lots,0.10);ck('buy dist w/ spread',r.dist,10.5);
  r=calcTrade({...b,dir:'buy',entry:2000,sl:2010,riskUSD:10});ckf('wrong-side stop detected',r.error==='e_side');
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1990,comm:7,riskUSD:10});ck('commission -> min volume',r.lots,0.01);ckf('min-volume block detected',r.blocked==='e_min');
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1990,riskUSD:10});ck('margin estimate',r.margin,4);ck('potential profit (2R)',r.profit,20);
  r=calcTrade({...b,dir:'buy',entry:2000,sl:1980,riskUSD:200});ck('volume step rounding',r.lots,0.10);
  const tr={dir:'buy',spread:0.3,comm:0,contract:100,legs:[{lots:0.1,entry:2000}]};
  ck('open trade: buy P/L',openPL(tr,2010).sum,97);
  ck('open trade: sell P/L',openPL({...tr,dir:'sell'},1990).sum,97);
  ck('open trade: two legs',openPL({...tr,legs:[{lots:0.1,entry:2000},{lots:0.2,entry:1990}]},2000).sum,-3+(2000-1990.3)*100*0.2);
  const sb=jcBuild([{p:10},{p:-4},{p:6}],100);
  ck('chart: final equity',sb.eq,112);ck('chart: max drawdown',sb.dd,4);ck('chart: gross profit / loss',sb.gp/sb.gl,4);ck('chart: best trade',sb.best,10);ck('chart: worst trade',sb.worst,-4);
  ckf('chart: one trade is enough',jcBuild([{p:5}],100).pts.length===2);
  ck('trail risk: peak',trailRisk(100,[30],true).pk,130);ck('trail risk: 2% of peak',trailRisk(100,[30],true).base*0.02,2.6);
  ck('trail risk: used after 2.6$ loss',trailRisk(100,[30,-2.6],true).used,2.6);ck('trail off: profit not counted',trailRisk(100,[30,-2.6],false).used,0);
  ckf('auto-close: buy SL hit',levelHit('buy',1995,2010,1994.9).sl&&!levelHit('buy',1995,2010,1996).sl);
  ckf('auto-close: buy TP hit',levelHit('buy',1995,2010,2010.1).tp&&!levelHit('buy',1995,2010,2000).tp);
  ckf('auto-close: sell SL/TP hit',levelHit('sell',2005,1990,2005.2).sl&&levelHit('sell',2005,1990,1989.9).tp&&!levelHit('sell',2005,1990,2000).sl);
  const pass=R.filter(x=>x[0]==='✅').length;
  return `${pass}/${R.length} passed\n`+R.join('\n');
}

FP.mod('js/tests/tests.js');
