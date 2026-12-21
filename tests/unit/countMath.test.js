import { describe, expect, it } from 'vitest';
import { applyQty, classifyQtyInput, packTotal } from '../../src/core/countMath.js';

describe('עדכון כמות', () => {
    it('הוספה מצטברת', () => {
        expect(applyQty(2, 3, false)).toEqual({ type: 'ADD', prevQty: 2, newQty: 5, delta: 3 });
    });

    it('דריסה, כולל כמות 0', () => {
        expect(applyQty(5, 0, true)).toEqual({ type: 'SET', prevQty: 5, newQty: 0, delta: -5 });
    });

    it('כמות חסרה נחשבת 0', () => {
        expect(applyQty(undefined, 1, false).newQty).toBe(1);
    });
});

describe('שער כמות לפני כתיבה', () => {
    it('שלילי דורש אישור, בהוספה ובדריסה', () => {
        expect(classifyQtyInput(-1, false)).toBe('confirm-negative');
        expect(classifyQtyInput(-1, true)).toBe('confirm-negative');
    });

    it('אפס בהוספה לא נכתב, אפס בדריסה ממשיך', () => {
        expect(classifyQtyInput(0, false)).toBe('ignore');
        expect(classifyQtyInput(0, true)).toBe('continue');
    });

    it('כמות חיובית ממשיכה', () => {
        expect(classifyQtyInput(2, false)).toBe('continue');
    });
});

describe('מארזים', () => {
    it('יחידות במארז כפול מארזים, ועוד בודדות', () => {
        expect(packTotal(12, 3, 2)).toBe(38);
    });

    it('בלי מארזים נשארות רק היחידות הבודדות', () => {
        expect(packTotal(12, 0, 5)).toBe(5);
        expect(packTotal(0, 0, 0)).toBe(0);
    });
});
