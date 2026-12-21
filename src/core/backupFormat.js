/** עמודות קובץ הגיבוי. אין תאימות לקבצים ישנים. */
export const BACKUP_COLUMNS = 'תאריך,שעה,פעולה,מקט,כמות,ברקוד,ברקוד2,שם_מוצר,נספר';

export const BACKUP_ACTIONS = /** @type {const} */ ([
    'BEGIN_COUNT',
    'NEW_ITEM',
    'ADD_QTY',
    'SET_QTY',
    'UNDO',
    'REDO',
]);

/**
 * @typedef {object} BackupRow
 * @property {string} action
 * @property {string} sku
 * @property {string} qtyText
 * @property {string} barcode
 * @property {string} barcode2
 * @property {string} name
 * @property {boolean} counted
 * @property {string} startedAt
 */

/**
 * @param {unknown} value
 * @param {boolean} [forceQuote]
 */
export function csvCell(value, forceQuote = false) {
    const text = value == null ? '' : String(value).trim();
    if (forceQuote || /[",\r\n]/.test(text))
        return `"${text.replaceAll('"', '""')}"`;
    return text;
}

/** @param {unknown[]} cells */
export function formatBackupLine(cells) {
    return cells.map((cell, index) => csvCell(cell, index === 3 || index === 5 || index === 6 || index === 7)).join(',') + '\n';
}

export function stamp(now = new Date()) {
    return {
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString(),
    };
}

/** @param {string | number | null} countId @param {unknown} startedAt */
export function beginLine(countId, startedAt) {
    const { date, time } = stamp();
    return formatBackupLine([date, time, 'BEGIN_COUNT', countId ?? '', startedAt ?? '', '', '', '', '']);
}

/**
 * @param {{ action: string, sku?: string | number, qty?: number, barcode?: string, barcode2?: string, itemName?: string, counted?: boolean }} data
 */
export function actionLine(data) {
    const { date, time } = stamp();
    const qty = data.qty == null ? '' : String(data.qty);
    const counted = data.counted ? '1' : '0';
    return formatBackupLine([
        date,
        time,
        data.action,
        data.sku,
        qty,
        data.barcode ?? '',
        data.barcode2 ?? '',
        data.itemName ?? '',
        counted,
    ]);
}

/**
 * @param {string[]} cells
 * @returns {BackupRow}
 */
export function parseBackupRow(cells) {
    return {
        action: (cells[2] ?? '').trim(),
        sku: (cells[3] ?? '').trim(),
        qtyText: (cells[4] ?? '').trim(),
        barcode: (cells[5] ?? '').trim(),
        barcode2: (cells[6] ?? '').trim(),
        name: (cells[7] ?? '').trim(),
        counted: (cells[8] ?? '').trim() === '1',
        startedAt: (cells[4] ?? '').trim(),
    };
}

/** @param {string} action */
export function isBackupAction(action) {
    return BACKUP_ACTIONS.includes(/** @type {typeof BACKUP_ACTIONS[number]} */ (action));
}
