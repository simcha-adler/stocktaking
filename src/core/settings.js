// --- ניהול הגדרות משתמש ---

import { Feedback } from '@simcha-adler/feedback-ui';
import { countPrefs } from './countPrefs.js';

/** @type {{ warnOnDoubleScan: boolean, maxTableSize: number, continuousMode: boolean }} */
const defaultSettings = {
    warnOnDoubleScan: false,
    maxTableSize: 5,
    continuousMode: false
};

/** @type {Record<keyof typeof defaultSettings, { label: string, type: 'checkbox' | 'number', min?: number }>} */
const designSettings = {
    warnOnDoubleScan: { label: 'התראה בתיקוף כפול', type: 'checkbox' },
    maxTableSize: { label: 'הצג מספר פעולות אחרונות', type: 'number', min: 1 },
    continuousMode: { label: 'מצב תיקוף רציף', type: 'checkbox' }
};

/** @type {Record<keyof typeof defaultSettings, boolean | number>} */
let settings = { ...defaultSettings };

function init() {
    const saved = localStorage.getItem('inventory_settings');
    if (saved) {
        const parsed = JSON.parse(saved);
        settings = { ...defaultSettings, ...parsed };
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
    } catch (err) {
        await Feedback.alert({ message: `שאר ההגדרות נשמרו, אבל ההתראה על מוצר לא קיים לא נשמרה: ${err}` });
    }
}

export const Settings = {
    init,
    reloadDefault,
    get,
    set,
    open
}