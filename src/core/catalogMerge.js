/**
 * כללי מיזוג קטלוג. בלי DOM ובלי IndexedDB.
 * טעינה מוסיפה לקטלוג הקיים. כפילות מק"ט נפתרת בהחלטה חיצונית.
 * שורת כותרת לא מזוהה כאן: המשתמש מסמן אותה באשף.
 */

/** @param {unknown} sku */
export function skuKey(sku) {
    if (sku === undefined || sku === null) return '';
    return String(sku).replace(/^\uFEFF/, '').trim();
}

const IDENTITY_FIELDS = /** @type {const} */ (['sku', 'name', 'barcode', 'barcode2']);

/**
 * יש ערך לפחות בשדה ממופה אחד. שדה שלא מופה הוא undefined ולא נספר.
 * @param {item} item
 */
export function hasIdentifier(item) {
    return IDENTITY_FIELDS.some((key) => {
        const value = item[key];
        return value !== undefined && value !== null && String(value).trim() !== '';
    });
}

/**
 * @param {item[]} existing
 * @param {item[]} rows
 * @returns {{ toInsert: item[], duplicates: { sku: string, existing: item | null, incoming: item[] }[] }}
 */
export function classifyImport(existing, rows) {
    /** @type {Map<string, item>} */
    const bySku = new Map();
    for (const item of existing) {
        const key = skuKey(item.sku);
        if (key) bySku.set(key, item);
    }

    /** @type {Map<string, item[]>} */
    const grouped = new Map();
    /** @type {item[]} */
    const toInsert = [];

    for (const row of rows) {
        const key = skuKey(row.sku);
        if (!key) {
            toInsert.push(row);
            continue;
        }
        const list = grouped.get(key);
        if (list) list.push(row);
        else grouped.set(key, [row]);
    }

    /** @type {{ sku: string, existing: item | null, incoming: item[] }[]} */
    const duplicates = [];
    for (const [sku, incoming] of grouped) {
        const current = bySku.get(sku) || null;
        if (current || incoming.length > 1)
            duplicates.push({ sku, existing: current, incoming });
        else
            toInsert.push(incoming[0]);
    }

    return { toInsert, duplicates };
}

/**
 * @param {'skip' | 'update'} decision
 * @param {item | null} existing
 * @param {item[]} incoming לפי סדר הקובץ
 * @returns {{ action: 'insert', item: item } | { action: 'update', item: item } | { action: 'noop' }}
 */
export function resolveDuplicate(decision, existing, incoming) {
    const chosen = decision === 'update' ? incoming[incoming.length - 1] : incoming[0];
    if (!existing) {
        return {
            action: 'insert',
            item: {
                sku: skuKey(chosen.sku),
                name: chosen.name,
                barcode: chosen.barcode,
                barcode2: chosen.barcode2,
                qty: 0
            }
        };
    }
    if (decision !== 'update') return { action: 'noop' };

    const source = incoming[incoming.length - 1];
    return {
        action: 'update',
        item: {
            sku: existing.sku,
            name: source.name !== undefined ? source.name : existing.name,
            barcode: source.barcode !== undefined ? source.barcode : existing.barcode,
            barcode2: source.barcode2 !== undefined ? source.barcode2 : existing.barcode2,
            qty: existing.qty ?? 0
        }
    };
}

/**
 * @param {unknown} value
 */
function fieldText(value) {
    if (value === undefined || value === null || String(value).trim() === '') return '—';
    return String(value);
}

/**
 * @param {item} item
 * @param {boolean} showQty
 */
function formatSide(item, showQty) {
    const lines = [
        `מק"ט ${fieldText(item.sku)}`,
        `שם ${fieldText(item.name)}`,
        `ברקוד ${fieldText(item.barcode)}`,
        `ברקוד 2 ${fieldText(item.barcode2)}`,
    ];
    if (showQty) lines.push(`כמות שנספרה ${item.qty ?? 0}`);
    return lines.join('\n');
}

/**
 * שתי התוצאות של הדיאלוג: מה דלג שומר, ומה עדכן כותב.
 * @param {item | null} existing
 * @param {item[]} incoming
 */
export function describeDuplicateChoice(existing, incoming) {
    const kept = existing ?? incoming[0];
    const written = incoming[incoming.length - 1];
    const parts = [
        'דלג ישאיר:',
        formatSide(kept, existing !== null),
        'עדכן יכתוב:',
        formatSide(written, false),
    ];
    if (existing) parts.push('הכמות שנספרה נשארת.');
    if (!existing && incoming.length > 2) {
        parts.push(`בקובץ ${incoming.length} שורות. דלג שומר את הראשונה, עדכן כותב את האחרונה. שורות האמצע לא נשמרות.`);
    }
    if (existing && incoming.length > 1) {
        parts.push(`בקובץ ${incoming.length} שורות. דלג שומר את המוצר בקטלוג, עדכן כותב את השורה האחרונה. שאר השורות בקובץ לא נשמרות.`);
    }
    return parts.join('\n');
}
