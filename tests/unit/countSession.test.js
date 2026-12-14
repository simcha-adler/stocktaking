import { describe, expect, it } from 'vitest';
import { createCountMeta, hasCountData, hasSessionData } from '../../src/core/countMeta.js';

describe('מתי יש ספירה למחוק', () => {
    it('קטלוג, נספרים או יומן ביטול', () => {
        expect(hasSessionData({ catalogSize: 0, countedSize: 0, undoSize: 0 })).toBe(false);
        expect(hasSessionData({ catalogSize: 2, countedSize: 0, undoSize: 0 })).toBe(true);
        expect(hasSessionData({ catalogSize: 0, countedSize: 1, undoSize: 0 })).toBe(true);
        expect(hasSessionData({ catalogSize: 0, countedSize: 0, undoSize: 1 })).toBe(true);
    });
});

describe('נתוני ספירה', () => {
    it('קטלוג בלי כמויות הוא לא ספירה', () => {
        expect(hasCountData({ countedSize: 0, undoSize: 0, hasQuantity: false })).toBe(false);
        expect(hasCountData({ countedSize: 1, undoSize: 0, hasQuantity: false })).toBe(true);
        expect(hasCountData({ countedSize: 0, undoSize: 1, hasQuantity: false })).toBe(true);
        expect(hasCountData({ countedSize: 0, undoSize: 0, hasQuantity: true })).toBe(true);
    });
});

describe('מזהה ספירה', () => {
    it('נוצר מזהה ותאריך חדשים', () => {
        const meta = createCountMeta(1000);
        expect(meta.startedAt).toBe(1000);
        expect(meta.countId.length).toBeGreaterThan(4);
        expect(createCountMeta(1000).countId).not.toBe(meta.countId);
    });
});
