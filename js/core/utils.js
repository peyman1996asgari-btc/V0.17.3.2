/* FOXPIPO — DOM helpers, escaping, number parsing/formatting
   file: js/core/utils.js */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tf=(k,o)=>t(k).replace(/\{(\w+)\}/g,(_,x)=>o&&o[x]!==undefined?o[x]:'');
const FA='۰۱۲۳۴۵۶۷۸۹',AR='٠١٢٣٤٥٦٧٨٩';
const normNum=s=>{s=(s==null?'':String(s)).replace(/[۰-۹]/g,d=>FA.indexOf(d)).replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[٫,]/g,'.').trim();return s===''?NaN:parseFloat(s)};
const num=id=>normNum($(id).value);
const f=(x,d=2)=>isFinite(x)?x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';

FP.mod('js/core/utils.js');
