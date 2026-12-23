// --- ניהול הגדרות משתמש ---

import { Feedback } from '@simcha-adler/feedback-ui';
import { countPrefs } from './countPrefs.js';

/** @type {{ maxTableSize: number, continuousMode: boolean, showTooltips: boolean }} */
const defaultSettings = {
    maxTableSize: 5,
    continuousMode: false,
    showTooltips: true
};

/** @type {Record<keyof typeof defaultSettings, { label: string, type: 'checkbox' | 'number', min?: number }>} */
const designSettings = {
    maxTableSize: { label: 'הצג מספר פעולות אחרונות', type: 'number', min: 1 },
    continuousMode: { label: 'מצב תיקוף רציף', type: 'checkbox' },
    showTooltips: { label: 'הצג הערות עזר', type: 'checkbox' }
};

/** @type {Record<keyof typeof defaultSettings, boolean | number>} */
let settings = { ...defaultSettings };

/**
 * רק המפתחות המוכרים. מפתח ישן (כמו התראת סריקה כפולה) נזרק בשמירה הבאה.
 * @param {unknown} parsed
 * @returns {Record<keyof typeof defaultSettings, boolean | number>}
 */
function knownSettings(parsed) {
    /** @type {Record<keyof typeof defaultSettings, boolean | number>} */
    const next = { ...defaultSettings };
    if (!parsed || typeof parsed !== 'object') return next;
    const source = /** @type {Record<string, unknown>} */ (parsed);
    for (const key of /** @type {(keyof typeof defaultSettings)[]} */ (Object.keys(defaultSettings))) {
        if (key in source)
            next[key] = /** @type {boolean | number} */ (source[key]);
    }
    return next;
}

function init() {
    const saved = localStorage.getItem('inventory_settings');
    if (saved) {
        settings = knownSettings(JSON.parse(saved));
        apply();
        saveToLocalStorage();
    } else {
        reloadDefault();
    }
}

function reloadDefault() {
    settings = { ...defaultSettings };
    apply();
    saveToLocalStorage();
}

function saveToLocalStorage() {
    localStorage.setItem('inventory_settings', JSON.stringify(settings));
}

function apply() {
    document.documentElement.classList.toggle('tooltips-off', settings.showTooltips !== true);
}

/** @param {keyof typeof defaultSettings} name */
function get(name) {
    return settings[name];
}

/**
 * @param {keyof typeof defaultSettings} name
 * @param {unknown} value
 */
function set(name, value) {
    if (name in settings) {
        settings[name] = /** @type {boolean | number} */ (value);
        apply();
        saveToLocalStorage();
    }
}

/** @returns {import('@simcha-adler/feedback-ui').feedbackField[]} */
function getFieldsSettings() {
    /** @type {import('@simcha-adler/feedback-ui').feedbackField[]} */
    const fields = [];
    for (const set of /** @type {(keyof typeof defaultSettings)[]} */ (Object.keys(designSettings))) {
        const data = designSettings[set];
        fields.push({ ...data, name: set, default: settings[set] });
    }
    return fields;
}

async function open() {
    const fields = getFieldsSettings();
    const alertBefore = countPrefs.alertOn();
    fields.push({
        label: 'התראה על מוצר לא קיים',
        name: 'unknownProductAlert',
        type: 'checkbox',
        default: alertBefore
    });
    const res = await Feedback.form({ title: 'הגדרות מערכת', confirmBtn: 'שמור שינויים', fields });
    if (!res) return;
    Object.keys(res).forEach((key) => {
        if (key in defaultSettings)
            set(/** @type {keyof typeof defaultSettings} */ (key), res[key]);
    });
    const choice = res['unknownProductAlert'];
    if (typeof choice !== 'boolean' || choice === alertBefore) return;
    try {
        await countPrefs.setAlert(choice);
    } catch {
        await Feedback.alert({ message: 'שאר ההגדרות נשמרו. ההתראה על מוצר לא קיים לא נשמרה, והבחירה הקודמת נשארה. מומלץ לרענן את הדף.' });
    }
}

export const Settings = {
    init,
    reloadDefault,
    get,
    set,
    open
}