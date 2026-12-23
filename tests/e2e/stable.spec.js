import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures.js';
import { closeCountFromMenu, highlightedRow, importCatalog, openCount, scan } from './helpers.js';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('בלי נתונים הבית מציג קטלוג לא טעון, והכניסה לספירה מציגה 0%', async ({ page }) => {
    await expect(page.locator('#catalogStatus')).toContainText('קטלוג לא טעון');
    await expect(page.locator('#startScanLabel')).toHaveText('ספירה חדשה');
    await openCount(page);
    await expect(page.getByRole('heading', { name: 'מצב ספירה פעיל' })).toBeVisible();
    await expect(page.locator('#statUnique')).toHaveText('0');
    await expect(page.locator('#statTotal')).toHaveText('0');
    await expect(page.locator('#statProgress')).toHaveText('0%');
});

test('טעינת קטלוג מעדכנת את מספר המוצרים במסך הבית', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב', '200,7290000000028,לחם']);
    await expect(page.locator('#startScanLabel')).toHaveText('ספירה חדשה');
});

test('הוספה מצטברת נכתבת לטבלה, ביטול מוריד אחת, וחזרה לבית משאירה ספירה פתוחה', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
    await page.locator('#addBtn').click();
    await expect(highlightedRow(page)).toContainText('חלב');
    await expect(highlightedRow(page).locator('td').nth(2)).toHaveText('1');
    await expect(page.locator('#statTotal')).toHaveText('1');
    await expect(page.locator('#statProgress')).toHaveText('100%');

    await scan(page, '7290000000011');
    await page.locator('#qtyInput').fill('3');
    await page.locator('#addBtn').click();
    await expect(highlightedRow(page).locator('td').nth(2)).toHaveText('4');
    await expect(page.locator('#statUnique')).toHaveText('1');
    await expect(page.locator('#statTotal')).toHaveText('4');

    await page.locator('#undoBtn').click();
    await expect(page.locator('#inventoryBody tr')).toHaveCount(1);
    await expect(page.locator('#inventoryBody tr').locator('td').nth(2)).toHaveText('1');
    await expect(page.locator('#statTotal')).toHaveText('1');

    await page.locator('#endScanBtn').click();
    await expect(page.locator('#homeScreen')).toBeVisible();
    await expect(page.locator('#startScanLabel')).toHaveText('המשך בספירה');
    await expect(page.locator('#catalogStatus')).toContainText('קטלוג טעון (1 מוצרים)');
});

test('כמות 0 בהוספה לא נכתבת לטבלה', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#qtyInput').fill('0');
    await page.locator('#addBtn').click();
    await expect(page.locator('#inventoryBody tr')).toHaveCount(0);
    await expect(page.locator('#statTotal')).toHaveText('0');
    await expect(page.locator('#qtyInput')).toBeFocused();
});

test('אחרי קטלוג ברקוד לא מוכר פותח טופס, וביטול לא מוסיף שורה', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '999');
    await expect(page.getByText('הברקוד לא נמצא בקטלוג')).toBeVisible();
    await page.getByRole('button', { name: 'ביטול', exact: true }).click();
    await expect(page.locator('#inventoryBody tr')).toHaveCount(0);
    await expect(page.locator('#nameInput')).toHaveValue('');
});

test('בלי קטלוג ברקוד לא מוכר נספר בלי טופס', async ({ page }) => {
    await openCount(page);
    await scan(page, '999');
    await expect(page.getByText('הברקוד לא נמצא בקטלוג')).toHaveCount(0);
    await page.locator('#addBtn').click();
    const row = highlightedRow(page);
    await expect(row.locator('td').nth(0)).toHaveText('999');
    await expect(row.locator('td').nth(1)).toHaveText('ללא שם');
    await expect(row.locator('td').nth(2)).toHaveText('1');
    await expect(page.locator('#statProgress')).toHaveText('100%');
});

