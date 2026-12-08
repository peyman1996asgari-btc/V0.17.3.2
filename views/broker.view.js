/* FOXPIPO — page markup: broker settings page
   file: views/broker.view.js */
mountView(`
      <!-- BROKER SETTINGS -->
      <section id="view-broker" class="view" hidden>
        <div id="broker-forms"></div>
        <div class="btnrow"><button class="btn gold" id="saveBrokerBtn"><i class="ic" data-ic="save"></i><span data-k="save"></span></button></div>
        <div id="brokerMsg" class="ok-alert" hidden></div>
      </section>
`);

FP.mod('views/broker.view.js');
