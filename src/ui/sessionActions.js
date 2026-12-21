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

const UI = primaryUI.HOME;

function closeMenu() {
    UI.hamburgerMenu.classList.remove('open');
}

function returnHome() {
    resetCountingForm();
    primaryUI.scanScreen.removeClass('active');
    primaryUI.homeScreen.addClass('active');
    Modals.homeScreen.refresh();
}

export async function openCountScreen() {
    resetCountingForm();
    primaryUI.homeScreen.removeClass('active');
    primaryUI.scanScreen.addClass('active');
    await logger.reconnectBackup();
    primaryUI.COUNTER.barcodeInput.focus();
    renderTable();
}

function confirmWipe() {
    return Feedback.confirm({
        title: 'האם אתה בטוח?',
        message: 'הכל יימחק, ואין דרך לבטל.',
        confirmBtn: { text: 'כן, למחוק', theme: 'danger' },
        cancelBtn: { text: 'ביטול', theme: 'secondary' }
    });
}

/** @param {item[]} items */
function downloadCsv(items) {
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
function downloadCounted(choice, items) {
    if (choice === 'none') return;
    if (choice === 'excel' && items.length) {
        exportToExcel(items);
        return;
    }
    downloadCsv(items);
    if (choice === 'excel')
        Feedback.toast.info('לא נספרו פריטים, לכן ירד קובץ CSV עם כותרת בלבד.');
}

/** פותח ספירה. אם נשארו כמויות או יומן — קודם ניקוי זהיר, ואז נכנסים למסך. */
export async function startNewCount() {
    closeMenu();
    if (!countSession.hasCountData()) {
        try {
            await countSession.begin();
        } catch (err) {
            await Feedback.alert({ message: `לא הצלחתי לפתוח ספירה: ${err}` });
            return;
        }
        await openCountScreen();
        return;
    }
    if (!await confirmWipe()) return;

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

    downloadCounted(fileChoice, inventory.getAll());
    try {
        await countSession.apply({ keepCatalog: catalogChoice === 'keep' });
    } catch (err) {
        await Feedback.alert({ message: `המחיקה נכשלה: ${err} \n הנתונים נשארו.` });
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
    if (!await confirmWipe()) return;

    const catalogChoice = await Feedback.menu({
        title: 'סגירת ספירה ואיפוס',
        message: 'להשאיר את הקטלוג לספירה הבאה? הכמויות יימחקו. מחיקת נתוני האתר בדפדפן תמחק גם את הקטלוג.',
        buttons: [
            { text: 'השאר את הקטלוג', value: 'keep', theme: 'primary' },
            { text: 'מחק גם את הקטלוג', value: 'drop', theme: 'danger' }
        ]
    });
    if (catalogChoice !== 'keep' && catalogChoice !== 'drop') return;

    downloadCsv(inventory.getAll());
    try {
        await countSession.apply({ keepCatalog: catalogChoice === 'keep' });
    } catch (err) {
        await Feedback.alert({ message: `המחיקה נכשלה: ${err} \n הנתונים נשארו, והקובץ כבר ירד.` });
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
