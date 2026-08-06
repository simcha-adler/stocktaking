// --- ניהול הגדרות משתמש ---

import { UI as primaryUI } from "../UI.js";
const Modal = primaryUI.settingsModal;
const UI = primaryUI.SETTINGS;


const defaultSettings = {
    warnOnDoubleScan: false,
    maxTableSize: 5,
    ratsif: false
};

let settings = {};

function init() {
    // טעינה מ-LocalStorage
    const saved = localStorage.getItem('inventory_settings');
    if (saved) {
        // מיזוג ההגדרות השמורות עם ברירות המחדל (למקרה שהוספנו פיצ'רים חדשים)
        settings = { ...defaultSettings, ...JSON.parse(saved) };
        apply();
        save();
    } else {
        reloadDefault();
    }

    Modal.when('input', (e) => {
        const input = e.target;
        set(input.dataset['property'], input.value);
    })
};

function reloadDefault() {
    settings = { ...defaultSettings };
    apply();
    save();
};

function save() {
    localStorage.setItem('inventory_settings', JSON.stringify(settings));
};

function apply() {

};

function get(name) {
    return settings[name];
}

function set(name, value) {
    if (name in settings) {
        settings[name] = value
        apply();
        save();
    }
}

function fillSettings() {
    /**@type {HTMLInputElement[]} */
    const inputs = Modal.$$('input');
    for (const input of inputs) {
        if (input.type === 'checkbox')
            input.checked = settings[input.dataset['property']];
        input.value = settings[input.dataset['property']];
    }
}

export const Settings = {
    init,
    reloadDefault,
    get,
    set,
    fill: fillSettings
}
