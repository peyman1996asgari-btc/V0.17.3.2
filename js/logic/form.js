/* FOXPIPO — calculator / settings / broker form builder
   file: js/logic/form.js */
/* ===== فرم / Form ===== */
const DEF_CS={std:100,cent:1};
const S=[
 ['s_acc',[['acc','sel','std',[['std','o_std'],['cent','o_cent']]],['bal','n',1000]]],
 ['s_broker',[['cs','n',100],['lev','n',500],['vmin','n',0.01],['vmax','n',100],['vstep','n',0.01],['comm','n',0]]],
 ['s_t1',[['dir','sel','buy',[['buy','o_buy'],['sell','o_sell']]],['spr','n',0.3],['e1','n',2000],['sl','n',1995],['rc','chips'],['rp','n',1],['rr','n',2],['rrc','chips'],['sim','chk']]],
 ['s_t2',[['e2on','chk'],['e2','n',''],['rp2','n',1],['rr2','n',2]]],
 ['s_d',[['dp','n',5],['du','n',0]]],
 ['s_livecfg',[['liveon','chk'],['liveauto','chk'],['openbtn','chk'],['autoclose','chk']]]
];
const lab=id=>`<label data-k="${id}"></label><i class="q" data-q="${id}">?</i><div class="help" data-h="${id}" hidden></div>`;
const CARD_IC={s_acc:'wallet',s_broker:'bank',s_t1:'target',s_t2:'layers',s_d:'calculator',s_livecfg:'pulse'};
function card([st,fs]){
 return `<div class="card" id="c_${st}"><h2>${CARD_IC[st]?`<i class="ic" data-ic="${CARD_IC[st]}"></i>`:''}<span data-k="${st}"></span></h2><div class="g">`+fs.map(([id,ty,v,o])=>{
   if(ty==='chips')return `<div class="chips full" id="${id}"></div>`;
   if(ty==='soon')return `<div class="full soon-row"><span data-k="${id}"></span><span class="soon"><span class="soon-ic">◷</span> Coming Soon</span></div>`;
   if(ty==='chk')return `<div class="full"><div class="chk"><input type="checkbox" id="${id}">${lab(id)}</div></div>`;
   if(ty==='sel')return `<div>${lab(id)}<select id="${id}">${o.map(([a,b])=>`<option value="${a}" data-k="${b}"></option>`).join('')}</select></div>`;
   return `<div>${lab(id)}<input id="${id}" inputmode="decimal" value="${v}"></div>`;
 }).join('')+`</div></div>`;
}
const byKey=k=>S.find(x=>x[0]===k);
const LIVEPX_HTML=`<div class="card livepx" id="c_s_live" data-st="none"><div class="lp-top"><span class="lp-sym"><i class="ic" data-ic="pulse"></i>XAU/USD</span><span class="lp-state" id="lpState"></span></div><div class="lp-price" id="lpPrice">—</div><div class="lp-meta" id="lpMeta"></div><div class="lp-edit"><div><label for="px" data-k="px_manual"></label><input id="px" inputmode="decimal" value=""></div><button type="button" class="lp-refresh" id="pxFetch"><i class="ic" data-ic="refresh"></i></button></div><div class="sub" id="pxStatus" style="margin:8px 0 0"></div><div class="sub" data-k="px_source" style="margin:4px 0 0"></div></div>`;
 $('calc-forms').innerHTML=LIVEPX_HTML+['s_t1','s_t2'].map(k=>card(byKey(k))).join('');
$('settings-forms').innerHTML=['s_d'].map(k=>card(byKey(k))).join('');
 $('settings-live').innerHTML=card(byKey('s_livecfg'));
$('broker-forms').innerHTML=['s_acc','s_broker'].map(k=>card(byKey(k))).join('');
function syncSegs(){document.querySelectorAll('.seg').forEach(g=>{const v=$(g.dataset.for).value;g.querySelectorAll('button').forEach(b=>{const on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})})}
function initSegs(){['dir','j_dir'].forEach(id=>{const sel=$(id),g=document.createElement('div');g.className='seg';g.dataset.for=id;g.setAttribute('role','group');
  g.innerHTML='<button type="button" class="buy" data-v="buy" data-k="seg_buy"></button><button type="button" class="sell" data-v="sell" data-k="seg_sell"></button>';
  g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(sel.value!==b.dataset.v){sel.value=b.dataset.v;sel.dispatchEvent(new Event('change',{bubbles:true}))}syncSegs()});
  sel.hidden=true;sel.insertAdjacentElement('afterend',g)})}
initSegs();

function chips(el,arr,inp,fm){arr.forEach(v=>{const b=document.createElement('button');b.className='chip';b.textContent=fm(v);b.dataset.v=v;b.onclick=()=>{$(inp).value=v;run();saveSettings()};$(el).appendChild(b)})}
chips('rc',[1,2,3,5,10],'rp',v=>v+'%');chips('rrc',[1,1.5,2,3,4],'rr',v=>'1:'+v);

document.addEventListener('click',e=>{const q=e.target.closest('.q');if(q){const h=document.querySelector(`[data-h="${q.dataset.q}"]`);if(h)h.hidden=!h.hidden}});

FP.mod('js/logic/form.js');
