/* FOXPIPO — page markup: calculator / home page
   file: views/calc.view.js
   v0.17.3.2: the picture is fully clear on top, text + title + button sit BELOW it. Banners = a scroll-snap strip (scroll / swipe / wheel / arrow keys; no previous/next buttons), built from content/ by js/ui/hero-banner.js;
            articles + archive section under the menu (js/ui/articles.js). */
mountView(`
      <!-- CALCULATOR / HOME -->
      <section id="view-calc" class="view">
        <section class="hero-slider" id="heroSlider" role="region" aria-roledescription="carousel" aria-label="بنرهای فاکس‌پیپو" tabindex="0">
          <div class="hero-frame" id="heroFrame">
            <div class="hero-track" id="heroTrack"></div>
            <div class="hero-bar"><span class="hero-hint" id="heroHint"></span><div class="hero-dots" id="heroDots" aria-label="انتخاب بنر"></div><span class="hero-hint" aria-hidden="true"></span></div>
          </div>
        </section>
        <div class="mq-stage" id="mqStage"><nav class="mq" id="mq"><div class="mq-track" id="mqTrack"></div></nav><div class="fox-layer" id="foxLayer"></div></div>
        <section class="art-home" id="homeArticles" aria-labelledby="artHomeTitle"></section>
      </section>
`);

FP.mod('views/calc.view.js');
