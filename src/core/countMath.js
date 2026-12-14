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
