/* FOXPIPO — page markup: Trading Lab (all trade tools moved here from the home page in v0.17.2)
   file: views/lab.view.js
   The ids inside (calc-forms, out, openOut, openRow, openBuy, openSell, toJournal, openMsg) are unchanged, so the calculator logic is untouched. */
mountView(`
      <!-- TRADING LAB -->
      <section id="view-lab" class="view" hidden>
        <h2 class="lab-title"><i class="ic" data-ic="calculator"></i><span data-k="nav_lab"></span></h2>
        <div id="openOut"></div>
        <div id="calc-forms"></div>
        <div id="out"></div>
        <div class="card" id="openRow" hidden>
          <div class="open-cap" data-k="open_hint"></div>
          <div class="btnrow" style="margin:8px 0 0">
            <button class="btn obuy" id="openBuy"><i class="ic" data-ic="arrowup"></i><span data-k="open_buy"></span></button>
            <button class="btn osell" id="openSell"><i class="ic" data-ic="arrowdown"></i><span data-k="open_sell"></span></button>
          </div>
        </div>
        <div class="btnrow">
          <button class="btn gold" id="toJournal"><i class="ic" data-ic="book"></i><span data-k="j_add"></span></button>
        </div>
        <div id="openMsg" class="alert bad" hidden></div>
      </section>
`);

FP.mod('views/lab.view.js');
