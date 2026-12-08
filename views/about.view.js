/* FOXPIPO — page markup: about page
   file: views/about.view.js */
mountView(`
      <!-- ABOUT / COMING SOON -->
      <section id="view-about" class="view" hidden>
        <div class="card">
          <h2><i class="ic" data-ic="flask"></i><span data-k="cs_title"></span></h2>
          <div id="csList"></div>
        </div>
        <div class="card">
          <h2><i class="ic" data-ic="info"></i><span data-k="about_title"></span></h2>
          <p
            data-k="about_text"
            style="color:var(--mu);font-size:13px;margin:0 0 8px"
          ></p>
          <div class="row"><span>Developer</span><b>bitpey</b></div>
          <div class="row"><span data-k="ver_l"></span><b>v${FP.version}</b></div>
        </div>
      </section>
`);

FP.mod('views/about.view.js');
