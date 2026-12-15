
import { Feedback } from '@simcha-adler/feedback-ui';
import { logger } from "./logger.js";
import { Sounder } from "../services/sounds.js";
import { Modals } from "../ui/modalsManager.js";
import { Catalog } from "./catalog.js";
import { DBManager } from "./indexedDB.js";
import { inventory } from "./inventory.js";
import { actionLog } from "./actionLog.js";
import { statistic } from "./statistics.js";
import { applyQty } from "./countMath.js";
import { planUndo, undoEffect } from "./undoLog.js";
import { countPrefs } from "./countPrefs.js";
import { createInternalSku, productLabel } from "./skuId.js";


/**
 * @param {{ item?: item, qty?: number, overwrite?: boolean }} args
 */
async function counterUpdated({ item, qty = 1, overwrite = false }) {
    if (!item || item.sku == null) {
        Sounder.error();
        return await Feedback.alert({ message: 'מוצר לא מזוהה. ספירת המוצר בוטלה.' });
    }

    const beforeLog = actionLog.get();
    const wasCounted = inventory.has(item.sku);
    const change = applyQty(item.qty, qty, overwrite);
    item.qty = change.newQty;
    const entry = {
        sku: item.sku,
        type: change.type,
        delta: change.delta,
        prevQty: change.prevQty,
        newQty: change.newQty,
        wasCounted,
        ts: Date.now()
    };
    actionLog.push(entry);
    inventory.addItem(item);

    try {
        await DBManager.saveCountAction({ item, log: actionLog.get() });
    } catch (err) {
        item.qty = change.prevQty;
        actionLog.replace(beforeLog);
        if (!wasCounted) inventory.remove(item.sku);
        Sounder.error();
        await Feedback.alert({ message: `שגיאה בשמירת הספירה: ${err} \n הפעולה בוטלה ולא תישמר אחרי רענון.` });
        return null;
    }

    logger.addRow({ action: overwrite ? 'SET_QTY' : 'ADD_QTY', sku: item.sku, qty, barcode: item.barcode, itemName: item.name });
    statistic.whenCount(change.delta);
    Sounder.success();
    return entry;
}

/** ביטול הפעולה האחרונה שעדיין תואמת לכמות על המוצר. */
async function undoLast() {
    const beforeLog = actionLog.get();
    const plan = planUndo(beforeLog, (sku) => Catalog.get(sku));

    if (!plan.applied) {
        if (plan.skipped.length) {
            actionLog.replace(plan.log);
            try {
                await DBManager.saveUndoLog(plan.log);
            } catch (err) {
                actionLog.replace(beforeLog);
                Sounder.error();
                await Feedback.alert({ message: `שגיאה בעדכון יומן הביטול: ${err}` });
                return { applied: false };
            }
        }
        Feedback.toast.info('אין מה לבטל');
        Sounder.warning();
        return { applied: false };
    }

    const entry = plan.applied;
    const item = Catalog.get(entry.sku);
    if (!item) throw new Error('המוצר לביטול לא נמצא בקטלוג');
    const effect = undoEffect(entry);
    item.qty = effect.qty;
    if (effect.removeFromCounted) inventory.remove(entry.sku);
    actionLog.replace(plan.log);

    try {
        await DBManager.saveUndo({
            item,
            removeSku: effect.removeFromCounted ? entry.sku : null,
            log: plan.log
        });
    } catch (err) {
        item.qty = entry.newQty;
        if (effect.removeFromCounted) inventory.addItem(item);
        actionLog.replace(beforeLog);
        Sounder.error();
        await Feedback.alert({ message: `שגיאה בשמירת הביטול: ${err} \n הפעולה נשארה כמו שהייתה.` });
        return { applied: false };
    }

    logger.addRow({ action: 'UNDO', sku: entry.sku, qty: effect.qty, barcode: item.barcode, itemName: item.name });
    statistic.whenCount(-entry.delta);
    Sounder.success();
    Feedback.toast.success('הפעולה האחרונה בוטלה');
    return { applied: true };
}

/**
 * טיפול ברשימת פריטים כאשר דרוש פריט מסויים.
 * @param {{ items?: item[], barcode?: string, toAdd?: boolean }} data
 * @returns {Promise<item | null | undefined | void>}
 */
async function getSpecItem({ items, barcode, toAdd = true }) {
    /** @type {item | null | undefined} */
    let item;
    if (!items) {
        if (toAdd && barcode && !countPrefs.alertOn())
            item = await createGeneratedItem(barcode);
        else if (toAdd) {
            Sounder.warning();
            item = await createItem(barcode ?? '');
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


/** @param {string} barcode */
async function getItem(barcode) {
    const items = Catalog.getByBarcode(barcode);
    const item = await getSpecItem({ items, barcode })
    return item;
}

/** @param {string} name */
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
    const item = /** @type {item | null} */ (await Feedback.form({
        title: 'הברקוד לא נמצא בקטלוג',
        confirmBtn: 'הוסף',
        fields: [
            { label: 'מק"ט', name: 'sku' },
            { label: 'ברקוד', name: 'barcode', default: barcode },
            { label: 'שם המוצר', name: 'name' }
        ]
    }));

    if (!item) {
        Sounder.warning();
        return null;
    }

    if (!item.sku && !item.barcode && !item.name) { // אין אפשרות זיהוי
        Feedback.toast.error('אין שום מידע על הפריט. הוספת הפריט בוטלה.')
        Sounder.warning();
        return null;
    }

    if (typeof item.sku === 'string') item.sku = item.sku.trim();
    if (typeof item.name === 'string') item.name = item.name.trim();
    if (typeof item.barcode === 'string') item.barcode = item.barcode.trim();
    if (typeof item.barcode2 === 'string') item.barcode2 = item.barcode2.trim();

    return rememberNewItem(item);
}

/**
 * ברקוד לא מוכר כשההתראה כבויה: מק"ט פנימי, בלי טופס.
 * @param {string} barcode
 */
async function createGeneratedItem(barcode) {
    return rememberNewItem({
        sku: createInternalSku((id) => Catalog.get(id) != null),
        barcode,
        name: ''
    });
}

/** @param {item} item */
async function rememberNewItem(item) {
    const saved = await Catalog.set(item, true);
    if (!saved) return null;

    logger.addRow({ action: "NEW_ITEM", sku: item.sku, barcode: item.barcode, itemName: item.name })
    statistic.catalogUpdated();
    Feedback.toast.success(`המוצר "${productLabel(item)}" נוסף בהצלחה למערכת!`)
    return item;
}

export const actions = {
    getItem,
    getItemByName,
    counterUpdated,
    undoLast,
    createItem
}