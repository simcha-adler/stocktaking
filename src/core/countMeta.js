/**
 * יש מה למחוק בסגירה: קטלוג, פריט שנספר, או שורת ביטול.
 * חיבור לקובץ גיבוי לבדו לא נחשב.
 * @param {{ catalogSize: number, countedSize: number, undoSize: number }} state
 */
export function hasSessionData({ catalogSize, countedSize, undoSize }) {
    return catalogSize > 0 || countedSize > 0 || undoSize > 0;
}

/**
 * נתוני ספירה קיימים: משהו נספר, או שנשארה שורת ביטול.
 * קטלוג בלי כמויות הוא הכנה לספירה, לא שאריות של ספירה.
 * @param {{ countedSize: number, undoSize: number, hasQuantity: boolean }} state
 */
export function hasCountData({ countedSize, undoSize, hasQuantity }) {
    return countedSize > 0 || undoSize > 0 || hasQuantity;
}

/** @param {number} [now] */
export function createCountMeta(now = Date.now()) {
    const countId = globalThis.crypto?.randomUUID?.()
        ?? Math.random().toString(36).slice(2);
    return { countId, startedAt: now };
}
