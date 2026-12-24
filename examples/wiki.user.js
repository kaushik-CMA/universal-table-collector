// ==UserScript==
// @name         UTC - Basic Collector
// @namespace    utc
// @version      0.1
// @match        https://en.wikipedia.org/*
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
        id: "tradestat-monthly",

        match: {
            table: "YOUR_TABLE_SELECTOR"
        },

        metadata: () => ({
            month: "SELECTED_MONTH",
            year: "SELECTED_YEAR",
            region: "SELECTED_REGION"
        })
    });

    await collector.init();

    const ui = new UTC.CollectorUI(collector);
    ui.mount();

})();