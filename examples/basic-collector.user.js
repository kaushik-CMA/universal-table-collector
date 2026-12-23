// ==UserScript==
// @name         UTC - Basic Collector
// @namespace    utc
// @version      0.1
// @match        https://vat.goa.gov.in/vatsoft/*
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

    const collector = new UTC.TableCollector({

        id: "test-collector",

        match: {
            table: "#GridMain",

            columns: [
                "No Of Invoices",
                "Taxable Value"
            ]
        }

    });

    await collector.init();

    collector.on("detected", result => {
        console.log("[UTC] Detection:", result.status);
    });

    collector.on("collected", result => {
        console.log("[UTC] Collection completed:", result);
    });

    const result = await collector.detect();

    if (result.eligible) {
        await collector.collect();
    }

})();