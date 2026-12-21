import { describe, expect, it } from 'vitest';
import { matchItemsByName, normalizeName } from '../../src/core/nameSearch.js';

const catalog = [
    { sku: '1', name: 'שוקו חלב' },
    { sku: '2', name: 'חלב 3%' },
    { sku: '3', name: 'לחם' },
    { sku: '4', name: 'חלב' },
    { sku: '5' },
];

describe('נרמול שם', () => {
    it('מאחד רווחים, גרשיים, ניקוד ואותיות סופיות', () => {
        expect(normalizeName('  חלב   3%  ')).toBe('חלב 3%');
        expect(normalizeName('מלפפון')).toBe(normalizeName('מלפפונ'));
        expect(normalizeName('ק"ג')).toBe(normalizeName('ק״ג'));
        expect(normalizeName('חָלָב')).toBe('חלב');
    });
});

describe('חיפוש לפי שם', () => {
    it('שאילתה ריקה מחזירה רשימה ריקה, ותו אחד כבר מחפש', () => {
        expect(matchItemsByName(catalog, '')).toEqual([]);
        expect(matchItemsByName(catalog, '   ')).toEqual([]);
        expect(matchItemsByName(catalog, 'ח').map((item) => item.sku)).toEqual(['2', '4', '1', '3']);
    });

    it('מוצא רק כשהאותיות ברצף אחרי נרמול', () => {
        expect(matchItemsByName(catalog, 'חלב').map((item) => item.sku)).toEqual(['4', '2', '1']);
        expect(matchItemsByName(catalog, 'ח בל')).toEqual([]);
        expect(matchItemsByName([{ sku: '1', name: 'חלב  3%' }], 'חלב 3%').map((item) => item.sku)).toEqual(['1']);
        expect(matchItemsByName([{ sku: '1', name: 'מלפפונים' }], 'מלפפון').map((item) => item.sku)).toEqual(['1']);
    });

    it('התאמה מלאה קודמת, אחר כך תחילית, והשאר נשארים', () => {
        expect(matchItemsByName(catalog, 'חלב').map((item) => item.name)).toEqual([
            'חלב',
            'חלב 3%',
            'שוקו חלב',
        ]);
    });

    it('לא תלוי באותיות גדולות, ומתעלם מרווחים בקצה', () => {
        const items = [{ sku: '1', name: 'Milk 3%' }];
        expect(matchItemsByName(items, '  MILK ')).toEqual(items);
    });
});
