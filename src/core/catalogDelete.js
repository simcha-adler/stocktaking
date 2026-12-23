/**
 * מחיקת קטלוג משאירה מוצר שנספר. הכמות יושבת על המוצר עצמו.
 * @param {item[]} items
 * @param {(sku: string | number) => boolean} counted
 * @returns {{ keep: item[], drop: item[] }}
 */
export function splitCatalogDelete(items, counted) {
    /** @type {item[]} */
    const keep = [];
    /** @type {item[]} */
    const drop = [];
    for (const item of items) {
        const sku = item.sku;
        const qty = Number(item.qty) || 0;
        if (sku != null && (counted(sku) || qty !== 0)) keep.push(item);
        else drop.push(item);
    }
    return { keep, drop };
}

/**
 * שורת הסטטוס במסך הבית. קטלוג ריק תלוי בהתראה על מוצר לא קיים.
 * @param {number} catalogSize
 * @param {boolean} alertOn
 */
export function catalogStatusText(catalogSize, alertOn) {
    if (catalogSize > 0) return `✅ קטלוג טעון (${catalogSize} מוצרים)`;
    if (alertOn) return '⚠️ קטלוג לא טעון - ברקוד לא מוכר יפתח טופס יצירה';
    return '⚠️ קטלוג לא טעון - סרוק ברקודים ללא שמות';
}

/**
 * הסמל של סטטוס הקטלוג, כשבכותרת הצרה אין מקום למשפט.
 * @param {number} catalogSize
 */
export function catalogStatusMark(catalogSize) {
    return catalogSize > 0 ? '✅' : '⚠️';
}
