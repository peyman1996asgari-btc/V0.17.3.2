/* FOXPIPO v0.17.3 — articles on the home page (latest + archive) and the article reader
   file: js/ui/articles.js   styles: css/articles.css   views: views/articles.view.js   content: content/articles/ -> content/content.js
   Add an article with NO code change: put  NN-name.<image>  and  NN-name.txt  in content/articles/ (docs/CONTENT.md), then run tools/build-content.py
   (the GitHub workflow content-index.yml does it for you). The highest number is the latest article; the others go to the archive. */
function artList(){const A=(FP.content&&FP.content.articles)||[];return A.slice().sort((a,b)=>b.n-a.n)}
function artText(a){const x=a[lang]||{},fa=a.fa||a.en||{};return{title:x.title||fa.title||a.name,summary:x.summary||fa.summary||'',body:x.body||fa.body||''}}
function artDate(s){if(!s)return'';try{const d=new Date(s+'T12:00:00');if(isNaN(d))return s;return d.toLocaleDateString(lang==='fa'?'fa-IR':lang==='ar'?'ar':'en-US',{year:'numeric',month:'long',day:'numeric'})}catch(e){return s}}
function artHtml(src){
  const out=[];let ul=false;
  String(src||'').split('\n').forEach(raw=>{
    const s=raw.trim();
    if(!s){if(ul){out.push('</ul>');ul=false}return}
    if(s.startsWith('## ')){if(ul){out.push('</ul>');ul=false}out.push('<h3>'+esc(s.slice(3))+'</h3>');return}
    if(s.startsWith('- ')){if(!ul){out.push('<ul>');ul=true}out.push('<li>'+esc(s.slice(2))+'</li>');return}
    if(ul){out.push('</ul>');ul=false}
    out.push('<p>'+esc(s)+'</p>');
  });
  if(ul)out.push('</ul>');
  return out.join('');
}
function renderArticles(){
  const box=$('homeArticles');if(!box)return;
  const L=artList();
  if(!L.length||!FP.config.app.articlesOnHome){box.innerHTML='';return}
  const f=L[0],ft=artText(f),rest=L.slice(1);
  box.innerHTML=`<h2 class="art-h" id="artHomeTitle">${esc(t('art_title'))}</h2>
    <article class="art-feat" data-art="${f.n}">
      ${f.image?`<img class="art-img" src="${esc(f.image)}" alt="" loading="lazy" decoding="async" width="1200" height="675" />`:''}
      <div class="art-body"><span class="art-tag">${esc(t('art_latest'))}</span><h3 class="art-title">${esc(ft.title)}</h3>
        <p class="art-sum">${esc(ft.summary)}</p><span class="art-date">${esc(artDate(f.date))}</span>
        <button class="btn hero-cta" type="button" data-art="${f.n}">${esc(t('art_read'))}</button></div>
    </article>
    <div class="art-arch"><h2 class="art-h">${esc(t('art_archive'))}</h2>
      ${rest.length?rest.map(a=>{const x=artText(a);return`<button class="art-row" type="button" data-art="${a.n}">${a.image?`<img src="${esc(a.image)}" alt="" loading="lazy" decoding="async" />`:''}<span><b>${esc(x.title)}</b><small>${esc(artDate(a.date))}</small></span></button>`}).join(''):`<p class="art-empty">${esc(t('art_empty'))}</p>`}
    </div>`;
}
function openArticle(n){
  const a=artList().find(x=>x.n===Number(n));if(!a)return;
  const x=artText(a);
  $('artReader').innerHTML=`${a.image?`<img class="art-img" src="${esc(a.image)}" alt="" width="1200" height="675" />`:''}<div class="art-in"><h1>${esc(x.title)}</h1><span class="art-date" style="margin:0 0 12px">${esc(artDate(a.date))}</span>${artHtml(x.body)}</div>`;
  $('artReader').dataset.n=a.n;
  show('article');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-art]');if(b&&b.closest('#homeArticles'))openArticle(b.dataset.art)});
function refreshArticleView(){const r=$('artReader');if(r&&r.dataset.n&&!$('view-article').hidden)openArticle(r.dataset.n)}

FP.mod('js/ui/articles.js');