test('ברקוד משותף לא נבחר בביטול, ובחירה סופרת את המוצר שנבחר', async ({ page }) => {
    await importCatalog(page, ['1,111,אחד', '2,111,שתיים']);
    await openCount(page);
    await scan(page, '111');
    await expect(page.getByRole('dialog', { name: 'ברקוד משותף לכמה מוצרים' })).toBeVisible();
    await page.getByRole('button', { name: 'ביטול', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('#nameInput')).toHaveValue('');
    await expect(page.locator('#inventoryBody tr')).toHaveCount(0);

    await scan(page, '111');
    await expect(page.getByRole('dialog', { name: 'ברקוד משותף לכמה מוצרים' })).toBeVisible();
    await page.getByRole('button', { name: 'אחד · ברקוד 111 · מק"ט 1' }).click();
    await expect(page.locator('#nameInput')).toHaveValue('אחד');
    await page.locator('#addBtn').click();
    await expect(highlightedRow(page)).toContainText('אחד');
    await expect(page.locator('#statUnique')).toHaveText('1');
});

test('עדכון ידני דורס את הכמות אחרי אישור', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#addBtn').click();
    await expect(page.locator('#statTotal')).toHaveText('1');

    await scan(page, '7290000000011');
    await page.locator('#qtyInput').fill('5');
    await page.locator('#openEditBtn').click();
    await expect(page.getByText('פעולה זו תדרוס את הכמות הקיימת')).toBeVisible();
    await page.getByRole('button', { name: 'דרוס כמות קודמת' }).click();
    await expect(highlightedRow(page).locator('td').nth(2)).toHaveText('5');
    await expect(page.locator('#statTotal')).toHaveText('5');
});

test('הגדרות נפתחות מהתפריט ונסגרות בלי שמירה', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#openSettingsBtn').click();
    await expect(page.getByText('הגדרות מערכת')).toBeVisible();
    await expect(page.getByText('מצב תיקוף רציף')).toBeVisible();
    await expect(page.getByText('הצג הערות עזר')).toBeVisible();
    await expect(page.getByText('התראה על מוצר לא קיים')).toBeVisible();
    await page.getByRole('button', { name: 'ביטול', exact: true }).click();
    await expect(page.getByText('הגדרות מערכת')).toHaveCount(0);
});

test('ייצוא csv ממסך הבית מכיל את הפריט שנספר', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#addBtn').click();
    await page.locator('#endScanBtn').click();
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#exportBtn').click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'קובץ csv' }).click();
    const download = await downloadPromise;
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const text = await readFile(/** @type {string} */ (filePath), 'utf8');
    expect(text).toContain('7290000000011');
    expect(text).toContain('חלב');
});

test('סגירת ספירה ואיפוס מורידה csv ומשאירה את הקטלוג בלי כמות', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#addBtn').click();
    await closeCountFromMenu(page);
    await page.getByRole('button', { name: 'כן, למחוק' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'השאר את הקטלוג' }).click();
    const download = await downloadPromise;
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const text = await readFile(/** @type {string} */ (filePath), 'utf8');
    expect(text).toContain('חלב');

    await expect(page.locator('#homeScreen')).toBeVisible();
    await expect(page.locator('#catalogStatus')).toContainText('קטלוג טעון (1 מוצרים)');
    await expect(page.locator('#startScanLabel')).toHaveText('ספירה חדשה');
});

test('השלמת שם ממלאת ברקוד ושם, ושם שמתחיל בחיפוש מופיע ראשון', async ({ page }) => {
    await importCatalog(page, ['1,111,שוקו חלב', '2,222,חלב 3%']);
    await openCount(page);
    await page.locator('#nameInput').fill('חלב');
    const rows = page.locator('#nameSuggest li');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toHaveText('חלב 3% · ברקוד 222 · מק"ט 2');
    await expect(rows.nth(1)).toHaveText('שוקו חלב · ברקוד 111 · מק"ט 1');
    await rows.nth(0).click();
    await expect(page.locator('#nameInput')).toHaveValue('חלב 3%');
    await expect(page.locator('#barcodeInput')).toHaveValue('222');
    await expect(page.locator('#nameSuggest')).toBeHidden();
});

