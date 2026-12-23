import { describe, expect, it } from 'vitest';
import { catalogStatusMark, catalogStatusText, splitCatalogDelete } from '../../src/core/catalogDelete.js';

describe('מחיקת קטלוג', () => {
    it('משאירה מוצר שנספר או שיש עליו כמות, ומוחקת את השאר', () => {
        const counted = { sku: '1', name: 'חלב', qty: 2 };
        const qtyOnly = { sku: '2', name: 'לחם', qty: 1 };
        const idle = { sku: '3', name: 'גבינה', qty: 0 };
        const { keep, drop } = splitCatalogDelete(
            [counted, qtyOnly, idle],
            (sku) => sku === '1'
        );
        expect(keep).toEqual([counted, qtyOnly]);
        expect(drop).toEqual([idle]);
    });
});

describe('סטטוס קטלוג בבית', () => {
    it('קטלוג ריק מבחין בין התראה כבויה לדלוקה', () => {
        expect(catalogStatusText(0, false)).toContain('סרוק ברקודים ללא שמות');
        expect(catalogStatusText(0, true)).toContain('טופס יצירה');
        expect(catalogStatusText(2, false)).toBe('✅ קטלוג טעון (2 מוצרים)');
    });

    it('במסך צר נשאר רק הסמל של טעון או לא טעון', () => {
        expect(catalogStatusMark(0)).toBe('⚠️');
        expect(catalogStatusMark(2)).toBe('✅');
    });
});
