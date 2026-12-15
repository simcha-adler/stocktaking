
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
import { countPrefs } from "./countPrefs.js";
import { classifyImport, dropHeaderRow, resolveDuplicate, skuKey } from "./catalogMerge.js";
import { createInternalSku } from "./skuId.js";

/**@type {Map<string | number, item>} */
let catalog = new Map();

/**@type {Map<string, item[]>} */
let barcodeIndex = new Map();

/**
 * טעינת קטלוג מקובץ. מוסיף לקטלוג הקיים ולא מוחק אותו.
 * כפילות מק"ט נשאלת פעם אחת לכל הקובץ.
 * @param {item[]} items
 * @returns {Promise<{ inserted: number, updated: number } | null>} null אם המשתמש ביטל
 */
async function load(items) {
    const { rows } = dropHeaderRow(items);
    if (!rows.length) {
        Feedback.toast.warning('הקובץ לא הכיל מוצרים לטעינה');
        return { inserted: 0, updated: 0 };
    }

    const { toInsert, duplicates } = classifyImport(getAll(), rows);
    /** @type {Map<string, 'skip' | 'update'>} */
    const decisions = new Map();

    if (duplicates.length) {
        const choice = await Feedback.menu({
            title: 'מק"טים כפולים',
            message: `נמצאו ${duplicates.length} מק"טים כפולים, בקובץ או מול הקטלוג.\nדלג על הכול משאיר מוצר קיים כמו שהוא, ובתוך הקובץ נשמרת השורה הראשונה.\nעדכן את הכול מחליף שם וברקודים לפי הקובץ, והכמות שנספרה נשמרת.`,
            buttons: [
                { text: 'דלג על הכול', value: 'skip', theme: 'secondary' },
                { text: 'עדכן את הכול', value: 'update', theme: 'primary' },
                { text: 'בחר אחד אחד', value: 'each', theme: 'primary' }
            ]
        });
        if (!choice) {
            Feedback.toast.info('טעינת הקטלוג בוטלה. שום מוצר לא נשמר.');
            return null;
        }
        if (choice === 'each') {
            for (const dup of duplicates) {
                const one = await Feedback.menu({
                    title: `מק"ט ${dup.sku}`,
                    message: `${describeExisting(dup.existing)}\n${describeIncoming(dup.incoming)}\nביטול בדיאלוג הזה מדלג על המק"ט.`,
                    buttons: [
                        { text: 'דלג', value: 'skip', theme: 'secondary' },
                        { text: 'עדכן', value: 'update', theme: 'primary' }
                    ]
                });
                decisions.set(dup.sku, one === 'update' ? 'update' : 'skip');
            }
        } else {
            for (const dup of duplicates)
                decisions.set(dup.sku, choice === 'update' ? 'update' : 'skip');
        }
    }

    /** @type {item[]} */
    const toWrite = [];
    let inserted = 0;
    let updated = 0;

    for (const row of toInsert) {
        const saved = addImported(row);
        if (saved) {
            toWrite.push(saved);
            inserted++;
        }
    }

    for (const dup of duplicates) {
        const decision = decisions.get(dup.sku) || 'skip';
        const resolved = resolveDuplicate(decision, dup.existing, dup.incoming);
        if (resolved.action === 'insert') {
            const saved = addImported(resolved.item);
            if (saved) {
                toWrite.push(saved);
                inserted++;
            }
        } else if (resolved.action === 'update' && dup.existing) {
            applyImportedUpdate(dup.existing, resolved.item);
            toWrite.push(dup.existing);
            updated++;
        }
    }

    try {
        await DBManager.saveCatalogItems(toWrite);
    } catch (err) {
        await Feedback.alert({ message: `המוצרים נכנסו לספירה הנוכחית, אבל השמירה נכשלה: ${err} \n אחרי רענון הם לא יישארו.` });
        return { inserted, updated };
    }
    try {
        await countPrefs.markCatalogImported();
    } catch (err) {
        await Feedback.alert({ message: `הקטלוג נטען. שמירת סימון הקובץ נכשלה: ${err} \n אחרי רענון, ברקוד לא מוכר עלול להיכנס בלי התראה.` });
    }
    Feedback.toast.success(`הקטלוג עודכן: ${inserted} חדשים, ${updated} עודכנו`);
    return { inserted, updated };
}

/** @param {item | null} item */
function describeExisting(item) {
    if (!item) return 'אין מוצר כזה בקטלוג. הכפילות היא בתוך הקובץ.';
    return `בקטלוג: ${item.name || 'ללא שם'}, ברקוד ${item.barcode || '—'}, כמות שנספרה ${item.qty ?? 0}`;
}

/** @param {item[]} rows */
function describeIncoming(rows) {
    const last = rows[rows.length - 1];
    const extra = rows.length > 1 ? ` (${rows.length} שורות בקובץ)` : '';
    return `בקובץ: ${last.name || 'ללא שם'}, ברקוד ${last.barcode || '—'}${extra}`;
}

/** @param {item} row */
function addImported(row) {
    const sku = skuKey(row.sku) || _createAutoSafeId();
    if (catalog.has(sku)) return null;
    /** @type {item} */
    const stored = {
        sku,
        name: row.name ?? '',
        barcode: row.barcode ?? '',
        barcode2: row.barcode2 ?? '',
        qty: 0
    };
    catalog.set(sku, stored);
    _addItemToIndex(stored);
    return stored;
}

/**
 * מעדכן שם וברקודים על האובייקט הקיים. הכמות נשארת.
 * @param {item} existing
 * @param {item} patch
 */
function applyImportedUpdate(existing, patch) {
    _removeItemFromIndex(existing);
    if (patch.name !== undefined) existing.name = patch.name;
    if (patch.barcode !== undefined) existing.barcode = patch.barcode;
    if (patch.barcode2 !== undefined) existing.barcode2 = patch.barcode2;
    _addItemToIndex(existing);
}

/**
 * טעינת הקטלוג מתוך אינדקסד
 */
async function loadFromDB() {
    let items = await DBManager.getCatalog();
    for (const item of items) await set(item);
}

/** @param {item} item */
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
    const items = barcodeIndex.get(barcode);
    if (items) items.push(item);
    else barcodeIndex.set(barcode, [item]);
}

/** @param {item} item */
function _removeItemFromIndex(item) {
    for (const code of [item.barcode, item.barcode2]) {
        if (!code) continue;
        const list = barcodeIndex.get(code);
        if (!list) continue;
        const next = list.filter((other) => other !== item);
        if (next.length) barcodeIndex.set(code, next);
        else barcodeIndex.delete(code);
    }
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
            if (!oldItem) throw new Error('מזהה כפול לא נמצא בקטלוג');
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
                const typed = await Feedback.prompt({ message: 'הכנס מזהה מוצר: ' });
                id = typed == null ? '' : typed;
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
    return createInternalSku((id) => catalog.has(id));
}

/**
 * מחזיר את רשימת הפריטים עם הברקוד שנשלח כפרמטר (בדרך כלל רשימה עם פריט אחד)
 * @param {string} barcode 
 * @returns {item[] | undefined}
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
    if (item.sku == null) return;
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

function clear() {
    catalog.clear();
    barcodeIndex.clear();
}

export const Catalog = {
    load,
    loadFromDB,
    clear,
    get: (/**@type {String | Number} */ sku) => catalog.get(sku),
    getByBarcode,
    set,
    searchByName,
    getAll,
    isEmpty: () => catalog.size === 0,
    length: () => catalog.size
}