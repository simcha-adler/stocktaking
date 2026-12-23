import { expect } from '@playwright/test';

/**
 * טוען קטלוג בלי כפילויות מק"ט. השורה הראשונה בקובץ היא כותרת sku,barcode,name.
 * שם שמכיל פסיק לא עובר מכאן.
 * @param {import('@playwright/test').Page} page
 * @param {string[]} dataLines שורות בלי כותרת, למשל `100,7290000000011,חלב`
 */
export async function importCatalog(page, dataLines) {
    const csv = ['sku,barcode,name', ...dataLines].join('\n');
    await page.locator('#csvInput').setInputFiles({
        name: 'catalog.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(csv, 'utf8'),
    });
    const modal = page.locator('#csvMappingModal');
    await expect(modal).toBeVisible();
    await page.locator('#mapSku').selectOption({ label: 'sku' });
    await page.locator('#mapBarcode').selectOption({ label: 'barcode' });
    await page.locator('#mapName').selectOption({ label: 'name' });
    await page.locator('#confirmMappingBtn').click();
    await expect(modal).toBeHidden();
    await expect(page.locator('#catalogStatus')).toContainText(`קטלוג טעון (${dataLines.length} מוצרים)`);
}

/** @param {import('@playwright/test').Page} page */
export async function openCount(page) {
    await page.locator('#startScanBtn').click();
    await expect(page.locator('#scanScreen')).toBeVisible();
}

/**
 * Enter בשדה הברקוד. אם נפתח דיאלוג, השליטה נשארת אצל הטסט.
 * @param {import('@playwright/test').Page} page
 * @param {string} barcode
 */
export async function scan(page, barcode) {
    const input = page.locator('#barcodeInput');
    await input.fill(barcode);
    await input.press('Enter');
}

/** @param {import('@playwright/test').Page} page */
export function highlightedRow(page) {
    return page.locator('#inventoryBody tr.highlight-row');
}

/**
 * חוזר הביתה אם צריך, ופותח «סגירת ספירה ואיפוס» מהתפריט.
 * @param {import('@playwright/test').Page} page
 */
export async function closeCountFromMenu(page) {
    if (await page.locator('#scanScreen').isVisible())
        await page.locator('#endScanBtn').click();
    await expect(page.locator('#homeScreen')).toBeVisible();
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#closeCountBtn').click();
}
