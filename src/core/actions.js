
import { Feedback } from '@simcha-adler/feedback-ui';
import { logger } from "./logger.js";
import { Sounder } from "../services/sounds.js";
import { Modals } from "../ui/modalsManager.js";
import { Catalog } from "./catalog.js";
import { DBManager } from "./indexedDB.js";
import { inventory } from "./inventory.js";
import { lasters } from "./lasters.js";
import { statistic } from "./statistics.js";


async function counterUpdated({ item, qty = 1, overwrite = false }) {
    if (!item) {
        Sounder.error();
        return await Feedback.alert({ message: 'מוצר לא מזוהה. ספירת המוצר בוטלה.' });
    }

    const oldQty = item.qty || 0;
    // ביצוע שינוי המלאי בהתאם לפרמטרים ועדכון בלוג
    if (overwrite) {
        item.qty = qty;
        logger.addRow({ action: "SET_QTY", sku: item.sku, qty });
    }
    else {
        item.qty = oldQty + qty;
        logger.addRow({ action: 'ADD_QTY', sku: item.sku, qty })
    }

    // שמירת הפריט כנספר, גיבוי לאינדקסד, רענון סטטיסטיקה, וצליל אישור
    inventory.addItem(item);
    DBManager.saveItemToCatalog(item);
    DBManager.saveItemToCounts(item);
    lasters.push(item.sku);
    statistic.whenCount(overwrite ? qty - oldQty : qty);
    Sounder.success();
}

/**
 * טיפול ברשימת פריטים כאשר דרוש פריט מסויים.
 * @param {{items: item[], barcode?: string, toAdd?: boolean}} items
 * @returns {Promise<item | void>}
 */
async function getSpecItem({ items, barcode, toAdd = true }) {
    /**@type {item} */
    let item;
    if (!items) {
        if (toAdd) {
            Sounder.warning();
            item = await createItem(barcode);
        } else {
            Sounder.error();
            return await Feedback.alert({ message: 'פריט לא קיים' })
        }
    } else if (items.length > 1) {
        Sounder.warning();
        item = await Modals.duplicate.go(items);
    } else
        item = items[0];
    return item
}


async function getItem(barcode) {
    const items = Catalog.getByBarcode(barcode);
    const item = await getSpecItem({ items, barcode })
    return item;
}

async function getItemByName(name) {
    const items = Catalog.searchByName(name);
    const item = await getSpecItem({ items, barcode: '', toAdd: false })
    return item;
}

/**
 * אחראי על כל תהליך יצירת פריט חדש
 * @param {string} barcode 
 * @returns {Promise<item | null>}
 */
async function createItem(barcode = '') {
    /**@type {item} */
    const item = await Feedback.form({
        title: 'הוספת מוצר לקטלוג',
        confirmBtn: 'הוסף',
        fields: [
            { label: 'מק"ט', name: 'sku' },
            { label: 'ברקוד', name: 'barcode', default: barcode },
            { label: 'שם המוצר', name: 'name' }
        ]
    });

    if (!item) {
        Sounder.warning();
        return null;
    }

    if (!item.sku && !item.barcode && !item.name) { // אין אפשרות זיהוי
        Feedback.toast.error('אין שום מידע על הפריט. הוספת הפריט בוטלה.')
        Sounder.warning();
        return null;
    }

    for (const key of ['sku', 'name', 'barcode', 'barcode2']) {
        if (typeof item[key] === 'string') item[key] = item[key].trim();
    }

    const saved = await Catalog.set(item, true);
    if (!saved) return null;

    logger.addRow({ action: "NEW_ITEM", sku: item.sku, barcode: item.barcode, itemName: item.name })
    statistic.catalogUpdated();
    Feedback.toast.success(`המוצר "${item.name || item.sku}" נוסף בהצלחה למערכת!`)

    return item;
}

export const actions = {
    getItem,
    getItemByName,
    counterUpdated,
    createItem
}