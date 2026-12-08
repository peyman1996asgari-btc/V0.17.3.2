/* FOXPIPO — page markup: placeholder pages (education, live chart, sessions, collaboration, strategy)
   file: views/dev.view.js */
mountView(`
      <section id="view-edu" class="view" hidden></section><section id="view-lchart" class="view" hidden></section><section id="view-sess" class="view" hidden><div class="sess-alert" id="sessAlert" role="alert" hidden></div><div id="sessMount"></div><div class="btnrow"><button class="btn ghost" type="button" data-nav="home"><span data-k="art_back"></span></button></div></section><section id="view-collab" class="view" hidden></section><section id="view-strat" class="view" hidden></section>
`);

FP.mod('views/dev.view.js');
