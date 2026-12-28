// ==UserScript==
// @name         UTC - TDS Collector
// @namespace    utc
// @version      0.2
// @match        https://gstprime2.nic.in/*
// @require      https://cdn.jsdelivr.net/npm/dexie@4.0.11/dist/dexie.min.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/core/EventEmitter.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/database/DatabaseManager.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/core/TableCollector.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/ui/CollectorUI.js
// @grant        none
// ==/UserScript==

(async function () {
    "use strict";

    // ----------------------------------
    // Read URL metadata
    // ----------------------------------

    const params = new URLSearchParams(location.search);

    const returnPeriod = params.get("convert_ret_period");

    const gstin = params.get("gstin");

    if (!returnPeriod || !gstin) {
        console.log("[UTC TDS] Required query parameters missing.", {
            returnPeriod,
            gstin
        });
        return;
    }


    // ----------------------------------
    // Initialize collector
    // ----------------------------------

    const collector = new UTC.TableCollector({
        id: "gst-tds-collector",

        match: {
            table: "#GridViewTDS"
        },

        metadata: () => ({
            returnPeriod: returnPeriod,
            GSTIN: gstin
        })
    });

    await collector.init();

    // ----------------------------------
    // Mount UI
    // ----------------------------------

    const ui = new UTC.CollectorUI(collector);
    ui.mount();

    console.log("[UTC TDS] Collector initialized.", {
        returnPeriod,
        gstin
    });

})();