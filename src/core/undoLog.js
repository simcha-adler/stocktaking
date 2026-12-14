/**
 * יומן הפעולות האחרונות. מקור לתצוגה ולביטול, לא לקובץ הגיבוי.
 * @typedef {object} UndoEntry
 * @property {string | number} sku
 * @property {'ADD' | 'SET'} type
 * @property {number} delta
 * @property {number} prevQty
 * @property {number} newQty
 * @property {boolean} wasCounted
 * @property {number} ts
 */

/**
 * @param {UndoEntry[]} log מהישן לחדש
 * @param {UndoEntry} entry
 * @param {number} maxLength
 * @returns {UndoEntry[]}
 */
export function pushEntry(log, entry, maxLength) {
    const max = Math.max(1, Number(maxLength) || 1);
    const next = log.concat(entry);
    return next.length > max ? next.slice(next.length - max) : next;
}

/**
 * ביטול הפעולה האחרונה שעדיין תואמת לכמות הנוכחית.
 * רשומה שהמוצר שלה חסר, או שהכמות השתנתה, יוצאת מהיומן בלי החלת ביטול.
 * @param {UndoEntry[]} log
 * @param {(sku: string | number) => { qty?: number } | undefined} getItem
 * @returns {{ log: UndoEntry[], applied: UndoEntry | null, skipped: UndoEntry[] }}
 */
export function planUndo(log, getItem) {
    /** @type {UndoEntry[]} */
    const skipped = [];
    const next = log.slice();
    while (next.length) {
        const entry = next[next.length - 1];
        if (!entry) break;
        const item = getItem(entry.sku);
        const qty = item ? (Number(item.qty) || 0) : null;
        if (!item || qty !== entry.newQty) {
            const removed = next.pop();
            if (removed) skipped.push(removed);
            continue;
        }
        next.pop();
        return { log: next, applied: entry, skipped };
    }
    return { log: next, applied: null, skipped };
}

/**
 * @param {UndoEntry} entry
 * @returns {{ qty: number, removeFromCounted: boolean }}
 */
export function undoEffect(entry) {
    return { qty: entry.prevQty, removeFromCounted: !entry.wasCounted };
}
