/*
V   א. הפעלת ייבוא קובץ בלחיצה |    ליסטנרס
V   ב. זיהוי קידוד קובץ |     סיאסוי
V   ג. פירוק של הקובץ לטבלה דו ממדית, כולל וידוא תקינות נתונים |     סיאסוי
V   ד. פתיחת אשף עם השורות הראשונות לצורך הגדרת הטורים |  אשף ייבוא
V   ה. איסוף הגדרות הטורים מהאשף |  אשף ייבוא
V   ו. המרת השורות לאובייקטים מסודרים לפי הגדרות השורות |  אשף ייבוא
V   ז. טעינה מלאה לתוך הקטלוג |      קטלוג


ליסטנרס שולח את הקובץ המיובא לאשף ייבוא לטיפול
אשף ייבוא אחראי על ניהול טעינת הקובץ והצגת אישור או שגיאה
אשף ייבוא מקבל קובץ גולמי, שולח לסיאסוי ומקבל אובייקט טבלה או אובייקט שגיאה
האשף פותח מודאל לצורך בחירת טורים
האשף ממיר את השורות למערך אובייקטים
האשף שולח את המערך לקטלוג לצורך טעינה

*/

import { services } from "../services/servicesManager.js";
import { Catalog } from "../core/catalog.js";
import { UI as primaryUI } from "../UI.js";
import { Modals } from "./modalsManager.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { statistic } from "../core/statistics.js";
const UI = primaryUI.WIZARD_IMPORT;
const Modal = primaryUI.csvMappingModal;
const MAX_CSV_BYTES = 50 * 1024 * 1024;

function showCatalogLoading() {
    primaryUI.catalogLoading.classList.remove('hidden');
}

function hideCatalogLoading() {
    primaryUI.catalogLoading.classList.add('hidden');
}

function waitForPaint() {
    return new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
}

/** @type {string[][] | null} */
let parsedRows = null;

/**
 * מנהל את כל תהליך ייבוא הקטלוג
 * @param {File} file
 */
async function importManager(file) {
    if (file.size > MAX_CSV_BYTES) {
        await Feedback.alert({ message: 'הקובץ גדול מדי. אפשר לייבא קובץ עד 50MB.' });
        return;
    }

    showCatalogLoading();
    await waitForPaint();
    try {
        const text = await services.csv.readFile(file);
        if (!text) return;

        const result = services.csv.process(text);
        if (result.success === false) {
            hideCatalogLoading();
            return await Feedback.alert({ message: `שגיאה בטעינת הקובץ: ${result.error}` });
        }

        parsedRows = result.data;
        hideCatalogLoading();
        renderMappingUI(parsedRows);
    } finally {
        hideCatalogLoading();
    }

    const cols = await waitForUserSelection();
    const rows = parsedRows;
    parsedRows = null;
    if (!cols || !rows) return;

    const body = UI.headerRowCheckbox.checked ? rows.slice(1) : rows;
    const catalog = convertToObject(body, cols);
    const loaded = await Catalog.load(catalog);
    if (!loaded) return;
    statistic.catalogUpdated();
    Modals.homeScreen.refresh();
}

/**
 * פתיחת מודאל אשף בחירת טורים מתוך קובץ המידע.
 * מציג עד 3 שורות מהטבלה עם מספור של הטורים, ומזריק סלקטים עם מספרי הטורים 
 * @param {string[][]} data 
 */
/**
 * @param {number} index
 */
function columnLabel(index) {
    const header = parsedRows && parsedRows[0];
    if (UI.headerRowCheckbox.checked && header) {
        const text = header[index] === undefined ? '' : String(header[index]).trim();
        if (text) return text;
    }
    return `עמודה ${index + 1}`;
}

/** @param {HTMLSelectElement} select */
function fillSelect(select) {
    const previous = select.value;
    const numCols = parsedRows && parsedRows[0] ? parsedRows[0].length : 0;
    select.replaceChildren();

    const skip = document.createElement('option');
    skip.value = '-1';
    skip.innerText = '-- דלג / לא קיים --';
    select.appendChild(skip);

    for (let i = 0; i < numCols; i++) {
        const option = document.createElement('option');
        option.value = String(i);
        option.innerText = columnLabel(i);
        select.appendChild(option);
    }
    if ([...select.options].some((option) => option.value === previous))
        select.value = previous;
}

