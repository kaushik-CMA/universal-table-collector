
(function (global) {
    "use strict";

    global.UTC = global.UTC || {};

    class CollectorUI {

        constructor(collector, options = {}) {

            if (!collector) {
                throw new Error("A TableCollector instance is required.");
            }

            this.collector = collector;

            this.options = {
                position: "bottom-right",
                observe: true,
                ...options
            };

            this.root = null;
            this.collectButton = null;
            this.exportButton = null;
            this.statusText = null;

            this.observer = null;
            this.refreshTimer = null;

            this.state = "not-found";
            this.mounted = false;

            this.unsubscribers = [];
        }

        // -----------------------------
        // Mount interface
        // -----------------------------

        mount() {

            if (this.mounted) return this;

            this.createInterface();

            document.body.appendChild(this.root);

            this.mounted = true;

            this.subscribeEvents();

            this.refresh();

            if (this.options.observe) {
                this.observeDOM();
            }

            return this;
        }

        // -----------------------------
        // Create DOM interface
        // -----------------------------

        createInterface() {

            const root = document.createElement("div");

            root.id = "utc-collector-ui";

            Object.assign(root.style, {
                position: "fixed",
                zIndex: "999999",
                bottom: "20px",
                right: "20px",
                width: "230px",
                padding: "12px",
                background: "#ffffff",
                color: "#222222",
                border: "1px solid #cccccc",
                borderRadius: "10px",
                boxShadow: "0 3px 15px rgba(0,0,0,.2)",
                fontFamily: "Arial, sans-serif",
                fontSize: "13px",
                display: "none"
            });

            const title = document.createElement("div");
            title.textContent = "Universal Table Collector";

            Object.assign(title.style, {
                fontWeight: "bold",
                marginBottom: "8px"
            });

            const status = document.createElement("div");

            Object.assign(status.style, {
                marginBottom: "10px",
                color: "#555555"
            });

            const collectButton = document.createElement("button");

            collectButton.textContent = "Collect Table";

            const exportButton = document.createElement("button");

            exportButton.textContent = "Export JSON";

            [collectButton, exportButton].forEach(button => {

                Object.assign(button.style, {
                    width: "100%",
                    padding: "8px",
                    marginTop: "5px",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer"
                });

            });

            collectButton.style.background = "#16a34a";
            collectButton.style.color = "#ffffff";

            exportButton.style.background = "#e5e7eb";
            exportButton.style.color = "#222222";

            collectButton.addEventListener("click", () => {
                this.collect();
            });

            exportButton.addEventListener("click", () => {
                this.export();
            });

            root.append(
                title,
                status,
                collectButton,
                exportButton
            );

            this.root = root;
            this.statusText = status;
            this.collectButton = collectButton;
            this.exportButton = exportButton;
        }

        // -----------------------------
        // Event subscriptions
        // -----------------------------

        subscribeEvents() {

            this.unsubscribers.push(

                this.collector.on("collecting", () => {
                    this.setState("collecting");
                }),

                this.collector.on("collected", () => {
                    this.setState("already-collected");
                }),

                this.collector.on("error", error => {
                    console.error("[UTC UI]", error);
                    this.setState("error");
                })

            );
        }

        // -----------------------------
        // Detection
        // -----------------------------

        async refresh() {

            try {

                const result = await this.collector.detect();

                if (!this.mounted) return;

                if (!result.matched) {

                    if (result.status === "schema-mismatch") {
                        this.setState("schema-mismatch");
                    } else {
                        this.setState("not-found");
                    }

                    return;
                }

                this.setState(
                    result.eligible
                        ? "ready"
                        : "already-collected"
                );

            } catch (error) {

                console.error("[UTC UI] Detection failed", error);

                this.setState("error");
            }
        }

        // -----------------------------
        // State management
        // -----------------------------

        setState(state) {

            this.state = state;

            const states = {

                "not-found": {
                    visible: false,
                    text: "Waiting for matching table",
                    color: "#777777",
                    disabled: true
                },

                "schema-mismatch": {
                    visible: true,
                    text: "Table schema mismatch",
                    color: "#d97706",
                    disabled: true
                },

                "ready": {
                    visible: true,
                    text: "Matching table detected",
                    color: "#16a34a",
                    disabled: false
                },

                "already-collected": {
                    visible: true,
                    text: "Already collected",
                    color: "#dc2626",
                    disabled: true
                },

                "collecting": {
                    visible: true,
                    text: "Collection in progress...",
                    color: "#2563eb",
                    disabled: true
                },

                "error": {
                    visible: true,
                    text: "An error occurred",
                    color: "#d97706",
                    disabled: false
                }

            };

            const current = states[state] || states.error;

            this.root.style.display =
                current.visible ? "block" : "none";

            this.statusText.textContent = current.text;
            this.statusText.style.color = current.color;

            this.collectButton.disabled = current.disabled;

            this.collectButton.style.opacity =
                current.disabled ? "0.5" : "1";

            this.collectButton.style.background = current.color;
        }

        // -----------------------------
        // Collection action
        // -----------------------------

        async collect() {

            if (this.state !== "ready" && this.state !== "error") {
                return;
            }

            try {

                await this.collector.collect();

            } catch (error) {

                console.error("[UTC UI] Collection failed", error);

                this.setState("error");
            }
        }

        // -----------------------------
        // JSON export
        // -----------------------------

        async export() {

            try {

                const data = await this.collector.export();

                const blob = new Blob(
                    [JSON.stringify(data, null, 2)],
                    { type: "application/json" }
                );

                const url = URL.createObjectURL(blob);

                const anchor = document.createElement("a");

                anchor.href = url;

                anchor.download =
                    `${this.collector.config.id}.json`;

                document.body.appendChild(anchor);

                anchor.click();

                anchor.remove();

                setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 1000);

            } catch (error) {

                console.error("[UTC UI] Export failed", error);

                this.setState("error");
            }
        }

        // -----------------------------
        // Observe dynamic tables
        // -----------------------------

        observeDOM() {

            this.observer = new MutationObserver(mutations => {

                const relevant = mutations.some(mutation => {

                    return !this.root.contains(mutation.target);

                });

                if (!relevant) return;

                clearTimeout(this.refreshTimer);

                this.refreshTimer = setTimeout(() => {
                    this.refresh();
                }, 300);

            });

            this.observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }

        // -----------------------------
        // Cleanup
        // -----------------------------

        destroy() {

            this.observer?.disconnect();

            clearTimeout(this.refreshTimer);

            this.unsubscribers.forEach(unsubscribe => unsubscribe());

            this.root?.remove();

            this.mounted = false;
        }

    }

    global.UTC.CollectorUI = CollectorUI;

})(globalThis);
