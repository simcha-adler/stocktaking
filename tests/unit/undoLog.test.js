import { describe, expect, it } from 'vitest';
import { planUndo, pushEntry, undoEffect } from '../../src/core/undoLog.js';

const entry = (over) => ({
    sku: '100',
    type: 'ADD',
    delta: 2,
    prevQty: 0,
    newQty: 2,
    wasCounted: false,
    ts: 1,
    ...over
});

describe('יומן ביטול', () => {
    it('שומר רק את האורך שהוגדר, מהחדש', () => {
        const log = pushEntry([entry({ ts: 1 })], entry({ ts: 2, newQty: 4 }), 1);
        expect(log.map((row) => row.ts)).toEqual([2]);
    });

    it('מבטל את הפעולה האחרונה כשהכמות עדיין תואמת', () => {
        const first = entry({ ts: 1, newQty: 2, prevQty: 0, delta: 2, wasCounted: false });
        const second = entry({ ts: 2, sku: '200', newQty: 5, prevQty: 5, delta: 0, type: 'SET', wasCounted: true });
        const plan = planUndo([first, second], (sku) => (sku === '200' ? { qty: 5 } : { qty: 2 }));
        expect(plan.applied).toBe(second);
        expect(plan.log).toEqual([first]);
        expect(plan.skipped).toEqual([]);
        expect(undoEffect(second)).toEqual({ qty: 5, removeFromCounted: false });
        expect(undoEffect(first)).toEqual({ qty: 0, removeFromCounted: true });
    });

    it('מדלג על רשומה לא רלוונטית ומבטל את הקודמת', () => {
        const stale = entry({ ts: 2, sku: '200', newQty: 9 });
        const valid = entry({ ts: 1, newQty: 2, prevQty: 0 });
        const plan = planUndo([valid, stale], (sku) => (sku === '100' ? { qty: 2 } : undefined));
        expect(plan.applied).toBe(valid);
        expect(plan.skipped).toEqual([stale]);
        expect(plan.log).toEqual([]);
    });

    it('כשאין רשומה תקינה לא משנה כמות', () => {
        const stale = entry({ newQty: 4 });
        const plan = planUndo([stale], () => ({ qty: 1 }));
        expect(plan.applied).toBeNull();
        expect(plan.log).toEqual([]);
        expect(plan.skipped).toEqual([stale]);
    });
});
