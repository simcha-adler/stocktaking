import { csv } from './csv.js';
import { Catalog } from '../core/catalog.js';
import { inventory } from '../core/inventory.js';
import { actionLog } from '../core/actionLog.js';
import { DBManager } from '../core/indexedDB.js';
import { statistic } from '../core/statistics.js';
import { BACKUP_COLUMNS, parseBackupRow } from '../core/backupFormat.js';
import { replayBackup } from '../core/backupReplay.js';
import { Feedback } from '@simcha-adler/feedback-ui';
import { SAVE_FAILED } from '../core/persistAlert.js';

/**
 * @param {import('../core/backupReplay.js').ConflictAsk} info
 * @returns {Promise<import('../core/backupReplay.js').ConflictChoice>}
 */
async function askConflict(info) {
    const choice = await Feedback.menu({
        title: 'מק"ט זהה וברקוד שונה',
        message: `מק"ט ${info.sku} כבר קיים בקטלוג עם ברקוד אחר.\nבקטלוג: ${info.catalog.name || 'ללא שם'} · ${info.catalog.barcode || 'בלי ברקוד'}\nבקובץ: ${info.file.name || 'ללא שם'} · ${info.file.barcode || 'בלי ברקוד'}\nביטול דורס את המוצר שבקטלוג.`,
        buttons: [
            { text: 'להשאיר את שני המוצרים', value: 'both', theme: 'primary' },
            { text: 'להשאיר את מוצר הקטלוג', value: 'skip', theme: 'secondary' },
            { text: 'לדרוס במוצר מהקובץ', value: 'overwrite', theme: 'warning' },
        ],
    });
    if (choice === 'both' || choice === 'skip' || choice === 'overwrite') return choice;
    return 'overwrite';
}

/**
 * שחזור ספירה מקובץ גיבוי. הקטלוג נשאר. כמויות ונספרים נבנים מהקובץ.
 * @param {File} file
 * @returns {Promise<{ ok: boolean, saved: boolean, countId: string | null, startedAt: string | null, message: string }>}
 */
export async function restoreFromBackup(file) {
    const text = await csv.readFile(file);
    if (!text) return { ok: false, saved: false, countId: null, startedAt: null, message: 'הקובץ ריק או לא נקרא.' };

    const parsed = csv.process(text);
    if (!parsed.success)
        return { ok: false, saved: false, countId: null, startedAt: null, message: `שגיאה בקריאת הגיבוי: ${parsed.error}` };

    const header = parsed.data[0];
    const headerText = header?.map((cell, index) => (index === 0 ? cell.replace(/^\uFEFF/, '') : cell)).join(',');
    if (headerText !== BACKUP_COLUMNS)
        return { ok: false, saved: false, countId: null, startedAt: null, message: 'פורמט קובץ הגיבוי לא מתאים.' };

    const rows = parsed.data.slice(1).map(parseBackupRow);
    if (!rows.some((row) => row.action === 'BEGIN_COUNT'))
        return { ok: false, saved: false, countId: null, startedAt: null, message: 'בקובץ אין שורת BEGIN_COUNT.' };

    const snapshot = takeSnapshot();
    for (const item of Catalog.getAll()) item.qty = 0;
    inventory.clear();
    actionLog.replace([]);
    actionLog.clearRedo();

    const result = await replayBackup(rows, Catalog.getAll(), askConflict);
    if (!result.countId) {
        putSnapshot(snapshot);
        return { ok: false, saved: false, countId: null, startedAt: null, message: 'בשורת BEGIN_COUNT אין מזהה ספירה.' };
    }

    for (const item of result.items) Catalog.putRestored(item);
    inventory.clear();
    for (const sku of result.counted) {
        const item = Catalog.get(sku);
        if (item) inventory.addItem(item);
    }

    const startedAt = Number(result.startedAt);
    try {
        await DBManager.saveRestore({
            items: Catalog.getAll(),
            countedSkus: result.counted,
            countId: result.countId,
            startedAt: Number.isFinite(startedAt) ? startedAt : Date.now(),
        });
        await DBManager.saveUndoLog([]);
    } catch {
        putSnapshot(snapshot);
        return { ok: false, saved: false, countId: result.countId, startedAt: result.startedAt, message: SAVE_FAILED };
    }

    actionLog.replace([]);
    statistic.init();

    const parts = [`השחזור בוצע. הוחלו ${result.applied} פעולות.`];
    if (result.skippedRows) parts.push(`דולגו ${result.skippedRows} שורות.`);
    if (result.issues.length) parts.push(result.issues.join('\n'));
    return {
        ok: result.issues.length === 0,
        saved: true,
        countId: result.countId,
        startedAt: result.startedAt,
        message: parts.join('\n'),
    };
}

function takeSnapshot() {
    return {
        items: Catalog.getAll().map((item) => ({ ...item })),
        counted: inventory.getAll().map((item) => item.sku).filter((sku) => sku != null),
        log: actionLog.get()
    };
}

/**
 * @param {{ items: item[], counted: (string | number)[], log: import('../core/undoLog.js').UndoEntry[] }} snapshot
 */
function putSnapshot(snapshot) {
    Catalog.clear();
    for (const item of snapshot.items) Catalog.putRestored(item);
    inventory.clear();
    for (const sku of snapshot.counted) {
        const item = Catalog.get(sku);
        if (item) inventory.addItem(item);
    }
    actionLog.replace(snapshot.log);
    actionLog.clearRedo();
}

/** @param {string} message */
export async function alertRestoreResult(message) {
    await Feedback.alert({ title: 'שחזור מגיבוי', message });
}
