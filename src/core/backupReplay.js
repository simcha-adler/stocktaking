import { createInternalSku } from './skuId.js';
import { skuKey } from './catalogMerge.js';

/**
 * @typedef {import('./backupFormat.js').BackupRow} BackupRow
 */

/**
 * @typedef {'both' | 'skip' | 'overwrite'} ConflictChoice
 */

/**
 * @typedef {object} ConflictAsk
 * @property {string} sku
 * @property {item} catalog
 * @property {{ barcode: string, barcode2: string, name: string }} file
 */

/** @param {unknown} value */
function code(value) {
    return value == null ? '' : String(value).trim();
}

/**
 * @param {{ barcode?: string, barcode2?: string }} item
 * @returns {string[]}
 */
export function itemBarcodes(item) {
    return [code(item.barcode), code(item.barcode2)].filter(Boolean);
}

/**
 * @param {string[]} left
 * @param {string[]} right
 */
export function barcodesOverlap(left, right) {
    return left.some((value) => right.includes(value));
}

/**
 * @param {item[]} catalogItems
 * @returns {Map<string, item>}
 */
function cloneCatalog(catalogItems) {
    /** @type {Map<string, item>} */
    const items = new Map();
    for (const item of catalogItems) {
        const sku = skuKey(item.sku);
        if (!sku) continue;
        items.set(sku, {
            sku,
            name: item.name ?? '',
            barcode: item.barcode ?? '',
            barcode2: item.barcode2 ?? '',
            qty: 0,
        });
    }
    return items;
}

/**
 * @param {Map<string, item>} items
 * @param {string} sku
 * @param {BackupRow} row
 */
function ensureItem(items, sku, row) {
    const existing = items.get(sku);
    if (existing) return existing;
    /** @type {item} */
    const created = {
        sku,
        name: row.name,
        barcode: row.barcode,
        barcode2: row.barcode2,
        qty: 0,
    };
    items.set(sku, created);
    return created;
}

/**
 * הרצת יומן גיבוי על עותק של הקטלוג. כמויות מתחילות מ-0.
 * @param {BackupRow[]} rows
 * @param {item[]} catalogItems
 * @param {(info: ConflictAsk) => Promise<ConflictChoice>} askConflict
 */
export async function replayBackup(rows, catalogItems, askConflict) {
    const items = cloneCatalog(catalogItems);
    /** @type {Set<string>} */
    const counted = new Set();
    /** @type {{ sku: string, barcodes: string[] }[]} */
    const skipped = [];
    /** @type {Map<string, { newSku: string, catalogBarcodes: string[], fileBarcodes: string[] }>} */
    const splits = new Map();
    /** @type {string[]} */
    const issues = [];
    let applied = 0;
    let skippedRows = 0;
    /** @type {string | null} */
    let countId = null;
    /** @type {string | null} */
    let startedAt = null;

    /**
     * @param {string} sku
     * @param {string[]} barcodes
     */
    function isSkipped(sku, barcodes) {
        return skipped.some((entry) => entry.sku === sku && barcodesOverlap(entry.barcodes, barcodes));
    }

    /**
     * @param {BackupRow} row
     * @returns {Promise<string | null>}
     */
    async function resolveSku(row) {
        const sku = skuKey(row.sku);
        if (!sku) {
            issues.push('שורה בלי מק"ט דולגה');
            return null;
        }
        const barcodes = itemBarcodes(row);
        if (isSkipped(sku, barcodes)) {
            skippedRows += 1;
            return null;
        }

        const split = splits.get(sku);
        if (split) {
            if (barcodesOverlap(barcodes, split.fileBarcodes)) return split.newSku;
            if (barcodesOverlap(barcodes, split.catalogBarcodes)) return sku;
            if (!barcodes.length) return sku;
        }

        const existing = items.get(sku);
        if (!existing) return sku;
        if (!barcodes.length || barcodesOverlap(itemBarcodes(existing), barcodes)) return sku;

        const choice = await askConflict({
            sku,
            catalog: existing,
            file: { barcode: row.barcode, barcode2: row.barcode2, name: row.name },
        });
        if (choice === 'skip') {
            skipped.push({ sku, barcodes });
            skippedRows += 1;
            return null;
        }
        if (choice === 'both') {
            const newSku = createInternalSku((id) => items.has(id));
            items.set(newSku, {
                sku: newSku,
                name: row.name,
                barcode: row.barcode,
                barcode2: row.barcode2,
                qty: 0,
            });
            splits.set(sku, {
                newSku,
                catalogBarcodes: itemBarcodes(existing),
                fileBarcodes: barcodes,
            });
            return newSku;
        }

        existing.name = row.name;
        existing.barcode = row.barcode;
        existing.barcode2 = row.barcode2;
        return sku;
    }

    for (const row of rows) {
        if (row.action === 'BEGIN_COUNT') {
            countId = row.sku || null;
            startedAt = row.startedAt || null;
            continue;
        }
        if (!row.action || row.action === 'פעולה') continue;
        if (row.action !== 'NEW_ITEM' && row.action !== 'ADD_QTY' && row.action !== 'SET_QTY' && row.action !== 'UNDO' && row.action !== 'REDO') {
            issues.push(`פעולה לא מוכרת: ${row.action}`);
            continue;
        }

        const sku = await resolveSku(row);
        if (!sku) continue;
        const product = ensureItem(items, sku, row);

        if (row.action === 'NEW_ITEM') {
            applied += 1;
            continue;
        }

        const qty = Number(row.qtyText);
        if (!Number.isFinite(qty)) {
            issues.push(`כמות לא תקינה במק"ט ${sku}`);
            continue;
        }

        if (row.action === 'ADD_QTY')
            product.qty = (Number(product.qty) || 0) + qty;
        else
            product.qty = qty;

        if (row.action === 'UNDO' || row.action === 'REDO') {
            if (row.counted) counted.add(sku);
            else counted.delete(sku);
        } else {
            counted.add(sku);
        }
        applied += 1;
    }

    return {
        items: Array.from(items.values()),
        counted: Array.from(counted),
        countId,
        startedAt,
        applied,
        skippedRows,
        issues,
    };
}
