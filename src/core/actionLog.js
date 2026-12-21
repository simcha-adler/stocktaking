import { Settings } from './settings.js';
import { DBManager } from './indexedDB.js';
import { pushEntry } from './undoLog.js';

/** @type {import('./undoLog.js').UndoEntry[]} */
let log = [];
/** @type {import('./undoLog.js').UndoEntry[]} */
let redo = [];

export const actionLog = {
    /** @param {import('./undoLog.js').UndoEntry} entry */
    push(entry) {
        const max = Settings.get('maxTableSize');
        log = pushEntry(log, entry, typeof max === 'number' ? max : 1);
        return log;
    },

    /** @param {import('./undoLog.js').UndoEntry[]} next */
    replace(next) {
        log = next.slice();
    },

    /** @param {import('./undoLog.js').UndoEntry} entry */
    pushRedo(entry) {
        redo.push(entry);
    },

    popRedo() {
        return redo.pop() ?? null;
    },

    clearRedo() {
        redo = [];
    },

    /** @param {(string | number)[]} skus */
    dropSkus(skus) {
        const gone = new Set(skus.map((sku) => String(sku)));
        log = log.filter((entry) => !gone.has(String(entry.sku)));
        redo = redo.filter((entry) => !gone.has(String(entry.sku)));
    },

    get() {
        return log.slice();
    },

    async loadFromDB() {
        const stored = await DBManager.getUndoLog();
        const max = Math.max(1, Number(Settings.get('maxTableSize')) || 1);
        log = Array.isArray(stored) ? stored.slice(-max) : [];
        if (Array.isArray(stored) && stored.length !== log.length)
            await DBManager.saveUndoLog(log);
    }
};
