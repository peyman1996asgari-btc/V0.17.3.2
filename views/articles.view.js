/* FOXPIPO v0.17.3 — page markup: one article (reader). The list lives on the home page (views/calc.view.js -> #homeArticles)
   file: views/articles.view.js */
mountView(`
      <!-- ARTICLE READER -->
      <section id="view-article" class="view" hidden>
        <article class="art-read" id="artReader"></article>
        <div class="btnrow"><button class="btn ghost" type="button" data-nav="home"><span data-k="art_back"></span></button></div>
      </section>
`);

FP.mod('views/articles.view.js');
