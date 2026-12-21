import { describe, expect, it } from 'vitest';
import {
    INTERNAL_SKU_PREFIX,
    barcodeForDisplay,
    createInternalSku,
    isInternalSku,
    productChoiceLabel,
    productLabel,
    skuForExport,
    unknownAlertOn
} from '../../src/core/skuId.js';

describe('מק"ט פנימי', () => {
    it('מזהה רק מחרוזת עם הקידומת', () => {
        expect(isInternalSku(`${INTERNAL_SKU_PREFIX}ABC123`)).toBe(true);
        expect(isInternalSku('$$__sf-')).toBe(false);
        expect(isInternalSku('100')).toBe(false);
        expect(isInternalSku(100)).toBe(false);
        expect(isInternalSku(null)).toBe(false);
        expect(isInternalSku('')).toBe(false);
    });

    it('נוצר עם הקידומת ועוקף מזהה תפוס', () => {
        const first = createInternalSku(() => false);
        expect(first.startsWith(INTERNAL_SKU_PREFIX)).toBe(true);
        expect(first.length).toBe(INTERNAL_SKU_PREFIX.length + 6);

        const blocked = new Set();
        const second = createInternalSku((id) => {
            if (blocked.size === 0) {
                blocked.add(id);
                return true;
            }
            return blocked.has(id);
        });
        expect(blocked.has(second)).toBe(false);
        expect(second.startsWith(INTERNAL_SKU_PREFIX)).toBe(true);
    });

    it('לא יוצא לקופה, ומק"ט רגיל יוצא כמו שהוא', () => {
        expect(skuForExport(`${INTERNAL_SKU_PREFIX}ABC123`)).toBe('');
        expect(skuForExport('100')).toBe('100');
        expect(skuForExport(100)).toBe('100');
        expect(skuForExport(null)).toBe('');
        expect(skuForExport('')).toBe('');
    });
});

describe('ברקוד להצגה', () => {
    it('שדה אחד: barcode, ואם הוא ריק אז barcode2', () => {
        expect(barcodeForDisplay({ barcode: '111', barcode2: '222' })).toBe('111');
        expect(barcodeForDisplay({ barcode: '', barcode2: '222' })).toBe('222');
        expect(barcodeForDisplay({ barcode2: '222' })).toBe('222');
        expect(barcodeForDisplay({})).toBe('');
    });
});

describe('שורת בחירת מוצר', () => {
    const internal = `${INTERNAL_SKU_PREFIX}ABC123`;

    it('מציגה שם, ברקוד ומק"ט של הקופה, בלי מק"ט פנימי', () => {
        expect(productChoiceLabel({ name: 'חלב', sku: '100', barcode: '729' }))
            .toBe('חלב · ברקוד 729 · מק"ט 100');
        expect(productChoiceLabel({ name: 'חלב', sku: internal, barcode: '729' }))
            .toBe('חלב · ברקוד 729');
        expect(productChoiceLabel({ sku: internal })).toBe('ללא שם');
        expect(productChoiceLabel({ name: 'חלב', barcode: '111', barcode2: '222' }))
            .toBe('חלב · ברקוד 111 / 222');
    });
});

describe('תווית מוצר', () => {
    const internal = `${INTERNAL_SKU_PREFIX}ABC123`;

    it('מעדיף שם, ואחר כך מק"ט אמיתי, ואחר כך ברקוד', () => {
        expect(productLabel({ name: 'חלב', sku: '100', barcode: '729' })).toBe('חלב');
        expect(productLabel({ name: '  ', sku: '100', barcode: '729' })).toBe('100');
        expect(productLabel({ name: '', sku: internal, barcode: '729' })).toBe('729');
        expect(productLabel({ sku: internal })).toBe(internal);
    });
});

describe('התראה על מוצר לא קיים', () => {
    it('ברירת המחדל עוקבת אחרי קובץ הקטלוג, ובחירה שמורה גוברת', () => {
        expect(unknownAlertOn(false, null)).toBe(false);
        expect(unknownAlertOn(true, null)).toBe(true);
        expect(unknownAlertOn(true, false)).toBe(false);
        expect(unknownAlertOn(false, true)).toBe(true);
    });
});
