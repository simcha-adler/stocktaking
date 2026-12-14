// --- ניהול הגדרות משתמש ---

import { Feedback } from '@simcha-adler/feedback-ui';

const defaultSettings = {
    warnOnDoubleScan: false,
    maxTableSize: 5,
    continuousMode: false
};

const designSettings = {
    warnOnDoubleScan: { label: 'התראה בתיקוף כפול', type: 'checkbox' },
    maxTableSize: { label: 'הצג מספר פעולות אחרונות', type: 'number', min: 1 },
    continuousMode: { label: 'מצב תיקוף רציף', type: 'checkbox' }
}

let settings = {};

function init() {
    const saved = localStorage.getItem('inventory_settings');
    if (saved) {
        const parsed = JSON.parse(saved);
        if ('ratsif' in parsed && !('continuousMode' in parsed)) {
            parsed.continuousMode = parsed.ratsif;
            delete parsed.ratsif;
        }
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

function get(name) {
    return settings[name];
}

function set(name, value) {
    if (name in settings) {
        settings[name] = value
        apply();
        saveToLocalStorage();
    }
}

/**@returns {feedbackField[]} */
function getFieldsSettings() {
    const fields = []
    for (const set of Object.keys(designSettings)) {
        const data = designSettings[set];
        fields.push({ ...data, name: set, default: settings[set] })
    }
    return fields;
}

async function open() {
    const fields = getFieldsSettings();
    const res = await Feedback.form({ title: 'הגדרות מערכת', confirmBtn: 'שמור שינויים', fields });
    if (res) Object.keys(res).forEach((key) => set(key, res[key]));
}

export const Settings = {
    init,
    reloadDefault,
    get,
    set,
    open
}