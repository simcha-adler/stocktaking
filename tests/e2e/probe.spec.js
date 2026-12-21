// טסטים נקודתיים נכתבים כאן. מייבאים test ו-expect מ-./fixtures.js.
// אחרי הרצה ירוקה מוחקים אותם ומשאירים את ההערה.
// מתי מעבירים ל-stable.spec.js לפני המחיקה: הכלל הקבוע e2e.

import { expect, test } from './fixtures.js';
import { importCatalog, openCount, scan } from './helpers.js';

test.beforeEach(async ({ page }) => {
    page.on('console', (msg) => console.log('BROWSER', msg.text()));
    await page.goto('/');
});

test('טופס יצירה ריק מחזיר לברקוד עם הינט', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000099');
    const dialog = page.getByRole('dialog', { name: 'הברקוד לא נמצא בקטלוג' });
    await expect(dialog).toBeVisible();
    const cleared = await dialog.locator('form').evaluate((form) => {
        const inputs = [...form.querySelectorAll('input')].map((input) => ({ name: input.name, value: input.value }));
        for (const input of form.querySelectorAll('input')) input.value = '';
        const after = [...form.querySelectorAll('input')].map((input) => ({ name: input.name, value: input.value }));
        /** @type {HTMLFormElement} */ (form).requestSubmit();
        return { inputs, after };
    });
    console.log('cleared', JSON.stringify(cleared));
    await expect(page.locator('#emptyItemHint')).toBeVisible();
    await expect(page.locator('#emptyItemHint')).toHaveText('אין שום מידע על הפריט');
    await expect(page.locator('#barcodeInput')).toBeFocused();
    await expect(page.getByText('נוסף בהצלחה')).toHaveCount(0);
});

test('חיפוש שם מ-3 תווים בלי התאמה מציג הינט', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await page.locator('#nameInput').fill('אב');
    await expect(page.locator('#nameEmptyHint')).toBeHidden();
    await page.locator('#nameInput').fill('אבג');
    await expect(page.locator('#nameEmptyHint')).toBeVisible();
    await expect(page.locator('#nameEmptyHint')).toHaveText('לא נמצא פריט כזה');
    await page.locator('#nameInput').fill('חל');
    await expect(page.locator('#nameEmptyHint')).toBeHidden();
});

test('בטופס יצירה Enter יורד לשדה הבא ואז ל«הוסף»', async ({ page }) => {
    await importCatalog(page, ['100,7290000000011,חלב']);
    await openCount(page);
    await scan(page, '7290000000099');
    const dialog = page.getByRole('dialog', { name: 'הברקוד לא נמצא בקטלוג' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input[name="sku"]')).toBeFocused();
    await expect(page.getByText('נוסף בהצלחה')).toHaveCount(0);

    await dialog.locator('input[name="sku"]').press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input[name="barcode"]')).toBeFocused();

    await dialog.locator('input[name="barcode"]').press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input[name="name"]')).toBeFocused();

    await dialog.locator('input[name="name"]').press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'הוסף', exact: true })).toBeFocused();
    await expect(page.getByText('נוסף בהצלחה')).toHaveCount(0);

    await dialog.getByRole('button', { name: 'הוסף', exact: true }).press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.locator('.fb-toast-text', { hasText: 'נוסף בהצלחה' })).toBeVisible();
});

test('ברקוד לא מוכר בלי קטלוג לא מוציא טוסט יצירה', async ({ page }) => {
    await openCount(page);
    await scan(page, '7290000000099');
    await expect(page.locator('#nameInput')).toHaveValue('');
    await expect(page.getByText('נוסף בהצלחה')).toHaveCount(0);
    await page.locator('#addBtn').click();
    await expect(page.locator('#statTotal')).toHaveText('1');
});
