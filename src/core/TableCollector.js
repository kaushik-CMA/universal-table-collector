(function (global) {
    "use strict";

    global.UTC = global.UTC || {};

    class TableCollector extends global.UTC.EventEmitter {

        constructor(config) {

            super();

            if (!config?.id) {
                throw new Error("Collector ID is required.");
            }

            if (!config?.match?.table) {
                throw new Error("Table selector is required.");
            }

            this.config = config;

            this.database = new global.UTC.DatabaseManager(
                config.database || "UniversalCollectorDB"
            );

            this.initialized = false;
        }

        async init() {

            await this.database.init();

            this.initialized = true;

            this.emit("initialized", {
                collectorId: this.config.id
            });

            return this;
        }

        // ---------------------------------
        // Detection
        // ---------------------------------

        async detect() {

            if (!this.initialized) {
                throw new Error("Collector not initialized.");
            }

            const match = this.config.match;

            // URL matching
            if (
                match.url &&
                !match.url.test(location.href)
            ) {
                return {
                    matched: false,
                    status: "url-mismatch"
                };
            }

            // Table matching
            const table = document.querySelector(match.table);

            if (!table) {
                return {
                    matched: false,
                    status: "not-found"
                };
            }

            // Extract headers
            const headerCells = table.querySelectorAll(
                "thead th"
            );

            const headers = Array.from(headerCells)
                .map(cell => cell.textContent.trim());

            // Schema validation
            const expected = match.columns || [];

            const normalize = value =>
                String(value).trim().toLowerCase();

            const actualNormalized = headers.map(normalize);

            const missing = expected.filter(
                column => !actualNormalized.includes(normalize(column))
            );

            if (missing.length) {

                const result = {
                    matched: false,
                    status: "schema-mismatch",
                    missingColumns: missing
                };

                this.emit("detected", result);

                return result;
            }

            // ----------------------------------
            // Resolve metadata
            // ----------------------------------

            let metadata = typeof this.config.metadata === "function"
                ? await this.config.metadata()
                : this.config.metadata;

            // Metadata is optional.
            if (metadata == null) {
                metadata = {};
            }

            // Metadata must be an object.
            if (
                typeof metadata !== "object" ||
                Array.isArray(metadata)
            ) {
                throw new Error("Metadata must be an object.");
            }

            // ----------------------------------
            // Resolve dataset identity
            // ----------------------------------

            let datasetId;

            if (typeof this.config.datasetId === "function") {

                // Custom dataset identity takes priority.
                datasetId = await this.config.datasetId(metadata);

                if (
                    typeof datasetId !== "string" ||
                    !datasetId.trim()
                ) {
                    throw new Error(
                        "Custom datasetId must return a non-empty string."
                    );
                }

            } else {

                const keys = Object.keys(metadata);

                if (keys.length === 0) {

                    // No metadata: use default dataset.
                    datasetId = "default";

                } else {

                    // Metadata exists: create stable identity.
                    const sortedMetadata = keys
                        .sort()
                        .reduce((result, key) => {
                            result[key] = metadata[key];
                            return result;
                        }, {});

                    datasetId = JSON.stringify(sortedMetadata);
                }
            }
            // ----------------------------------
            // Check existing collection
            // ----------------------------------

            const existing = await this.database.getCollection(
                this.config.id,
                datasetId
            );

            const result = {
                matched: true,
                eligible: !existing,
                status: existing ? "already-collected" : "ready",
                table,
                headers,
                metadata,
                datasetId,
                existing
            };

            this.emit("detected", result);

            return result;
        }

        // ---------------------------------
        // Extraction
        // ---------------------------------

        extract(table, headers) {

            if (typeof this.config.extract === "function") {
                return this.config.extract(table, headers);
            }

            const rows = [];

            const tableRows = table.querySelectorAll("tbody tr");

            tableRows.forEach(tr => {

                const cells = Array.from(
                    tr.querySelectorAll("td")
                );

                if (!cells.length) return;

                const row = {};

                headers.forEach((header, index) => {
                    row[header] = cells[index]?.textContent.trim() ?? "";
                });

                rows.push(row);

            });

            return rows;
        }

        // ---------------------------------
        // Collection
        // ---------------------------------

        async collect() {

            const detection = await this.detect();

            if (!detection.matched || !detection.eligible) {
                return detection;
            }

            this.emit("collecting", {
                collectorId: this.config.id,
                metadata: detection.metadata
            });

            try {

                let rows = this.extract(
                    detection.table,
                    detection.headers
                );

                // Optional filtering
                if (typeof this.config.filter === "function") {
                    rows = rows.filter(row =>
                        this.config.filter(row, detection.metadata)
                    );
                }

                // Optional transformation
                if (typeof this.config.transform === "function") {
                    rows = rows.map(row =>
                        this.config.transform(row, detection.metadata)
                    );
                }

                const result = await this.database.saveCollection(
                    this.config.id,
                    detection.datasetId,
                    rows,
                    detection.metadata
                );

                this.emit("collected", result);

                return result;

            } catch (error) {

                this.emit("error", error);

                throw error;
            }
        }

        // ---------------------------------
        // Retrieval
        // ---------------------------------

        async getData() {
            return this.database.getRecords(this.config.id);
        }

        // ---------------------------------
        // JSON Export
        // ---------------------------------

        async export() {

            const records = await this.getData();

            const collections = await this.database.getCollections(
                this.config.id
            );

            return {
                collectorId: this.config.id,
                exportedAt: new Date().toISOString(),
                collections,
                records
            };
        }

        async clear() {
            return this.database.clear(this.config.id);
        }

    }

    global.UTC.TableCollector = TableCollector;

})(globalThis);