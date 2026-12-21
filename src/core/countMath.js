/**
 * חישוב כמות על מוצר קיים. לא משנה את האובייקט.
 * @param {number | undefined} prevQty
 * @param {number} qty
 * @param {boolean} overwrite
 * @returns {{ type: 'ADD' | 'SET', prevQty: number, newQty: number, delta: number }}
 */
export function applyQty(prevQty, qty, overwrite) {
    const prev = Number(prevQty) || 0;
    const amount = Number(qty) || 0;
    if (overwrite)
        return { type: 'SET', prevQty: prev, newQty: amount, delta: amount - prev };
    return { type: 'ADD', prevQty: prev, newQty: prev + amount, delta: amount };
}

/**
 * לפני כתיבה. שלילי דורש אישור. אפס בהוספה לא נכתב. אפס בדריסה ממשיך לאישור הדריסה.
 * @param {number} qty
 * @param {boolean} overwrite
 * @returns {'confirm-negative' | 'ignore' | 'continue'}
 */
export function classifyQtyInput(qty, overwrite) {
    if (qty < 0) return 'confirm-negative';
    if (qty === 0 && !overwrite) return 'ignore';
    return 'continue';
}

/**
 * סה"כ יחידות: יחידות במארז כפול מספר המארזים, ועוד יחידות בודדות.
 * @param {number} unitsPerPack
 * @param {number} packs
 * @param {number} loose
 */
export function packTotal(unitsPerPack, packs, loose) {
    return unitsPerPack * packs + loose;
}
