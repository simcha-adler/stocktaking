import { UI } from './UI.js';

/**
 * @typedef {'none' | 'pending' | 'live' | 'failed'} BackupStatus
 * none — אין קובץ מחובר.
 * pending — יש handle שמור, ואין הרשאת כתיבה בסשן הזה.
 * live — כותבים לקובץ.
 * failed — הכתיבה האחרונה נכשלה, או שספירה נרשמה בזמן שהקובץ עדיין ממתין להרשאה.
 */

/**
 * @typedef {object} AppState
 * @property {BackupStatus} backup
 */

/** @type {AppState} */
const state = {
    backup: 'none',
};

/** @type {Record<BackupStatus, { label: string, tag: string }>} */
const backupView = {
    none: { label: '☁️ חבר גיבוי חי', tag: 'warning' },
    pending: { label: '☁️ גיבוי ממתין לחיבור', tag: 'warning' },
    live: { label: '✅ גיבוי מחובר', tag: 'success' },
    failed: { label: '⚠️ הגיבוי נכשל — חבר שוב', tag: 'danger' },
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
