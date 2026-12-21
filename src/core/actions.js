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

/** טופס יצירה אושר בלי מק"ט, ברקוד ושם. */
export const EMPTY_ITEM_FORM = 'empty-item-form';


/**
 * @param {{ item?: item, qty?: number, overwrite?: boolean }} args
 */
async function counterUpdated({ item, qty = 1, overwrite = false }) {
    if (!item || item.sku == null) {
        Sounder.error();
        return await Feedback.alert({ message: 'מוצר לא מזוהה. ספירת המוצר בוטלה.' });
    }

    await logger.ensureReady();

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

    actionLog.clearRedo();
    await logger.addRow({
        action: overwrite ? 'SET_QTY' : 'ADD_QTY',
        sku: item.sku,
        qty,
        barcode: item.barcode,
        barcode2: item.barcode2,
        itemName: item.name,
        counted: true,
    });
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
    await logger.ensureReady();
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

    actionLog.pushRedo(entry);
    await logger.addRow({
        action: 'UNDO',
        sku: entry.sku,
        qty: effect.qty,
        barcode: item.barcode,
        barcode2: item.barcode2,
        itemName: item.name,
        counted: !effect.removeFromCounted,
    });
    statistic.whenCount(-entry.delta);
    Sounder.success();
    Feedback.toast.success('הפעולה האחרונה בוטלה');
    return { applied: true };
}

/** מחזיר את הפעולה האחרונה שבוטלה, אם הכמות עדיין תואמת. */
async function redoLast() {
    const entry = actionLog.popRedo();
    if (!entry) {
        Feedback.toast.info('אין מה לבצע שוב');
        Sounder.warning();
        return { applied: false };
    }

    const item = Catalog.get(entry.sku);
    const qty = item ? (Number(item.qty) || 0) : null;
    if (!item || qty !== entry.prevQty) {
        Feedback.toast.info('אין מה לבצע שוב');
        Sounder.warning();
        return { applied: false };
    }

    await logger.ensureReady();

    const beforeLog = actionLog.get();
    item.qty = entry.newQty;
    inventory.addItem(item);
    actionLog.push(entry);

    try {
        await DBManager.saveCountAction({ item, log: actionLog.get() });
    } catch (err) {
        item.qty = entry.prevQty;
        if (!entry.wasCounted && item.sku != null) inventory.remove(item.sku);
        actionLog.replace(beforeLog);
        actionLog.pushRedo(entry);
        Sounder.error();
        await Feedback.alert({ message: `שגיאה בשמירת הספירה: ${err} \n הפעולה בוטלה ולא תישמר אחרי רענון.` });
        return { applied: false };
    }

    await logger.addRow({
        action: 'REDO',
        sku: entry.sku,
        qty: entry.newQty,
        barcode: item.barcode,
        barcode2: item.barcode2,
        itemName: item.name,
        counted: true,
    });
    statistic.whenCount(entry.delta);
    Sounder.success();
    Feedback.toast.success('הפעולה בוצעה שוב');
    return { applied: true };
}

/**
 * טיפול ברשימת פריטים כאשר דרוש פריט מסויים.
 * @param {{ items?: item[], barcode?: string, toAdd?: boolean, kind?: 'barcode' | 'name' }} data
 * @returns {Promise<item | null | undefined | void | typeof EMPTY_ITEM_FORM>}
 */
async function getSpecItem({ items, barcode, toAdd = true, kind = 'barcode' }) {
    /** @type {item | null | undefined | typeof EMPTY_ITEM_FORM} */
    let item;
    if (!items || items.length === 0) {
        if (toAdd && barcode && !countPrefs.alertOn())
            item = await createGeneratedItem(barcode);
        else if (toAdd) {
            Sounder.warning();
            item = await createItem(barcode ?? '');
        } else {
            Sounder.error();
            return await Feedback.alert({ message: 'לא נמצא פריט כזה' })
        }
    } else if (items.length > 1) {
        Sounder.warning();
        item = await Modals.duplicate.go(items, kind);
    } else
        item = items[0];
    return item
}


