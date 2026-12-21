import { UI } from './UI.js';

/**
 * @typedef {'off' | 'blocked' | 'live'} BackupStatus
 * off — המשתמש יודע שהגיבוי לא פעיל.
 * blocked — המשתמש מצפה לגיבוי, והכתיבה לא זמינה עד שיבחר.
 * live — כותבים לקובץ.
 */

/**
 * @typedef {object} AppState
 * @property {BackupStatus} backup
 */

/** @type {AppState} */
const state = {
    backup: 'off',
};

/** @type {Record<BackupStatus, { label: string, tag: string }>} */
const backupView = {
    off: { label: '☁️ חבר גיבוי חי', tag: 'warning' },
    blocked: { label: '⚠️ הגיבוי לא פעיל — חבר שוב', tag: 'danger' },
    live: { label: '✅ גיבוי מחובר', tag: 'success' },
};

const handlers = {
    /** @param {BackupStatus} status */
    backup(status) {
        const view = backupView[status];
        if (!view) return;
        state.backup = status;

        const button = UI?.HOME?.connectBackupBtn;
        if (!button) return;
        button.textContent = view.label;
        button.classList.remove('warning', 'success', 'danger');
        button.classList.add(view.tag);
        button.classList.remove('hidden');
    },
};

/**
 * @template {keyof AppState} K
 * @param {K} key
 * @returns {AppState[K]}
 */
export function getState(key) {
    return state[key];
}

/** @param {Partial<AppState>} patch */
export function setState(patch) {
    const keys = /** @type {(keyof AppState)[]} */ (Object.keys(patch));
    for (const key of keys) {
        const apply = handlers[key];
        const value = patch[key];
        if (apply && value !== undefined) apply(value);
    }
}
