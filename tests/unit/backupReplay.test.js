import { describe, expect, it } from 'vitest';
import { parseBackupRow } from '../../src/core/backupFormat.js';
import { barcodesOverlap, itemBarcodes, replayBackup } from '../../src/core/backupReplay.js';

/** @param {Partial<import('../../src/core/backupFormat.js').BackupRow> & { action: string }} row */
function row(fields) {
    return parseBackupRow([
        '1.1.2026',
        '10:00',
        fields.action,
        fields.sku ?? '',
        fields.qtyText ?? '',
        fields.barcode ?? '',
        fields.barcode2 ?? '',
        fields.name ?? '',
        fields.counted ? '1' : '0',
    ]);
}

const milk = { sku: '100', name: 'חלב', barcode: '111', barcode2: '222', qty: 4 };

describe('חפיפת ברקודים', () => {
    it('חפיפה חלקית נחשבת לאותו מוצר', () => {
        expect(barcodesOverlap(itemBarcodes(milk), ['222', '333'])).toBe(true);
        expect(barcodesOverlap(itemBarcodes(milk), ['333'])).toBe(false);
    });
});

describe('הרצת גיבוי', () => {
    it('משחזר הוספה, ביטול וביצוע מחדש', async () => {
        const result = await replayBackup([
            row({ action: 'BEGIN_COUNT', sku: 'count-1', qtyText: '10' }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '2', barcode: '111', name: 'חלב', counted: true }),
            row({ action: 'UNDO', sku: '100', qtyText: '0', barcode: '111', counted: false }),
            row({ action: 'REDO', sku: '100', qtyText: '2', barcode: '111', counted: true }),
        ], [milk], async () => 'overwrite');

        const item = result.items.find((entry) => entry.sku === '100');
        expect(item?.qty).toBe(2);
        expect(result.counted).toEqual(['100']);
        expect(result.countId).toBe('count-1');
    });

    it('חפיפה חלקית משאירה את מוצר הקטלוג ומחילה עליו את הכמות', async () => {
        let asked = 0;
        const result = await replayBackup([
            row({ action: 'BEGIN_COUNT', sku: 'count-1', qtyText: '10' }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '3', barcode: '222', barcode2: '333', name: 'חלב אחר', counted: true }),
        ], [milk], async () => {
            asked += 1;
            return 'overwrite';
        });

        const item = result.items.find((entry) => entry.sku === '100');
        expect(asked).toBe(0);
        expect(item?.qty).toBe(3);
        expect(item?.barcode).toBe('111');
        expect(item?.barcode2).toBe('222');
        expect(item?.name).toBe('חלב');
    });

    it('בלי חפיפה, דילוג משתיק את השורות הבאות של אותו מק"ט וברקוד', async () => {
        const result = await replayBackup([
            row({ action: 'BEGIN_COUNT', sku: 'count-1', qtyText: '10' }),
            row({ action: 'NEW_ITEM', sku: '100', barcode: '999', name: 'אחר' }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '5', barcode: '999', name: 'אחר', counted: true }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '1', barcode: '111', name: 'חלב', counted: true }),
        ], [milk], async () => 'skip');

        const item = result.items.find((entry) => entry.sku === '100');
        expect(item?.qty).toBe(1);
        expect(item?.barcode).toBe('111');
        expect(result.skippedRows).toBe(2);
        expect(result.counted).toEqual(['100']);
    });

    it('השארת שני המוצרים מנתבת שורה לפי הברקוד', async () => {
        const result = await replayBackup([
            row({ action: 'BEGIN_COUNT', sku: 'count-1', qtyText: '10' }),
            row({ action: 'NEW_ITEM', sku: '100', barcode: '999', name: 'אחר' }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '4', barcode: '999', name: 'אחר', counted: true }),
            row({ action: 'ADD_QTY', sku: '100', qtyText: '2', barcode: '111', name: 'חלב', counted: true }),
        ], [milk], async () => 'both');

        const catalogItem = result.items.find((entry) => entry.sku === '100');
        const fileItem = result.items.find((entry) => entry.sku !== '100');
        expect(catalogItem?.qty).toBe(2);
        expect(fileItem?.qty).toBe(4);
        expect(fileItem?.barcode).toBe('999');
        expect(result.counted).toHaveLength(2);
    });

    it('מוצר חסר נוצר מהשורה', async () => {
        const result = await replayBackup([
            row({ action: 'BEGIN_COUNT', sku: 'count-1', qtyText: '10' }),
            row({ action: 'NEW_ITEM', sku: '300', barcode: '333', barcode2: '444', name: 'לחם' }),
            row({ action: 'SET_QTY', sku: '300', qtyText: '7', barcode: '333', name: 'לחם', counted: true }),
        ], [], async () => 'overwrite');

        const item = result.items.find((entry) => entry.sku === '300');
        expect(item?.name).toBe('לחם');
        expect(item?.barcode2).toBe('444');
        expect(item?.qty).toBe(7);
        expect(result.counted).toEqual(['300']);
    });
});
