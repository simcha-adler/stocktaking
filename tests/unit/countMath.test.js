import { describe, expect, it } from 'vitest';
import { applyQty } from '../../src/core/countMath.js';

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