/**
 * @param {string} barcode
 * @returns {Promise<item | null | undefined | void | typeof EMPTY_ITEM_FORM>}
 */
async function getItem(barcode) {
    const items = Catalog.getByBarcode(barcode);
    const item = await getSpecItem({ items, barcode })
    return item;
}

/**
 * @param {string} name
 * @returns {Promise<item | null | undefined | void | typeof EMPTY_ITEM_FORM>}
 */
async function getItemByName(name) {
    const items = Catalog.searchByName(name);
    const item = await getSpecItem({ items, barcode: '', toAdd: false, kind: 'name' })
    return item;
}

/**
 * בטופס היצירה Enter יורד לשדה הבא, ובשדה האחרון מעביר ל«הוסף».
 * Feedback שולח את הטופס ב-Enter, ואין לו אפשרות לשנות את זה.
 * @returns {() => void}
 */
function armCreateFormEnter() {
    /** @param {KeyboardEvent} e */
    const onKey = (e) => {
        if (e.key !== 'Enter') return;
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;
        const form = target.closest('#fb-dynamic-form');
        if (!(form instanceof HTMLFormElement)) return;
        if (target instanceof HTMLButtonElement) return;
        if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement))
            return;

        e.preventDefault();
        if (e.repeat) return;

        const fields = [...form.querySelectorAll('input, select, textarea')].filter((el) => {
            return (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
                && !el.disabled;
        });
        const index = fields.findIndex((el) => el === target);
        const next = index >= 0 ? fields[index + 1] : undefined;
        if (next instanceof HTMLElement) {
            next.focus();
            return;
        }
        const submit = form.querySelector('button[type="submit"]');
        if (submit instanceof HTMLElement) submit.focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
}

/**
 * אחראי על כל תהליך יצירת פריט חדש
 * @param {string} barcode 
 * @returns {Promise<item | null | typeof EMPTY_ITEM_FORM>}
 */
async function createItem(barcode = '') {
    const stopEnter = armCreateFormEnter();
    /** @type {item | null} */
    let item;
    try {
        item = /** @type {item | null} */ await Feedback.form({
            title: 'הברקוד לא נמצא בקטלוג',
            confirmBtn: 'הוסף',
            fields: [
                { label: 'מק"ט', name: 'sku' },
                { label: 'ברקוד', name: 'barcode', default: barcode },
                { label: 'שם המוצר', name: 'name' }
            ]
        });
    } finally {
        stopEnter();
    }

    if (!item) {
        Sounder.warning();
        return null;
    }

    if (typeof item.sku === 'string') item.sku = item.sku.trim();
    if (typeof item.name === 'string') item.name = item.name.trim();
    if (typeof item.barcode === 'string') item.barcode = item.barcode.trim();
    if (typeof item.barcode2 === 'string') item.barcode2 = item.barcode2.trim();

    if (!item.sku && !item.barcode && !item.name) {
        Sounder.warning();
        return EMPTY_ITEM_FORM;
    }

    return rememberNewItem(item, true);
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
    }, false);
}

/**
 * @param {item} item
 * @param {boolean} announce טוסט רק אחרי יצירה מהטופס
 */
async function rememberNewItem(item, announce) {
    await logger.ensureReady();
    const saved = await Catalog.set(item, true);
    if (!saved) return null;

    await logger.addRow({
        action: 'NEW_ITEM',
        sku: item.sku,
        barcode: item.barcode,
        barcode2: item.barcode2,
        itemName: item.name,
        counted: false,
    })
    statistic.catalogUpdated();
    if (announce)
        Feedback.toast.success(`המוצר "${productLabel(item)}" נוסף בהצלחה למערכת!`)
    return item;
}

export const actions = {
    getItem,
    getItemByName,
    counterUpdated,
    undoLast,
    redoLast,
    createItem
}
