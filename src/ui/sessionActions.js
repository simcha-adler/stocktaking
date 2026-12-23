import { Feedback } from '@simcha-adler/feedback-ui';
import { UI as primaryUI } from '../UI.js';
import { inventory } from '../core/inventory.js';
import { countSession } from '../core/countSession.js';
import { logger } from '../core/logger.js';
import { csv } from '../services/csv.js';
import { exportToExcel } from '../services/excel.js';
import { alertRestoreResult, restoreFromBackup } from '../services/restore.js';
import { Catalog } from '../core/catalog.js';
import { actionLog } from '../core/actionLog.js';
import { statistic } from '../core/statistics.js';
import { Modals } from './modalsManager.js';
import { renderTable, resetCountingForm } from './counter.js';
import { alertSaveFailed } from '../core/persistAlert.js';

function closeMenu() {
    Modals.homeScreen.closeMenu();
}

function returnHome() {
    resetCountingForm();
    primaryUI.scanScreen.removeClass('active');
    primaryUI.homeScreen.addClass('active');
    Modals.homeScreen.showHomeHeader();
    Modals.homeScreen.refresh();
}

export async function openCountScreen() {
    resetCountingForm();
    primaryUI.homeScreen.removeClass('active');
    primaryUI.scanScreen.addClass('active');
    Modals.homeScreen.showCountHeader();
    await logger.reconnectBackup();
    primaryUI.COUNTER.barcodeInput.focus();
    renderTable();
}

/** @param {string} message */
function confirmWipe(message) {
    return Feedback.confirm({
        title: 'האם אתה בטוח?',
        message,
        confirmBtn: { text: 'כן, למחוק', theme: 'danger' },
        cancelBtn: { text: 'ביטול', theme: 'secondary' }
    });
}

const NEW_COUNT_WIPE =
    'הכמויות שנספרו יימחקו. בשלב הבא תבחר אם להשאיר את הקטלוג, ואם להוריד קובץ של מה שנספר. קובץ הגיבוי נשאר במחשב.';

const CLOSE_COUNT_WIPE =
    'הכמויות שנספרו יימחקו. בשלב הבא תבחר אם להשאיר את הקטלוג. אחר כך יורד קובץ של מה שנספר, אם נספרו מוצרים. קובץ הגיבוי נשאר במחשב.';

/** @param {item[]} items */
async function exportCountedOrAlert(items) {
    if (!items.length) {
        await Feedback.alert({ message: 'אין מוצרים שנספרו.' });
        return false;
    }
    return true;
}