test('כמה תוצאות בשם פותחות תפריט עם כותרת של חיפוש שם', async ({ page }) => {
    await importCatalog(page, ['1,111,חלב טרי', '2,222,חלב עמיד']);
    await openCount(page);
    await page.locator('#nameInput').fill('חלב');
    await page.locator('#nameInput').press('Escape');
    await page.locator('#nameInput').press('Enter');
    await expect(page.getByText('כמה מוצרים מתאימים לשם')).toBeVisible();
    await expect(page.getByRole('button', { name: 'חלב טרי · ברקוד 111 · מק"ט 1' })).toBeVisible();
    await page.getByRole('button', { name: 'ביטול', exact: true }).click();
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
});

test('הקלדה בשם מוחקת ברקוד ובחירה, והוסף בלי מוצר מציג הודעה בדף', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
    await page.locator('#nameInput').fill('לחם');
    await expect(page.locator('#barcodeInput')).toHaveValue('');
    await page.locator('#nameInput').fill('');
    await page.locator('#addBtn').click();
    await expect(page.locator('#missingProductHint')).toBeVisible();
    await expect(page.locator('#missingProductHint')).toHaveText('לא הוזן מוצר');
    await expect(page.locator('#inventoryBody tr')).toHaveCount(0);
});

test('שם שלא נמצא פותח אלרט, והוסף עם ברקוד בלי Enter עדיין סופר', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await page.locator('#nameInput').fill('יוגורט');
    await page.locator('#nameInput').press('Escape');
    await page.locator('#nameInput').press('Enter');
    await expect(page.locator('#fb-dialog-message')).toHaveText('לא נמצא פריט כזה');
    await page.getByRole('button', { name: 'אישור' }).click();
    await expect(page.locator('#nameInput')).toBeFocused();

    await page.locator('#barcodeInput').fill('7290000000011');
    await page.locator('#addBtn').click();
    await expect(highlightedRow(page)).toContainText('חלב');
    await expect(page.locator('#statTotal')).toHaveText('1');
});

test('ביטול ואז בצע שוב מחזירים את הכמות', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#qtyInput').fill('3');
    await page.locator('#addBtn').click();
    await expect(page.locator('#statTotal')).toHaveText('3');

    await page.locator('#undoBtn').click();
    await expect(page.locator('#statTotal')).toHaveText('0');

    await page.locator('#redoBtn').click();
    await expect(page.locator('#statTotal')).toHaveText('3');
    await expect(page.locator('#inventoryBody')).toContainText('3');
});

test('ייצוא בלי פריטים שנספרו נעצר באלרט', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#exportBtn').click();
    await page.getByRole('button', { name: 'קובץ csv' }).click();
    await expect(page.getByText('אין מוצרים שנספרו')).toBeVisible();
    await page.getByRole('button', { name: 'אישור' }).click();
});

test('סגירה בלי ספירה אומרת שהקובץ לא ירד', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await closeCountFromMenu(page);
    await page.getByRole('button', { name: 'כן, למחוק' }).click();
    await page.getByRole('button', { name: 'השאר את הקטלוג' }).click();
    await expect(page.getByText('קובץ הספירה שנסגרה לא ירד כי לא נספרו מוצרים')).toBeVisible();
    await page.getByRole('button', { name: 'אישור' }).click();
    await expect(page.locator('#homeScreen')).toBeVisible();
    await expect(page.locator('#catalogStatus')).toContainText('קטלוג טעון (1 מוצרים)');
});

test('מחיקת קטלוג משאירה מוצר שנספר', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב', '200,7290000000028,לחם']);
    await openCount(page);
    await scan(page, '7290000000011');
    await page.locator('#addBtn').click();
    await page.locator('#endScanBtn').click();

    await page.locator('#openHamburgerBtn').click();
    await page.locator('#deleteCatalogBtn').click();
    await expect(page.getByText('יימחקו מוצרים שלא נספרו')).toBeVisible();
    await page.getByRole('button', { name: 'למחוק את הקטלוג' }).click();
    await expect(page.locator('#catalogStatus')).toContainText('קטלוג טעון (1 מוצרים)');

    await openCount(page);
    await scan(page, '7290000000011');
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
    await expect(page.locator('#statTotal')).toHaveText('1');
});

