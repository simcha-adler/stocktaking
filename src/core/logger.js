
import { DBManager } from "./indexedDB.js";
import { Feedback } from '@simcha-adler/feedback-ui';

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
    if (window.fileHandle) return true;
    try {
        const handle = await DBManager.getHandle();
        if (handle) return await reconnectBackup();

        fileHandle = await window.showSaveFilePicker({
            suggestedName: `גיבוי_ספירת_מלאי_${new Date().toLocaleDateString().replace('.', '')}.csv`,
            types: [{
                description: 'CSV File',
                accept: { 'text/csv': ['.csv'] },
            }],
        });

        // כתיבת שורת כותרת ראשונית
        await writeToFile("\uFEFFתאריך,שעה,פעולה,מקט,כמות,ברקוד,שם_מוצר\n", false);

        // שמירת ה-Handle ב-IndexedDB לפעם הבאה
        await DBManager.saveHandle(fileHandle);
        Feedback.toast.success("קובץ הגיבוי הוגדר ומחובר בהצלחה");

    } catch (err) {
        if (err.name !== 'AbortError') {
            Feedback.toast.error("שגיאה ביצירת קובץ הגיבוי");
            console.error(err);
        }
    }
}

/**
* ניסיון טעינת הגיבוי מ-IndexedDB בעליית האפליקציה (דורש לחיצה של המשתמש לאישור!)
*/
async function reconnectBackup() {
    if (window.fileHandle) return true; // לא עובד!! אין ערך כזה בכלל!
    try {
        const handle = await DBManager.getHandle();
        if (!handle) return false;

        const hasPermission = await verifyPermission(handle);
        if (hasPermission) {
            fileHandle = handle;
            Feedback.toast.success("קובץ הגיבוי חובר מחדש");
            return true;
        } else {
            Feedback.toast.warning("לא ניתנה הרשאת גישה לקובץ הגיבוי");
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
        const re = await Feedback.confirm({
            buttons: [
                { text: "נסה שנית", value: true, theme: "primary" },
                { text: "דלג על גיבוי פעולה זו", value: false, theme: "warning" }
            ],
            message: "שגיאה בכתיבה לקובץ הגיבוי. בדוק אם הוא פתוח בתוכנה אחרת."
        });
        if (re) writeToFile(content, append);
    }
}

/**
 * @typedef {object} dataToLogger
 * @property {'ADD_QTY' | 'SET_QTY' | 'NEW_ITEM' | 'UNDO'} action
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
    const barcode = data.barcode ? `"${data.barcode.trim().replaceAll('"', '')}"` : '';
    const name = data.itemName ? `"${data.itemName.trim().replaceAll('"', '')}"` : '';
    const line = `${dateStr}, ${timeStr}, ${data.action}, "${data.sku}", ${data.qty || ''}, ${barcode}, ${name}\n`;

    await writeToFile(line, true);
}

/**
* הממשק החיצוני של המודול 
*/
/** שוכח את הקובץ בזיכרון. המחיקה של ה-handle נעשית עם איפוס הספירה. */
function detach() {
    fileHandle = null;
}

export const logger = {
    setupLiveBackup,
    reconnectBackup,
    detach,
    hasBackup: async () => (await DBManager.getHandle()) !== null,
    addRow
}