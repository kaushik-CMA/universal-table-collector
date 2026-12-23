/**
 * An IndexedDB wrapper powered by Dexie.js, attached to the global `UTC` namespace.
 * Manages atomic storage, retrieval, and cleanup of collected datasets and records.
 */
(function (global) {
    "use strict";

    // Ensure the global UTC namespace exists
    global.UTC = global.UTC || {};

    class DatabaseManager {
        /**
         * Initializes the Dexie database instance and defines the schema.
         */
        constructor(name = "UniversalCollectorDB") {
            if (!global.Dexie) {
                throw new Error("Dexie.js is not loaded.");
            }

            this.db = new global.Dexie(name);

            // Define object stores and indexed fields
            this.db.version(1).stores({
                records: "++id, collectorId, datasetId, [collectorId+datasetId]",
                collections: "id, collectorId, status"
            });
        }

        /** Opens the IndexedDB connection. */
        async init() {
            await this.db.open();
            return this;
        }

        /** Retrieves metadata for a specific dataset collection. */
        getCollection(collectorId, datasetId) {
            const id = `${collectorId}:${datasetId}`;
            return this.db.collections.get(id);
        }

        /**
         * Atomically saves a batch of rows and marks the collection as complete.
         * Prevents duplicate writes if the collection is already finalized.
         */
        async saveCollection(collectorId, datasetId, rows, metadata = {}) {
            const collectionId = `${collectorId}:${datasetId}`;
            const collectedAt = new Date().toISOString();

            return this.db.transaction(
                "rw",
                this.db.records,
                this.db.collections,
                async () => {
                    const existing = await this.db.collections.get(collectionId);

                    if (existing?.status === "complete") {
                        throw new Error("Collection already exists.");
                    }

                    // Format rows for bulk insertion
                    const records = rows.map(row => ({
                        collectorId,
                        datasetId,
                        metadata,
                        data: row,
                        collectedAt
                    }));

                    if (records.length) {
                        await this.db.records.bulkAdd(records);
                    }

                    // Save collection summary/status
                    await this.db.collections.put({
                        id: collectionId,
                        collectorId,
                        datasetId,
                        metadata,
                        recordCount: records.length,
                        status: "complete",
                        collectedAt
                    });

                    return {
                        collectionId,
                        recordCount: records.length,
                        status: "complete"
                    };
                }
            );
        }

        /** Fetches all individual records associated with a collector. */
        async getRecords(collectorId) {
            return this.db.records
                .where("collectorId")
                .equals(collectorId)
                .toArray();
        }

        /** Fetches all collection summaries associated with a collector. */
        async getCollections(collectorId) {
            return this.db.collections
                .where("collectorId")
                .equals(collectorId)
                .toArray();
        }

        /** Atomically deletes all records and collections for a given collector. */
        async clear(collectorId) {
            return this.db.transaction(
                "rw",
                this.db.records,
                this.db.collections,
                async () => {
                    await this.db.records
                        .where("collectorId")
                        .equals(collectorId)
                        .delete();

                    await this.db.collections
                        .where("collectorId")
                        .equals(collectorId)
                        .delete();
                }
            );
        }

        /** Closes the database connection. */
        async close() {
            this.db.close();
        }
    }

    // Expose DatabaseManager on the global namespace
    global.UTC.DatabaseManager = DatabaseManager;

})(globalThis);


/**
 * Defines a Dexie.js-backed DatabaseManager class under global.UTC for transactional storage, 
 * deduplication, and querying of collected datasets in IndexedDB."
 */