test('הוסף קטלוג מוצרים מהתפריט פותח את אשף המיפוי', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    const chooserPromise = page.waitForEvent('filechooser');
    await page.locator('#reloadCatalogBtn').click();
    const chooser = await chooserPromise;
    await chooser.setFiles({
        name: 'catalog.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('sku,barcode,name\n100,7290000000011,חלב\n', 'utf8'),
    });
    await expect(page.locator('#csvMappingModal')).toBeVisible();
});

test('התקן אפליקציה בתפריט תמיד גלוי, ובלי הצעת התקנה יש טוסט', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#installAppMenuBtn')).toBeVisible();
    await page.locator('#installAppMenuBtn').click();
    await expect(page.locator('span').filter({ hasText: 'הדפדפן לא מציע התקנה כרגע.' })).toBeVisible();
});

test('סמל החיפוש מחפש את הטקסט גם כשיש שורה מסומנת', async ({ page }) => {
    await importCatalog(page, ['1,111,חלב טרי', '2,222,חלב עמיד']);
    await openCount(page);
    await page.locator('#nameInput').fill('חלב');
    await expect(page.locator('#nameSuggest li').nth(0)).toHaveClass(/active/);
    await page.locator('#searchNameBtn').click();
    await expect(page.getByText('כמה מוצרים מתאימים לשם')).toBeVisible();
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
    await page.getByRole('button', { name: 'ביטול', exact: true }).click();
    await expect(page.locator('#nameInput')).toHaveValue('חלב');
});

test('מחשבון מארזים כותב כמות, וביטול לא משנה', async ({ page }) => {
    await openCount(page);
    await expect(page.locator('#qtyInput')).toHaveValue('1');
    await page.locator('#openQtyCalcBtn').click();
    await expect(page.locator('#qtyCalcSheet')).toBeVisible();
    await expect(page.locator('#calcModeUnits')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#calcCancelBtn').click();
    await expect(page.locator('#qtyCalcSheet')).toBeHidden();
    await expect(page.locator('#qtyInput')).toHaveValue('1');

    await page.locator('#openQtyCalcBtn').click();
    await page.locator('[data-digit="4"]').click();
    await page.locator('#calcConfirmBtn').click();
    await expect(page.locator('#qtyInput')).toHaveValue('4');

    await page.locator('#openQtyCalcBtn').click();
    await page.locator('#calcModePacks').click();
    await page.locator('[data-digit="1"]').click();
    await page.locator('[data-digit="2"]').click();
    await page.locator('[data-pack="packs"]').click();
    await page.locator('[data-digit="3"]').click();
    await page.locator('[data-pack="loose"]').click();
    await page.locator('[data-digit="2"]').click();
    await expect(page.locator('#calcTotal')).toHaveText('38');
    await page.locator('#calcConfirmBtn').click();
    await expect(page.locator('#qtyInput')).toHaveValue('38');

    await page.locator('#openQtyCalcBtn').click();
    await page.locator('#calcModePacks').click();
    await page.locator('[data-pack="packs"]').click();
    await page.locator('[data-digit="2"]').click();
    await page.locator('#calcConfirmBtn').click();
    await expect(page.locator('#calcPackHint')).toBeVisible();
    await expect(page.locator('#calcPackHint')).toHaveText('יש מארזים בלי יחידות במארז');
    await expect(page.locator('#qtyInput')).toHaveValue('38');
    await page.locator('#calcCancelBtn').click();
});

test('סמל הסריקה פותח מסגרת בלי מצלמה', async ({ page }) => {
    await openCount(page);
    await page.evaluate(() => {
        const devices = navigator.mediaDevices;
        if (!devices) return;
        devices.getUserMedia = () => {
            globalThis.document.documentElement.dataset.camera = 'called';
            return Promise.reject(new Error('camera'));
        };
    });
    await page.locator('#scanBarcodeBtn').click();
    await expect(page.locator('#barcodeScanSheet')).toBeVisible();
    await expect(page.getByText('צילום מהמצלמה יחובר כאן')).toBeVisible();
    await expect(page.locator('#barcodeScanSheet video')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-camera', 'called');
    await page.locator('#closeBarcodeScanBtn').click();
    await expect(page.locator('#barcodeScanSheet')).toBeHidden();
});

test('בלי קטלוג והתראה דלוקה, שורת הבית אומרת שייפתח טופס', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#openSettingsBtn').click();
    await page.getByText('התראה על מוצר לא קיים').click();
    await page.getByRole('button', { name: 'שמור שינויים' }).click();
    await expect(page.locator('#catalogStatus')).toContainText('טופס יצירה');
});

test('בספירה אין המבורגר, ויש חזרה לבית עם אנדו ורידו', async ({ page }) => {
    await expect(page.locator('#openHamburgerBtn')).toBeVisible();
    await openCount(page);
    await expect(page.locator('#openHamburgerBtn')).toBeHidden();
    await expect(page.locator('#endScanBtn')).toBeVisible();
    await expect(page.locator('#undoBtn')).toBeVisible();
    await expect(page.locator('#redoBtn')).toBeVisible();
    await expect(page.locator('#closeCountScreenBtn')).toHaveCount(0);
    await page.locator('#endScanBtn').click();
    await expect(page.locator('#homeScreen')).toBeVisible();
    await expect(page.locator('#openHamburgerBtn')).toBeVisible();
});

test('התפריט נסגר בהמבורגר, בלחיצה בחוץ וב-Escape', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeVisible();
    await expect(page.locator('#openHamburgerBtn')).toHaveAttribute('aria-expanded', 'true');

    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeHidden();

    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeVisible();
    await page.locator('#homeHeader h1').click();
    await expect(page.locator('#hamburgerMenu')).toBeHidden();

    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#hamburgerMenu')).toBeHidden();
    await expect(page.locator('#openHamburgerBtn')).toHaveAttribute('aria-expanded', 'false');
});

