/* FOXPIPO — page markup: journal page
   file: views/journal.view.js */
mountView(`
      <!-- JOURNAL -->
      <section id="view-journal" class="view" hidden>
        <div id="jStorageWarning" class="alert warn" role="alert" hidden></div>
        <section class="card" id="c_risk_sum">
          <div class="jhead">
            <h2><i class="ic" data-ic="shield"></i><span data-k="risk_sum_title"></span></h2>
            <button type="button" class="btn ghost sm" id="riskGoSettings"><i class="ic" data-ic="settings"></i><span data-k="risk_goset"></span></button>
          </div>
          <div id="dailyRiskSummary" aria-live="polite"></div>
        </section>
        <div class="card">
          <h2><i class="ic" data-ic="bars"></i><span data-k="j_stats"></span></h2>
          <div class="stats" id="jstats"></div>
        </div>
        <div class="card">
          <h2><i class="ic" data-ic="trend"></i><span data-k="jc_title"></span></h2>
          <div class="chips" id="jcChips" style="margin-bottom:8px"></div>
          <div class="cap" id="jcCap"></div>
          <div id="jChart" style="direction:ltr"></div>
          <div class="jc-info" id="jcInfo" aria-live="polite" hidden></div>
          <div class="stats" id="jcKpi" style="margin-top:10px"></div>
        </div>
        <div class="card" id="j_new">
          <h2><i class="ic" data-ic="plus"></i><span data-k="j_new"></span></h2>
          <div class="g">
            <div>
              <label data-k="j_date"></label><input id="j_date" type="date" />
            </div>
            <div>
              <label data-k="j_time"></label><input id="j_time" type="time" />
            </div>
            <div class="full jnow">
              <span class="risk-footnote" id="jTimeHint" style="margin:0"></span>
              <button type="button" class="btn ghost sm" id="jNow"><i class="ic" data-ic="clock"></i><span data-k="j_now"></span></button>
            </div>
            <div>
              <label data-k="j_sym"></label><input id="j_sym" value="XAUUSD" />
            </div>
            <div>
              <label data-k="j_dir"></label
              ><select id="j_dir">
                <option value="buy" data-k="o_buy"></option>
                <option value="sell" data-k="o_sell"></option>
              </select>
            </div>
            <div>
              <label data-k="j_vol"></label
              ><input id="j_vol" inputmode="decimal" />
            </div>
            <div>
              <label data-k="j_entry"></label
              ><input id="j_entry" inputmode="decimal" />
            </div>
            <div>
              <label data-k="j_exit"></label
              ><input id="j_exit" inputmode="decimal" />
            </div>
            <div>
              <label data-k="j_sl"></label
              ><input id="j_sl" inputmode="decimal" />
            </div>
            <div>
              <label data-k="j_tp"></label
              ><input id="j_tp" inputmode="decimal" />
            </div>
            <div class="full">
              <label data-k="j_pl"></label
              ><input id="j_pl" inputmode="decimal" />
              <div class="risk-footnote" id="j_pl_hint" style="margin:4px 0 0"></div>
            </div>
            <div>
              <label data-k="j_comm"></label
              ><input id="j_comm" inputmode="decimal" value="0" />
            </div>
            <div>
              <label data-k="j_swap"></label
              ><input id="j_swap" inputmode="decimal" value="0" />
            </div>
            <div>
              <label data-k="j_result"></label
              ><select id="j_result">
                <option value="profit" data-k="j_res_profit"></option>
                <option value="loss" data-k="j_res_loss"></option>
                <option value="be" data-k="j_res_be"></option>
              </select>
            </div>
            <div class="full">
              <label data-k="j_note"></label
              ><input id="j_note" maxlength="300" />
            </div>
          </div>
          <div class="btnrow" style="margin-top:10px">
            <button class="btn gold" id="jSave"><i class="ic" data-ic="save"></i><span id="jSaveTxt" data-k="j_save"></span></button>
            <button
              class="btn ghost"
              id="jCancelEdit"
              data-k="j_cancel"
              hidden
            ></button>
          </div>
          <div id="jMsg" class="ok-alert" hidden></div>
        </div>
        <div class="card">
          <div class="jhead">
            <h2><i class="ic" data-ic="book"></i><span data-k="j_list"></span></h2>
            <button
              class="btn ghost sm"
              id="jDelAll"
              data-k="j_delall"
            ></button>
          </div>
          <div id="jList"></div>
        </div>
      </section>
`);

FP.mod('views/journal.view.js');
