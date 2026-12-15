/** מק"ט שנוצר כאן. לא מחליפים את הקידומת: מזהים שכבר נשמרו נשענים עליה. */
export const INTERNAL_SKU_PREFIX = '$$__sf--';

/** @param {unknown} sku */
export function isInternalSku(sku) {
    if (sku == null) return false;
    return String(sku).startsWith(INTERNAL_SKU_PREFIX);
}

/**
 * @param {(id: string) => boolean} taken
 */
export function createInternalSku(taken) {
    let id;
    do {
        id = INTERNAL_SKU_PREFIX + Math.random().toString(36).substring(2, 8).toUpperCase();
    } while (taken(id));
    return id;
}

/**
 * עמודת המק"ט בייצוא. מזהה פנימי יוצא ריק.
 * @param {unknown} sku
 */
export function skuForExport(sku) {
    if (sku == null || isInternalSku(sku)) return '';
    return String(sku);
}

/**
 * תווית בודדת: שם, אחרת מק"ט של הקופה, אחרת ברקוד.
 * @param {{ name?: string, sku?: string | number, barcode?: string }} item
 */
export function productLabel(item) {
    const name = item.name == null ? '' : String(item.name).trim();
    if (name) return name;
    const sku = item.sku == null ? '' : String(item.sku).trim();
    if (sku && !isInternalSku(sku)) return sku;
    const barcode = item.barcode == null ? '' : String(item.barcode).trim();
    if (barcode) return barcode;
    return sku;
}

/**
 * בחירה שמורה גוברת. בלי בחירה — ההתראה דלוקה רק אם נטען קובץ קטלוג.
 * @param {boolean} catalogFromFile
 * @param {boolean | null} choice
 */
export function unknownAlertOn(catalogFromFile, choice) {
    if (choice === true || choice === false) return choice;
    return catalogFromFile;
}
