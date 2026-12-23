/**
 * A lightweight publish/subscribe (EventEmitter) utility attached to the global `UTC` namespace.
 * Uses a Map of Sets to store event listeners safely and prevent duplicate subscriptions.
 */
(function (global) {
  "use strict";
  
  // Ensure the global UTC namespace exists
  global.UTC = global.UTC || {};

  class EventEmitter {
    constructor() {
      // Stores event names as keys and Sets of callback functions as values
      this.events = new Map();
    }

    /**
     * Subscribes a callback to a specific event.
     * @returns {Function} An unsubscribe function to easily remove this listener.
     */
    on(event, callback) {
      if (!this.events.has(event)) {
        this.events.set(event, new Set());
      }
      this.events.get(event).add(callback);
      
      return () => this.off(event, callback);
    }

    /** Unsubscribes a specific callback from an event. */
    off(event, callback) {
      this.events.get(event)?.delete(callback);
    }

    /** Triggers all callbacks for an event with optional data, isolating errors per listener. */
    emit(event, data) {
      this.events.get(event)?.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`[UTC] Event error: ${event}`, error);
        }
      });
    }

    /** Removes all registered events and listeners. */
    clear() {
      this.events.clear();
    }
  }

  // Expose EventEmitter on the global namespace
  global.UTC.EventEmitter = EventEmitter;
})(globalThis);
