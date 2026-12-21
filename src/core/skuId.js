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
 * ברקוד להצגה בשדה היחיד: barcode, ואם הוא ריק אז barcode2.
 * @param {{ barcode?: string, barcode2?: string }} item
 */
export function barcodeForDisplay(item) {
    const barcode = item.barcode == null ? '' : String(item.barcode).trim();
    if (barcode) return barcode;
    return item.barcode2 == null ? '' : String(item.barcode2).trim();
}

/**
 * שורת בחירה: שם, ברקוד, ומק"ט של הקופה. מק"ט פנימי לא מוצג.
 * @param {{ name?: string, sku?: string | number, barcode?: string, barcode2?: string }} item
 */
export function productChoiceLabel(item) {
    const parts = [item.name && String(item.name).trim() ? String(item.name).trim() : 'ללא שם'];
    const barcode = barcodeForDisplay(item);
    const barcode2 = item.barcode2 == null ? '' : String(item.barcode2).trim();
    if (barcode && barcode2 && barcode2 !== barcode) parts.push(`ברקוד ${barcode} / ${barcode2}`);
    else if (barcode) parts.push(`ברקוד ${barcode}`);
    const sku = skuForExport(item.sku);
    if (sku) parts.push(`מק"ט ${sku}`);
    return parts.join(' · ');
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
