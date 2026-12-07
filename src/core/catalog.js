
/**
 * חלוקת אחריות וזרימת מידע: 
 * קטלוג מכיל את רשימת הפריטים כאובייקט. המפתח הוא המק"ט
 * יש בקטלוג אינדקס לפי ברקוד
 * למונה המלאי יש אינדקס שמפנה למערך הקטלוג, לפי מזהה. רק פריט שנספר מופיע שם. 
 * נועד להורדה קלה של הפריטים שנספרו בלבד
 * 
 * חיפוש ושליפת מידע, רק מקטלוג. או דרך האינדקסים, או בחיפוש מלא.
 * אינדקסד נועד לשמירת המידע ברענון הדף בלבד. הוא מאונדקס לפי מזהה
 * לוגים נועדו לתיעוד ולגיבוי
 * כל שינוי נרשם גם באובייקט הפריט עצמו (שנמצא בתוך המערך של הקטלוג), גם מתעדכן באינדקסד, וגם מתועד בלוג
 * בעת רענון, הקטלוג נטען מהאינדקסד
 */


import { Feedback } from '@simcha-adler/feedback-ui';
import { DBManager } from "./indexedDB.js";

/**@type {Map<string | number, item>} */
let catalog = new Map();

/**@type {Map<string, item[]>} */
let barcodeIndex = new Map();

/**
 * טעינת קטלוג מקובץ חיצוני. מקבל רשימת פריטים מוכנה.
 * @param {item[]} items
 */
async function load(items) {
    for (const item of items) await set(item);
    DBManager.saveCatalogBulk(items);
}

/**
 * טעינת הקטלוג מתוך אינדקסד
 */
async function loadFromDB() {
    let items = await DBManager.getCatalog();
    for (const item of items) await set(item);
}

/**מאנדקס את הפריט באינדקס הברקודים */
function _addItemToIndex(item) {
    if (item.barcode)
        _addBarcodeToIndex(item.barcode, item)
    if (item.barcode2)
        _addBarcodeToIndex(item.barcode2, item)
}

/**
 * מעדכן את אינדקס הברקוד בברקוד הספציפי ובהפניה לפריט עצמו
 * @param {string} barcode 
 * @param {item} item 
 */
function _addBarcodeToIndex(barcode, item) {
    if (barcodeIndex.has(barcode)) {
        const items = barcodeIndex.get(barcode);
        items.push(item);
    } else barcodeIndex.set(barcode, [item])
}

/**
 * 
 * @param {item} item
 * @returns 
 */
async function _IdsManager(item) {
    let id = item.sku;
    if (id) {
        while (catalog.has(id)) {
            const oldItem = catalog.get(id);
            const res = await Feedback.menu({
                title: 'מזהה כפול!',
                message: `קיים כבר פריט עם מזהה ${id}. הפריט הקיים הוא ${oldItem.name || item.barcode}, והפריט החדש הוא ${item.name || item.barcode}`,
                buttons: [
                    { text: 'הקלד מזהה אחר', value: 'custom', theme: 'primary' },
                    { text: 'יצירת מזהה אוטומטי', value: 'auto', theme: 'primary' },
                    { text: 'בטל טעינת פריט', value: 'cancel', theme: 'secondary' }
                ]
            });
            if (res === 'auto')
                id = _createAutoSafeId();
            else if (res === 'custom') {
                id = await Feedback.prompt({ message: 'הכנס מזהה מוצר: ' })
                if (!id) {
                    id = _createAutoSafeId();
                    Feedback.toast.warning('לא התקבל מזהה תקין. המערכת יוצרת מזהה אוטומטי לפריט זה.')
                }
            } else return false;
        }
    } else {
        id = _createAutoSafeId();
    }
    item.sku = id;
    return true;
}


function _createAutoSafeId() {
    let id;
    do {
        id = Math.random().toString(36).substring(2, 8).toUpperCase();
    } while (catalog.has(id))
    return id;
}

/**
 * מחזיר את רשימת הפריטים עם הברקוד שנשלח כפרמטר (בדרך כלל רשימה עם פריט אחד)
 * @param {string} barcode 
 * @returns {item[]}
 */
function getByBarcode(barcode) {
    return barcodeIndex.get(barcode);
}

/**
 * הוספת פריט חדש
 * @param {item} item
 * @param {boolean} [toIndexed=false] - האם לעדכן באינדקסד. רלוונטי להוספת פריט בודד. בטעינת קטלוג אין בזה צורך. 
 */
async function set(item, toIndexed = false) {
    if (!await _IdsManager(item)) return; // ויידוא תקינות מזהה ייחודי
    catalog.set(item.sku, item); // הכנסה בפועל לקטלוג
    _addItemToIndex(item); // אינדוקס הפריט לפי הברקודים
    if (toIndexed) DBManager.saveItemToCatalog(item); // עדכון באינדקסד לשמירה בעת רענון
    return item;
}

/**
 * חיפוש מוצרים לפי שם (תומך בחיפוש חלקי)
 * @param {string} query 
 * @returns {item[]}
 */
function searchByName(query) {
    if (!query || query.trim().length < 3) return [];

    const normalizedQuery = query.toLowerCase();

    // רצים על המערך הראשי - זה מהיר מספיק ב-JS גם ל-20,000 פריטים
    return Array.from(catalog.values()).filter(item =>
        item.name && item.name.toLowerCase().includes(normalizedQuery)
    );
}

/**@returns {item[]} */
function getAll() {
    return Array.from(catalog.values());
}

export const Catalog = {
    load,
    loadFromDB,
    get: (/**@type {String | Number} */ sku) => catalog.get(sku),
    getByBarcode,
    set,
    searchByName,
    getAll,
    isEmpty: () => catalog.size === 0,
    length: () => catalog.size
}