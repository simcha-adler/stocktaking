import { describe, expect, it } from 'vitest';
import { classifyImport, describeDuplicateChoice, hasIdentifier, resolveDuplicate } from '../../src/core/catalogMerge.js';

describe('מזהה בשורה', () => {
    it('דורש ערך בשדה ממופה אחד לפחות', () => {
        expect(hasIdentifier({ sku: '', name: '', barcode: '' })).toBe(false);
        expect(hasIdentifier({})).toBe(false);
        expect(hasIdentifier({ sku: '   ', name: undefined })).toBe(false);
        expect(hasIdentifier({ name: 'חלב' })).toBe(true);
        expect(hasIdentifier({ barcode2: '88' })).toBe(true);
    });
});

describe('דיאלוג כפילות', () => {
    it('מציג את המוצר בקטלוג מול השורה מהקובץ', () => {
        const text = describeDuplicateChoice(
            { sku: '100', name: 'ישן', barcode: '1', barcode2: '2', qty: 4 },
            [{ sku: '100', name: 'חדש', barcode: '9', barcode2: '8' }]
        );
        expect(text).toContain('דלג ישאיר:');
        expect(text).toContain('שם ישן');
        expect(text).toContain('כמות שנספרה 4');
        expect(text).toContain('עדכן יכתוב:');
        expect(text).toContain('שם חדש');
        expect(text).toContain('הכמות שנספרה נשארת.');
    });

    it('בכפילות בתוך הקובץ דלג הוא הראשונה ועדכן הוא האחרונה', () => {
        const text = describeDuplicateChoice(null, [
            { sku: '300', name: 'ראשון', barcode: '1' },
            { sku: '300', name: 'אמצע', barcode: '2' },
            { sku: '300', name: 'אחרון', barcode: '3' },
        ]);
        expect(text.indexOf('שם ראשון')).toBeLessThan(text.indexOf('שם אחרון'));
        expect(text).toContain('שורות האמצע לא נשמרות');
    });
});

describe('מיזוג קטלוג', () => {
    const existing = [{ sku: '100', name: 'חלב ישן', barcode: '111', qty: 4 }];

    it('מפריד מוצר חדש מכפילות מול הקטלוג ומכפילות בתוך הקובץ', () => {
        const { toInsert, duplicates } = classifyImport(existing, [
            { sku: '200', name: 'לחם', barcode: '222' },
            { sku: '100', name: 'חלב חדש', barcode: '333' },
            { sku: '300', name: 'ראשון', barcode: '1' },
            { sku: '300', name: 'שני', barcode: '2' },
            { sku: '', name: 'בלי מקט', barcode: '9' }
        ]);
        expect(toInsert.map((item) => item.sku)).toEqual(['', '200']);
        expect(duplicates.map((dup) => dup.sku)).toEqual(['100', '300']);
        expect(duplicates[0].existing.qty).toBe(4);
        expect(duplicates[1].existing).toBeNull();
    });

    it('עדכון שומר את הכמות שנספרה ומחליף שם וברקוד לפי השורה האחרונה', () => {
        const resolved = resolveDuplicate('update', existing[0], [
            { sku: '100', name: 'אמצע', barcode: '1' },
            { sku: '100', name: 'אחרון', barcode: '2', barcode2: '8' }
        ]);
        expect(resolved).toEqual({
            action: 'update',
            item: { sku: '100', name: 'אחרון', barcode: '2', barcode2: '8', qty: 4 }
        });
    });

    it('דילוג על מוצר קיים לא משנה אותו, ודילוג על כפילות חדשה משאיר את השורה הראשונה', () => {
        expect(resolveDuplicate('skip', existing[0], [{ sku: '100', name: 'חדש', barcode: '9' }])).toEqual({ action: 'noop' });
        expect(resolveDuplicate('skip', null, [
            { sku: '300', name: 'ראשון', barcode: '1' },
            { sku: '300', name: 'שני', barcode: '2' }
        ]).item.name).toBe('ראשון');
    });

    it('עמודה שלא מופתה לא מוחקת שם קיים', () => {
        const resolved = resolveDuplicate('update', existing[0], [
            { sku: '100', barcode: '999' }
        ]);
        expect(resolved.item.name).toBe('חלב ישן');
        expect(resolved.item.barcode).toBe('999');
        expect(resolved.item.qty).toBe(4);
    });
});