test('בזמן טעינת קטלוג הכותרת מכוסה', async ({ page }) => {
    const csv = ['sku,barcode,name', '100,7290000000011,חלב'].join('\n');
    const covered = page.waitForFunction(() => {
        const doc = globalThis.document;
        const loading = doc.getElementById('catalogLoading');
        const btn = doc.getElementById('openHamburgerBtn');
        if (!loading || !btn || loading.classList.contains('hidden')) return false;
        const box = btn.getBoundingClientRect();
        const el = doc.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return Boolean(el && el.closest('#catalogLoading'));
    });
    await page.locator('#csvInput').setInputFiles({
        name: 'catalog.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(csv, 'utf8'),
    });
    await covered;
    await expect(page.locator('#csvMappingModal')).toBeVisible();
});

test('פתיחת הגדרות סוגרת את התפריט, ולחיצה על כותרת קבוצה משאירה אותו', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeVisible();
    await page.locator('.menu-group').first().click();
    await expect(page.locator('#hamburgerMenu')).toBeVisible();
    await page.locator('#openSettingsBtn').click();
    await expect(page.locator('#hamburgerMenu')).toBeHidden();
    await expect(page.getByText('הגדרות מערכת')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('הגדרות מערכת')).toHaveCount(0);
});

test('כיבוי הערות עזר נשמר, והסמלים נשארים עם שם נגיש', async ({ page }) => {
    await page.locator('#openHamburgerBtn').click();
    await page.locator('#openSettingsBtn').click();
    await page.getByText('הצג הערות עזר').click();
    await page.getByRole('button', { name: 'שמור שינויים' }).click();
    await expect(page.locator('html')).toHaveClass(/tooltips-off/);
    await expect(page.locator('#openHamburgerBtn')).toHaveAttribute('aria-label', 'תפריט');

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/tooltips-off/);
});
