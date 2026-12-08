/* FOXPIPO — localStorage save/load + settings migration
   file: js/core/storage.js */
/* ===== storage ===== */
function sv(k,v){try{localStorage.setItem('bitpey_'+k,v)}catch(e){}}
function ld(k){try{return localStorage.getItem('bitpey_'+k)}catch(e){return null}}
const FIELDS=['acc','bal','cs','lev','vmin','vmax','vstep','comm','dir','spr','e1','sl','rp','rr','sim','e2on','e2','rp2','rr2','dp','du','liveon','px','liveauto','openbtn','autoclose'];
const DEF={acc:'std',bal:'1000',cs:'100',lev:'500',vmin:'0.01',vmax:'100',vstep:'0.01',comm:'0',dir:'buy',spr:'0.3',e1:'',sl:'',rp:'1',rr:'2',sim:false,e2on:false,e2:'',rp2:'1',rr2:'2',dp:'5',du:'0',liveon:true,px:'',liveauto:false,openbtn:true,autoclose:true};
function applyDefaults(){Object.entries(DEF).forEach(([id,v])=>{const el=$(id);if(!el)return;if(el.type==='checkbox')el.checked=v;else el.value=v})}
function collect(){const o={};FIELDS.forEach(id=>{const el=$(id);if(!el)return;o[id]=el.type==='checkbox'?el.checked:el.value});o.lang=lang;o.e2m=e2m;o.ver=3;return o}
function saveSettings(msg){try{localStorage.setItem('bitpey_settings',JSON.stringify(collect()))}catch(e){}if(msg)flash('saveMsg','saved_ok')}
function loadSettings(){
  let o=null;try{o=JSON.parse(localStorage.getItem('bitpey_settings')||'null')}catch(e){o=null}
  if(o){
    FIELDS.forEach(id=>{const el=$(id);if(!el||!(id in o))return;if(el.type==='checkbox')el.checked=!!o[id];else el.value=o[id]});
    if(!(o.ver>=3)){$('liveon').checked=true;$('openbtn').checked=true}   // v0.16.6.1: live card + open-trade button on by default
    // Validate persisted preferences before they reach rendering code.
    if(LANGS[o.lang])lang=o.lang;
    e2m=!!o.e2m;
    try{localStorage.removeItem('bitpey_theme')}catch(e){}   // v0.17.3: light theme removed; drop the old key
  }else{
    const lLang=ld('lang');
    if(LANGS[lLang])lang=lLang;
  }
}
function flash(id,key){const e=$(id);e.textContent=t(key);e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,2600)}

FP.mod('js/core/storage.js');
