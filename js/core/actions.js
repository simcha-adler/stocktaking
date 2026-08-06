
import { Dialog } from "../../lib/userFeedback.js";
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
        return await Dialog.alert({ message: 'מוצר לא מזוהה. ספירת המוצר בוטלה.' });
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
    inventory.addQty(item);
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
            item = await Modals.addItem.go(barcode);
        } else {
            Sounder.error();
            return await Dialog.alert({ message: 'פריט לא קיים' })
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

export const actions = {
    getItem,
    getItemByName,
    counterUpdated
}