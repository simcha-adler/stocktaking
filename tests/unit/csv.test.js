import { describe, expect, it } from 'vitest';
import { csv } from '../../src/services/csv.js';
import { INTERNAL_SKU_PREFIX } from '../../src/core/skuId.js';

describe('פירוק CSV', () => {
    it('שומר ירידת שורה בתוך שדה כשורה לוגית אחת', () => {
        const result = csv.process('sku,name\n1,"שורה\nשנייה"\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data).toEqual([
            ['sku', 'name'],
            ['1', 'שורה\nשנייה'],
        ]);
    });

    it('מספור שורה לוגית לא זז בגלל שורה ריקה באמצע', () => {
        const result = csv.process('a,b,c\n\na,b\n');
        expect(result).toEqual({
            success: false,
            error: 'קובץ לא תקין! בשורה 3 יש 2 שדות במקום 3',
        });
    });

    it('מוריד BOM מהתא הראשון', () => {
        const result = csv.process('\uFEFFמקט,שם\n100,חלב\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data[0][0]).toBe('מקט');
    });

    it('הופך מירכאות כפולות למירכאה אחת בתוך שדה', () => {
        const result = csv.process('sku,name\n1,"אמר ""שלום"""\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data[1][1]).toBe('אמר "שלום"');
    });

    it('קורא את השורה האחרונה גם בלי ירידת שורה בסוף', () => {
        const result = csv.process('sku,name\n1,חלב');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data).toEqual([
            ['sku', 'name'],
            ['1', 'חלב'],
        ]);
    });

    it('מפצל קובץ שמופרד בנקודה-פסיק', () => {
        const result = csv.process('מקט;ברקוד;שם\n100;729;חלב\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data[1]).toEqual(['100', '729', 'חלב']);
    });

    it('מקבל עמודת ברקודים אחת', () => {
        const result = csv.process('729000\n729001\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data).toEqual([['729000'], ['729001']]);
    });

    it('פסיק בתוך מירכאות נשאר טקסט ולא פוסל עמודה אחת', () => {
        const result = csv.process('"חלב, 3%"\n"לחם, מלא"\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data).toEqual([['חלב, 3%'], ['לחם, מלא']]);
    });

    it('דוחה שורה לא-ריקה עם מספר שדות שונה', () => {
        const result = csv.process('a,b,c\n1,2\n');
        expect(result.success).toBe(false);
    });

    it('לא טוען שורה שכל התאים בה ריקים', () => {
        const result = csv.process('a,b\n,\n1,2\n');
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data).toEqual([
            ['a', 'b'],
            ['1', '2'],
        ]);
    });
});

describe('ייצוא CSV', () => {
    it('מתחיל ב-BOM, מק"ט פנימי יוצא ריק, ושם שמתחיל ב-= לא נשאר נוסחה', () => {
        const text = csv.toExport([
            { sku: `${INTERNAL_SKU_PREFIX}ABC`, barcode: '729', barcode2: '', name: '=cmd', qty: 2 },
        ]);
        expect(text.startsWith('\uFEFF')).toBe(true);
        expect(text).toContain('מקט,ברקוד,ברקוד 2,שם מוצר,כמות');
        expect(text).not.toContain(INTERNAL_SKU_PREFIX);
        expect(text).toContain("'=cmd");
        expect(text).toContain(',2');
    });
});
