// ==UserScript==
// @name         UTC - Basic Collector
// @namespace    utc
// @version      0.2
// @match        https://www.tradestat.commerce.gov.in/*
// @require      https://cdn.jsdelivr.net/npm/dexie@4.0.11/dist/dexie.min.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/core/EventEmitter.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/database/DatabaseManager.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/core/TableCollector.js
// @require      https://raw.githubusercontent.com/kaushik-CMA/universal-table-collector/main/src/ui/CollectorUI.js
// @grant        none
// ==/UserScript==

(async function () {
    "use strict";

    function getSelectedOption(id) {
        const select = document.getElementById(id);

        if (!select) {
            throw new Error(`Element not found: ${id}`);
        }

        const option = select.options[select.selectedIndex];

        return {
            value: select.value,
            label: option.textContent.trim()
        };
    }

    const collector = new UTC.TableCollector({
        id: "tradestat-monthly",

        match: {
            table: "#example1"
        },

        metadata: () => ({
            report: "region-wise-export",

            month: getSelectedOption("rwexddMonth").value,
            monthName: getSelectedOption("rwexddMonth").label,

            year: getSelectedOption("rwexddYear").value,

            region: getSelectedOption("rwexComcode").value,
            regionName: getSelectedOption("rwexComcode").label,

            reportValue: getSelectedOption("rwexddReportVal").value,
            reportValueName: getSelectedOption("rwexddReportVal").label,

            yearType: getSelectedOption("rwexddReportYear").value,
            yearTypeName: getSelectedOption("rwexddReportYear").label
        })
    });

    await collector.init();

    const ui = new UTC.CollectorUI(collector);
    ui.mount();

})();