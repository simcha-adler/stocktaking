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

/**
 * מנהל את כל תהליך ייבוא הקטלוג
 * @param {File} file
 */
async function importManager(file) {
    // קריאת הטקסט מהקובץ
    const text = await services.csv.readFile(file);
    if (!text) return; // קריאת הקובץ נכשלה. הוצגה אזהרה בפונקציית קריאת הקובץ

    // עיבוד ה-CSV לטבלה
    const result = services.csv.process(text);
    if (result.success === false) return await Feedback.alert({ message: `שגיאה בטעינת הקובץ!!: ${result.error}` });

    // הכנת התצוגה
    renderMappingUI(result.data);

    // המתנה לבחירת המשתמש
    const cols = await waitForUserSelection();
    if (!cols) return; // אם המשתמש ביטל

    const catalog = convertToObject(result.data, cols);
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
function renderMappingUI(data) {

    const { mapSku, mapBarcode, mapName, previewHeaders, previewBody } = UI;
    const numCols = data[0].length;
    // איפוס תפריטי הבחירה
    [mapSku, mapBarcode, mapName].forEach(select => {
        select.innerHTML = '<option value="-1">-- דלג / לא קיים --</option>';
        for (let i = 0; i < numCols; i++) {
            select.innerHTML += `<option value="${i}">עמודה ${i + 1}</option>`;
        }
    });

    // ציור תצוגה מקדימה של 3 השורות הראשונות
    previewHeaders.innerHTML = '';
    previewBody.innerHTML = '';

    for (let i = 0; i < numCols; i++) {
        previewHeaders.innerHTML += `<th style="padding: 8px; border: 1px solid #ccc;">עמודה ${i + 1}</th>`;
    }

    // נציג עד 3 שורות
    const rowsToShow = Math.min(3, data.length);
    for (let i = 0; i < rowsToShow; i++) {
        const cols = data[i];
        let tr = '<tr>';
        for (let j = 0; j < numCols; j++)
            tr += `<td style="padding: 8px; border: 1px solid #eee;">${cols[j] || ''}</td>`;
        tr += '</tr>';
        previewBody.innerHTML += tr;
    }

    // פתיחת המודאל
    Modal.classList.remove('hidden');
}

/**
 * ממתינה לבחירת המשתמש ומחזירה את המיפוי או null במקרה של ביטול
 * @returns {Promise<{ sku: number, name: number, barcode: number, barcode2: number } | null>}
 */
function waitForUserSelection() {
    return new Promise((resolve) => {
        const { mapSku, mapBarcode, mapName } = UI;

        const cleanupAndClose = () => {
            UI.confirmMappingBtn.removeEventListener('click', onConfirm);
            UI.cancelMappingBtn.removeEventListener('click', onCancel);
            Modal.classList.add('hidden');
        };

        const onConfirm = () => {
            resolve({
                sku: parseInt(mapSku.value),
                name: parseInt(mapName.value),
                barcode: parseInt(mapBarcode.value),
                barcode2: -1 // צריך לפתוח לו שדה גם כן
            });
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
    // --- מודאל אשף מיפוי קטלוג (CSV) ---
    UI.confirmMappingBtn.whenClick(() => {
        // בניית האובייקטים הסופיים מתוך המיפוי ושמירה לסטייט/IndexDB
        Modal.removeClass('active');
    });

    UI.cancelMappingBtn.whenClick(() => {
        Modal.removeClass('active');
    });
}

export const importModal = {
    loadCatalog: importManager,
    init: loadListeners
}