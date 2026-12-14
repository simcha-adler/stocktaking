import { describe, expect, it } from 'vitest';
import { classifyImport, dropHeaderRow, isHeaderItem, resolveDuplicate } from '../../src/core/catalogMerge.js';

describe('שורת כותרת', () => {
    it('מזהה שורת כותרת בעברית ולא מוצר שהשם שלו דומה לתווית', () => {
        expect(isHeaderItem({ sku: 'מק"ט', name: 'שם', barcode: 'ברקוד' })).toBe(true);
        expect(isHeaderItem({ sku: '100', name: 'שם מוצר', barcode: '729000' })).toBe(false);
    });

    it('מוריד רק את השורה הראשונה כשהיא כותרת', () => {
        const { rows, headerSkipped } = dropHeaderRow([
            { sku: 'sku', name: 'name', barcode: 'barcode' },
            { sku: '100', name: 'חלב', barcode: '111' }
        ]);
        expect(headerSkipped).toBe(true);
        expect(rows).toEqual([{ sku: '100', name: 'חלב', barcode: '111' }]);
    });

    it('משאיר קובץ בלי כותרת', () => {
        const source = [{ sku: '100', name: 'חלב', barcode: '111' }];
        const { rows, headerSkipped } = dropHeaderRow(source);
        expect(headerSkipped).toBe(false);
        expect(rows).toEqual(source);
        expect(rows).not.toBe(source);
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
