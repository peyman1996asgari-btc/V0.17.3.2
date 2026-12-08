/* FOXPIPO — page markup: settings page
   file: views/settings.view.js */
mountView(`
      <!-- SETTINGS -->
      <section id="view-settings" class="view" hidden>
        <div id="settings-forms"></div>
        <section class="card" aria-labelledby="dailyRiskHeading">
          <h2 id="dailyRiskHeading"><i class="ic" data-ic="shield"></i><span data-k="risk_title"></span></h2>
          <p class="risk-intro" data-k="risk_intro"></p>
          <div class="g">
            <div>
              <label data-k="risk_initial"></label
              ><input id="dailyInitialBalance" inputmode="decimal" readonly />
              <div class="risk-footnote" data-k="risk_initial_hint" style="margin:4px 0 0"></div>
            </div>
            <div>
              <label data-k="risk_per_trade"></label
              ><input id="dailyPerTradePct" inputmode="decimal" />
            </div>
            <div>
              <label data-k="risk_loss_mode"></label
              ><select id="dailyLossMode">
                <option value="percent" data-k="risk_percent"></option>
                <option value="amount" data-k="risk_amount"></option>
              </select>
            </div>
            <div>
              <label data-k="risk_loss_limit"></label
              ><input id="dailyLossLimit" inputmode="decimal" />
            </div>
            <div>
              <label data-k="risk_target_mode"></label
              ><select id="dailyTargetMode">
                <option value="percent" data-k="risk_percent"></option>
                <option value="amount" data-k="risk_amount"></option>
              </select>
            </div>
            <div>
              <label data-k="risk_target"></label
              ><input id="dailyTarget" inputmode="decimal" />
            </div>
            <div class="full">
              <label data-k="risk_max_trades"></label
              ><input id="dailyMaxTrades" inputmode="numeric" />
            </div>
            <div class="full"><div class="chk"><input type="checkbox" id="dailyTrail" /><label for="dailyTrail" data-k="risk_trail"></label></div><div class="risk-footnote" data-k="h_risk_trail" style="margin:4px 0 0"></div></div>
          </div>
          <div class="btnrow" style="margin-top:10px">
            <button
              class="btn gold"
              id="saveDailyRisk"
              type="button"
              data-k="risk_save"
            ></button>
          </div>
          <div id="dailyRiskMsg" class="ok-alert" hidden></div>
        </section>
        <div id="settings-live"></div>
        <div class="card" id="c_look">
          <h2><i class="ic" data-ic="palette"></i><span data-k="s_look"></span></h2>
          <label data-k="set_lang"></label>
          <div class="chips" id="langChips"></div>
        </div>
        <div class="btnrow">
          <button class="btn gold" id="saveBtn"><i class="ic" data-ic="save"></i><span data-k="save"></span></button>
          <button class="btn ghost" id="resetBtn" data-k="reset"></button>
        </div>
        <div id="saveMsg" class="ok-alert" hidden></div>
      </section>
`);

FP.mod('views/settings.view.js');