/** @param {item[]} items */
export function downloadCsv(items) {
    const blob = new Blob([csv.toExport(items)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `ספירת מלאי-${Date.now()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * @param {'csv' | 'excel' | 'none'} choice
 * @param {item[]} items
 */
async function downloadCounted(choice, items) {
    if (choice === 'none') return;
    if (!await exportCountedOrAlert(items)) return;
    if (choice === 'excel') exportToExcel(items);
    else downloadCsv(items);
}

/** פותח ספירה. אם נשארו כמויות או יומן — קודם ניקוי זהיר, ואז נכנסים למסך. */
export async function startNewCount() {
    closeMenu();
    if (!countSession.hasCountData()) {
        try {
            await countSession.begin();
        } catch {
            await alertSaveFailed();
            return;
        }
        await openCountScreen();
        return;
    }
    if (!await confirmWipe(NEW_COUNT_WIPE)) return;

    const catalogChoice = await Feedback.menu({
        title: 'התחל ספירה חדשה',
        message: 'מה לעשות עם הקטלוג?',
        buttons: [
            { text: 'השאר קטלוג, אפס כמויות', value: 'keep', theme: 'primary' },
            { text: 'מחק גם את הקטלוג', value: 'drop', theme: 'danger' }
        ]
    });
    if (catalogChoice !== 'keep' && catalogChoice !== 'drop') return;

    const fileChoice = await Feedback.menu({
        title: 'קובץ הספירה',
        message: 'להוריד קובץ של מה שנספר לפני המחיקה?',
        buttons: [
            { text: 'הורד CSV', value: 'csv', theme: 'primary' },
            { text: 'הורד Excel', value: 'excel', theme: 'primary' },
            { text: 'בלי קובץ', value: 'none', theme: 'secondary' }
        ]
    });
    if (fileChoice !== 'csv' && fileChoice !== 'excel' && fileChoice !== 'none') return;

    await downloadCounted(fileChoice, inventory.getAll());
    try {
        await countSession.apply({ keepCatalog: catalogChoice === 'keep' });
    } catch {
        await alertSaveFailed();
        return;
    }

    Modals.homeScreen.refresh();
    const connect = await Feedback.confirm({
        title: 'קובץ גיבוי',
        message: 'הספירה הקודמת נמחקה. הקובץ הישן נשאר במחשב ומנותק מהאפליקציה. לחבר קובץ גיבוי חדש?'
    });
    if (connect) await logger.setupLiveBackup();
    await openCountScreen();
}

/** סיום ספירה: קובץ יורד לבד, ואז נשאל רק אם להשאיר את הקטלוג. */
export async function closeAndReset() {
    closeMenu();
    if (!countSession.hasData()) {
        Feedback.toast.info('אין נתונים. אין מה לסגור.');
        return;
    }
    if (!await confirmWipe(CLOSE_COUNT_WIPE)) return;

    const catalogChoice = await Feedback.menu({
        title: 'סגירת ספירה ואיפוס',
        message: 'להשאיר את הקטלוג לספירה הבאה? הכמויות יימחקו. מחיקת נתוני האתר בדפדפן תמחק גם את הקטלוג.',
        buttons: [
            { text: 'השאר את הקטלוג', value: 'keep', theme: 'primary' },
            { text: 'מחק גם את הקטלוג', value: 'drop', theme: 'danger' }
        ]
    });
    if (catalogChoice !== 'keep' && catalogChoice !== 'drop') return;

    const counted = inventory.getAll();
    if (!counted.length)
        await Feedback.alert({ message: 'קובץ הספירה שנסגרה לא ירד כי לא נספרו מוצרים.' });
    else
        downloadCsv(counted);
    try {
        await countSession.apply({ keepCatalog: catalogChoice === 'keep' });
    } catch {
        await alertSaveFailed();
        return;
    }

    returnHome();
    Feedback.toast.success('הספירה נסגרה. קובץ הגיבוי נותק ונשאר במחשב.');
}

/** שחזור מקובץ גיבוי. אם יש ספירה, קודם אזהרה ואיפוס שמשאיר קטלוג. */
export async function restoreBackupFromMenu() {
    closeMenu();
    if (!window.showOpenFilePicker) {
        await Feedback.alert({ message: 'הדפדפן הזה לא יכול לפתוח קובץ גיבוי לחיבור מחדש.' });
        return;
    }

    /** @type {FileSystemFileHandle} */
    let handle;
    try {
        const handles = await window.showOpenFilePicker({
            multiple: false,
            types: [{ description: 'CSV File', accept: { 'text/csv': ['.csv'] } }],
        });
        handle = handles[0];
    } catch (err) {
        const name = err && typeof err === 'object' && 'name' in err ? err.name : undefined;
        if (name !== 'AbortError')
            await Feedback.alert({ message: 'לא הצלחתי לפתוח את קובץ הגיבוי.' });
        return;
    }
    if (!handle) return;

    if (countSession.hasCountData()) {
        const proceed = await Feedback.confirm({
            title: 'שחזור מגיבוי',
            message: 'כל הספירה הנוכחית תימחק, ורק המידע שבקובץ הגיבוי יישאר. מומלץ להוריד קודם את הספירה הנוכחית. להמשיך?',
            confirmBtn: { text: 'לשחזר', theme: 'danger' },
            cancelBtn: { text: 'ביטול', theme: 'secondary' },
        });
        if (!proceed) return;
        try {
            await countSession.apply({ keepCatalog: true });
        } catch {
            await alertSaveFailed();
            return;
        }
    } else {
        for (const item of Catalog.getAll()) item.qty = 0;
        inventory.clear();
        actionLog.replace([]);
        actionLog.clearRedo();
        statistic.init();
    }

    const file = await handle.getFile();
    const result = await restoreFromBackup(file);
    if (result.saved)
        await logger.adoptBackupFile(handle);
    Modals.homeScreen.refresh();
    await alertRestoreResult(result.message);
}

/** מוחק מוצרים שלא נספרו. הספירה נשארת על המוצרים שנספרו. */
export async function deleteCatalogFromMenu() {
    closeMenu();
    if (Catalog.isEmpty()) {
        Feedback.toast.info('אין קטלוג למחוק.');
        return;
    }
    const ok = await Feedback.confirm({
        title: 'מחיקת קטלוג',
        message: 'יימחקו מוצרים שלא נספרו. מוצרים שנספרו יישארו, עם הכמות, השם והברקוד. הספירה עצמה תישמר.',
        confirmBtn: { text: 'למחוק את הקטלוג', theme: 'danger' },
        cancelBtn: { text: 'ביטול', theme: 'secondary' },
    });
    if (!ok) return;

    try {
        const removed = await Catalog.deleteUncounted();
        statistic.catalogUpdated();
        Modals.homeScreen.refresh();
        if (!removed) Feedback.toast.info('אין מוצרים למחוק. כל המוצרים בקטלוג נספרו.');
        else Feedback.toast.success(`נמחקו ${removed} מוצרים שלא נספרו. הספירה נשמרה.`);
    } catch {
        await alertSaveFailed();
    }
}