function refreshColumnLabels() {
    [UI.mapSku, UI.mapBarcode, UI.mapBarcode2, UI.mapName].forEach(fillSelect);
}

/**
 * @param {string[][]} data
 */
function renderMappingUI(data) {
    const numCols = data[0].length;
    UI.headerRowCheckbox.checked = true;
    UI.headerRowCheckbox.onchange = refreshColumnLabels;
    refreshColumnLabels();

    UI.previewHeaders.replaceChildren();
    UI.previewBody.replaceChildren();

    for (let i = 0; i < numCols; i++) {
        const th = document.createElement('th');
        th.style.padding = '8px';
        th.style.border = '1px solid #ccc';
        th.innerText = `עמודה ${i + 1}`;
        UI.previewHeaders.appendChild(th);
    }

    const rowsToShow = Math.min(3, data.length);
    for (let i = 0; i < rowsToShow; i++) {
        const tr = document.createElement('tr');
        for (let j = 0; j < numCols; j++) {
            const td = document.createElement('td');
            td.style.padding = '8px';
            td.style.border = '1px solid #eee';
            td.innerText = data[i][j] || '';
            tr.appendChild(td);
        }
        UI.previewBody.appendChild(tr);
    }

    Modal.classList.remove('hidden');
}

/**
 * ממתינה לבחירת המשתמש ומחזירה את המיפוי או null במקרה של ביטול
 * @returns {Promise<{ sku: number, name: number, barcode: number, barcode2: number } | null>}
 */
function waitForUserSelection() {
    return new Promise((resolve) => {
        const { mapSku, mapBarcode, mapBarcode2, mapName } = UI;

        const cleanupAndClose = () => {
            UI.confirmMappingBtn.removeEventListener('click', onConfirm);
            UI.cancelMappingBtn.removeEventListener('click', onCancel);
            Modal.classList.add('hidden');
        };

        const onConfirm = () => {
            const cols = {
                sku: parseInt(mapSku.value, 10),
                name: parseInt(mapName.value, 10),
                barcode: parseInt(mapBarcode.value, 10),
                barcode2: parseInt(mapBarcode2.value, 10),
            };
            const mapped = [cols.sku, cols.name, cols.barcode, cols.barcode2].some((index) => index >= 0);
            if (!mapped) {
                Feedback.alert({ message: 'צריך למפות לפחות שדה אחד.' });
                return;
            }
            resolve(cols);
            cleanupAndClose();
        };

        const onCancel = () => {
            cleanupAndClose();
            resolve(null);
        };

        UI.confirmMappingBtn.whenClick(onConfirm);
        UI.cancelMappingBtn.whenClick(onCancel);
    });
}


/**
 * ממיר טבלה דו ממדית של נתונים גולמיים לאובייקט ממויין עם הנתונים הרלונטיים בלבד.
 * מקבל אובייקט **אינדקסים** כדי לדעת מה מייצג כל נתון ואלו נתונים לשלוף  
 * @param {string[][]} items 
 * @param {{sku: number, name: number, barcode: number, barcode2: number}} cols
*/
/**
 * עמודה שלא מופתה חוזרת כ-undefined, כדי שעדכון לא ימחק שם או ברקוד קיימים.
 * @param {string[]} row
 * @param {number} index
 */
function mappedCell(row, index) {
    if (index == null || index < 0 || Number.isNaN(index)) return undefined;
    const value = row[index];
    return value == null ? '' : String(value).trim();
}

/**
 * @param {string[][]} items
 * @param {{ sku: number, name: number, barcode: number, barcode2: number }} cols
 */
function convertToObject(items, cols) {
    const { sku, name, barcode, barcode2 } = cols;
    /** @type {Array<item>}*/
    const catalog = [];
    items.forEach((item) => {
        catalog.push({
            sku: mappedCell(item, sku),
            name: mappedCell(item, name),
            barcode: mappedCell(item, barcode),
            barcode2: mappedCell(item, barcode2),
            qty: 0
        })
    });
    return catalog;
}

function loadListeners() {
}

export const importModal = {
    loadCatalog: importManager,
    init: loadListeners
}