/* FOXPIPO — journal list: today / yesterday / week / month / history
   file: js/pages/journal-list.js */
/* ===== Journal list: today / yesterday open, everything older folded into History ===== */
const jOpenState=new Map();
const dayShift=n=>{const d=new Date();return localDateString(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))};
function jItemHtml(r){
  const p=journalNumber(r.pl,null),cls=p===null?'':p>0?'ok':p<0?'bad':'';
  const pnl=p===null?'—':`${p>0?'+':''}${f(p,2)}$`;
  const dateLabel=`${esc(r.date||'—')}${r.time?` · ${esc(r.time)}`:''}`;
  const fees=(r.commission||r.swap)?`<div class="jmeta">${esc(t('j_comm_label'))}: ${f(r.commission,2)}$ · ${esc(t('j_swap_label'))}: ${f(r.swap,2)}$</div>`:'';
  return `<div class="jitem"><div class="jrow1"><b>${esc(r.sym||'—')} · <span class="${r.dir==='buy'?'ok':'bad'}">${t(r.dir==='buy'?'o_buy':'o_sell')}</span></b><b class="${cls}">${pnl}</b></div>`
    +`<div class="jmeta">${dateLabel} · ${esc(t('j_vol'))}: ${esc(r.vol||'—')} · ${esc(r.entry||'—')} → ${esc(r.exit||'—')} · SL ${esc(r.sl||'—')} / TP ${esc(r.tp||'—')}</div>`
    +fees+(r.note?`<div class="jnote">📝 ${esc(r.note)}</div>`:'')
    +`<div class="jact"><button class="btn ghost sm" data-edit="${esc(r.id)}">${icn('edit')}<span>${esc(t('j_edit'))}</span></button><button class="btn ghost sm" data-del="${esc(r.id)}">${icn('trash')}<span>${esc(t('j_del'))}</span></button></div></div>`;
}
function jGroupsHtml(a){
  const today=dayShift(0),yday=dayShift(-1);
  const sorted=a.slice().sort((x,y)=>String(y.date||'').localeCompare(String(x.date||''))||String(y.time||'').localeCompare(String(x.time||''))||(Number(y.created)||0)-(Number(x.created)||0));
  const groups=new Map();sorted.forEach(r=>{const k=r.date||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
  const net=arr=>arr.reduce((s,r)=>s+(journalNumber(r.pl,null)||0),0);
  const summary=(label,arr)=>{const n=net(arr);return `<summary><span class="jg-t">${label}</span><span class="jg-m">${arr.length} ${esc(t('j_trades_word'))}</span><b class="${n>0?'ok':n<0?'bad':''}">${n>0?'+':''}${f(n,2)}$</b></summary>`};
  const grp=(id,label,arr,openDef,cls)=>{const open=jOpenState.has(id)?jOpenState.get(id):openDef;return `<details class="jg ${cls||''}" data-jg="${esc(id)}"${open?' open':''}>${summary(label,arr)}<div class="jg-b">${arr.map(jItemHtml).join('')}</div></details>`};
  let h='';
  h+=groups.has(today)?grp('d:'+today,esc(t('j_today')),groups.get(today),true):`<div class="sub" style="margin:2px 0 10px">${esc(t('j_today_empty'))}</div>`;
  if(groups.has(yday))h+=grp('d:'+yday,esc(t('j_yday')),groups.get(yday),false);
  const wkA=dayShift(-7),moA=dayShift(-30),rest=[...groups.keys()].filter(k=>k!==today&&k!==yday);
  const bucket=(id,label,keys)=>{if(!keys.length)return'';const all=keys.flatMap(k=>groups.get(k));const open=jOpenState.has(id)?jOpenState.get(id):false;
    return `<details class="jg hist" data-jg="${id}"${open?' open':''}>${summary(`${icn('folder')} ${esc(label)}`,all)}<div class="jg-b">${keys.map(k=>grp('d:'+k,esc(k||t('j_nodate')),groups.get(k),false)).join('')}</div></details>`};
  h+=bucket('wk',t('j_week'),rest.filter(k=>k&&k>=wkA));
  h+=bucket('mo',t('j_month'),rest.filter(k=>k&&k<wkA&&k>=moA));
  h+=bucket('hist',t('j_hist'),rest.filter(k=>!k||k<moA));
  return h;
}
$('jList').addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.jg)jOpenState.set(d.dataset.jg,d.open)},true);

FP.mod('js/pages/journal-list.js');
