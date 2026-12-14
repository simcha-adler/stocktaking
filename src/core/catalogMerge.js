/**
 * כללי מיזוג קטלוג. בלי DOM ובלי IndexedDB.
 * טעינה מוסיפה לקטלוג הקיים. כפילות מק"ט נפתרת בהחלטה חיצונית.
 */

const HEADER_TOKENS = new Set([
    'sku', 'barcode', 'barcode2', 'name', 'qty', 'quantity', 'product', 'item',
    'מקט', 'ברקוד', 'ברקוד 2', 'ברקוד2', 'שם', 'שם מוצר', 'שם המוצר', 'כמות', 'פריט', 'מזהה'
]);

/** @param {unknown} sku */
export function skuKey(sku) {
    if (sku === undefined || sku === null) return '';
    return String(sku).replace(/^\uFEFF/, '').trim();
}

/** @param {unknown} value */
function normHeader(value) {
    return String(value)
        .replace(/^\uFEFF/, '')
        .trim()
        .toLowerCase()
        .replace(/[״"'׳]/g, '')
        .replace(/\s+/g, ' ');
}

/**
 * שורת כותרת: המק"ט עצמו הוא תווית, או שלפחות שני שדות הם תוויות,
 * או שזה השדה הממופה היחיד והוא תווית.
 * @param {item} item
 */
export function isHeaderItem(item) {
    const present = /** @type {const} */ (['sku', 'name', 'barcode', 'barcode2'])
        .map((key) => item[key])
        .filter((value) => value !== undefined && String(value).trim() !== '');
    if (!present.length) return false;

    const hits = present.filter((value) => HEADER_TOKENS.has(normHeader(value)));
    if (item.sku !== undefined && String(item.sku).trim() !== '' && HEADER_TOKENS.has(normHeader(item.sku)))
        return true;
    return hits.length >= 2 || (present.length === 1 && hits.length === 1);
}

/**
 * @param {item[]} items
 * @returns {{ rows: item[], headerSkipped: boolean }}
 */
export function dropHeaderRow(items) {
    if (items.length && isHeaderItem(items[0]))
        return { rows: items.slice(1), headerSkipped: true };
    return { rows: items.slice(), headerSkipped: false };
}

/**
 * @param {item[]} existing
 * @param {item[]} rows שורות בלי כותרת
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
