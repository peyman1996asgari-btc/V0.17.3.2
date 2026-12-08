/* FOXPIPO — language engine (languages themselves live in js/i18n/lang.<code>.js)
   file: js/i18n/i18n.js */
const LANGS={},T={};
function registerLang(code,meta,dict){LANGS[code]=Object.assign({code},meta);T[code]=dict}
let lang='fa';
const t=k=>{const d=T[lang]||T.fa||{};if(d[k]!==undefined)return d[k];const f=T.fa;return f&&f[k]!==undefined?f[k]:k};
const isRtl=()=>!!(LANGS[lang]&&LANGS[lang].dir==='rtl');
const pick3=(fa,en,ar)=>lang==='ar'?(ar!==undefined?ar:en):lang==='fa'?fa:en;   // short inline text in three languages
function setLang(code){if(!LANGS[code]||code===lang)return;lang=code;sv('lang',lang);saveSettings();applyLang()}
function toggleLang(){const c=Object.keys(LANGS);setLang(c[(c.indexOf(lang)+1)%c.length])}
function renderLangChips(){const b=$('langChips');if(b)b.innerHTML=Object.keys(LANGS).map(c=>`<button type="button" class="chip" data-lang="${c}">${esc(LANGS[c].name)}</button>`).join('')}

FP.mod('js/i18n/i18n.js');
