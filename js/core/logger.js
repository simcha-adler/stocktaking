
import { DBManager } from "./indexedDB.js";
import { Dialog } from "../../lib/userFeedback.js";

let fileHandle = null;

/**
* בודק ומבקש הרשאת כתיבה לקובץ
*/
async function verifyPermission(handle) {
    const opts = { mode: 'readwrite' };
    if ((await handle.queryPermission(opts)) === 'granted') {
        return true;
    }
    // אם אין הרשאה, מבקשים מהמשתמש (חייב להיות מופעל מאירוע לחיצה!)
    if ((await handle.requestPermission(opts)) === 'granted') {
        return true;
    }
    return false;
}

/**
* יצירת קובץ גיבוי חדש דרך ממשק מערכת ההפעלה
*/
async function setupLiveBackup() {
    try {
        fileHandle = await window.showSaveFilePicker({
            suggestedName: `גיבוי_ספירת_מלאי_${new Date().toLocaleDateString().replace(/./g, '-')}.csv`,
            types: [{
                description: 'CSV File',
                accept: { 'text/csv': ['.csv'] },
            }],
        });

        // כתיבת שורת כותרת ראשונית
        await writeToFile("\uFEFFתאריך,שעה,פעולה,מקט,כמות,ברקוד,שם_מוצר\n", false);

        // שמירת ה-Handle ב-IndexedDB לפעם הבאה
        await DBManager.saveHandle(fileHandle);
        Dialog.toast.success("קובץ הגיבוי הוגדר ומחובר בהצלחה");

    } catch (err) {
        if (err.name !== 'AbortError') {
            Dialog.toast.error("שגיאה ביצירת קובץ הגיבוי");
            console.error(err);
        }
    }
}

/**
* ניסיון טעינת הגיבוי מ-IndexedDB בעליית האפליקציה (דורש לחיצה של המשתמש לאישור!)
*/
async function reconnectBackup() {
    try {
        const handle = await DBManager.getHandle();
        if (!handle) return false;

        const hasPermission = await verifyPermission(handle);
        if (hasPermission) {
            fileHandle = handle;
            Dialog.toast.success("קובץ הגיבוי חובר מחדש");
            return true;
        } else {
            Dialog.toast.warning("לא ניתנה הרשאת גישה לקובץ הגיבוי");
            return false;
        }
    } catch (err) {
        console.error("שגיאה בחיבור מחדש לגיבוי", err);
        return false;
    }
}

/**
* פונקציית הכתיבה הפנימית לקובץ
* @param {string} content - התוכן לכתיבה
* @param {boolean} append - האם להוסיף לסוף הקובץ (true) או לדרוס (false)
*/
async function writeToFile(content, append = true) {
    if (!fileHandle) return;

    try {
        // פתיחת ערוץ כתיבה. חובה לבקש לשמור נתונים קיימים!
        const writable = await fileHandle.createWritable({ keepExistingData: append });

        if (append) {
            // בדיקת גודל הקובץ הנוכחי כדי לדלג לסופו
            const file = await fileHandle.getFile();
            await writable.seek(file.size);
        }

        await writable.write(content);
        await writable.close();
    } catch (err) {
        console.error("שגיאה בכתיבה לקובץ:", err);
        Dialog.toast.error("שגיאה בכתיבה לקובץ הגיבוי. בדוק אם הוא פתוח בתוכנה אחרת.");
    }
}

/**
 * @typedef {object} dataToLogger
 * @property {'ADD_QTY' | 'SET_QTY' | 'NEW_ITEM'} action
 * @property {string | number} sku
 * @property {number} [qty]
 * @property {string} [itemName]
 * @property {string} [barcode]
 */

/**
 * 
 * @param {dataToLogger} data 
 */
async function addRow(data) {
    if (!fileHandle) return;

    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString();
    const line = `
        ${dateStr},
        ${timeStr},
        ${data.action},
        "${data.sku}",
        ${data.qty || ''},
        "${data.barcode?.trim().replaceAll('"', '') || ''}",
        "${data.itemName?.trim().replaceAll('"', '') || ''}"\n
    `;

    await writeToFile(line, true);
}

/**
* הממשק החיצוני של המודול 
*/
export const logger = {
    setupLiveBackup,
    reconnectBackup,
    hasBackup: async () => (await DBManager.getHandle()) !== null,
    addRow
}