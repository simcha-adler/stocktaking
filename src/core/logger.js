import { DBManager } from './indexedDB.js';
import { Feedback } from '@simcha-adler/feedback-ui';
import { csv } from '../services/csv.js';
import { getState, setState } from '../state.js';

/**
 * @typedef {object} dataToLogger
 * @property {'ADD_QTY' | 'SET_QTY' | 'NEW_ITEM' | 'UNDO'} action
 * @property {string | number} [sku]
 * @property {number} [qty]
 * @property {string} [itemName]
 * @property {string} [barcode]
 */

/** @type {FileSystemFileHandle | null} */
let fileHandle = null;
let writeChain = Promise.resolve();
let connectionGen = 0;

const COLUMNS = 'תאריך,שעה,פעולה,מקט,כמות,ברקוד,שם_מוצר';

/**
 * @param {unknown} value
 * @param {boolean} [forceQuote]
 */
function csvCell(value, forceQuote = false) {
    const text = value == null ? '' : String(value).trim();
    if (forceQuote || /[",\r\n]/.test(text))
        return `"${text.replaceAll('"', '""')}"`;
    return text;
}

/** @param {unknown[]} cells */
function formatLine(cells) {
    return cells.map((cell, index) => csvCell(cell, index === 3 || index === 5 || index === 6)).join(',') + '\n';
}

function stamp(now = new Date()) {
    return {
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString(),
    };
}

/** @param {string | number | null} countId @param {unknown} startedAt */
function beginLine(countId, startedAt) {
    const { date, time } = stamp();
    return formatLine([date, time, 'BEGIN_COUNT', countId ?? '', startedAt ?? '', '', '']);
}

/** @param {dataToLogger} data */
function actionLine(data) {
    const { date, time } = stamp();
    const qty = data.qty == null ? '' : String(data.qty);
    return formatLine([date, time, data.action, data.sku, qty, data.barcode ?? '', data.itemName ?? '']);
}

/** @param {() => Promise<boolean>} task */
function enqueue(task) {
    const run = writeChain.then(task, task);
    writeChain = run.then(() => undefined, () => undefined);
    return run;
}

/**
 * @param {string} content
 * @param {boolean} append
 * @returns {Promise<boolean>}
 */
async function writeToFile(content, append) {
    const gen = connectionGen;
    while (connectionGen === gen) {
        if (!fileHandle) return false;
        try {
            const writable = await fileHandle.createWritable({ keepExistingData: append });
            if (append) {
                const file = await fileHandle.getFile();
                await writable.seek(file.size);
            }
            await writable.write(content);
            await writable.close();
            if (connectionGen === gen && getState('backup') === 'failed')
                setState({ backup: 'live' });
            return true;
        } catch (err) {
            if (connectionGen !== gen) return false;
            console.error('שגיאה בכתיבה לקובץ:', err);
            setState({ backup: 'failed' });
            const choice = await Feedback.menu({
                title: 'שגיאה בכתיבה לקובץ הגיבוי',
                message: 'בדוק אם הקובץ פתוח בתוכנה אחרת.',
                buttons: [
                    { text: 'נסה שנית', value: 'retry', theme: 'primary' },
                    { text: 'דלג על גיבוי פעולה זו', value: 'skip', theme: 'warning' },
                ],
            });
            if (choice === 'retry') continue;
            return false;
        }
    }
    return false;
}

/**
 * מחרוזת — `countId` מתוך שורת BEGIN_COUNT.
 * מחרוזת ריקה — אין שורה כזו.
 * undefined — הקובץ לא נקרא כטבלה תקינה.
 * @param {FileSystemFileHandle} handle
 * @returns {Promise<string | undefined>}
 */
async function readCountMarker(handle) {
    const file = await handle.getFile();
    const parsed = csv.process(await file.text());
    if (!parsed.success) return undefined;
    const row = parsed.data.find((cells) => cells[2] === 'BEGIN_COUNT');
    return row?.[3] ? String(row[3]) : '';
}

async function rejectForeignFile() {
    fileHandle = null;
    connectionGen += 1;
    try {
        await DBManager.forgetHandle();
    } catch (err) {
        console.error(err);
    }
    setState({ backup: 'none' });
    const choice = await Feedback.menu({
        title: 'קובץ לא תואם',
        message: 'הקובץ לא שייך לספירה הנוכחית. הוא נשאר על הדיסק, והאפליקציה מנותקת ממנו.',
        buttons: [
            { text: 'חבר קובץ חדש', value: 'new', theme: 'primary' },
            { text: 'לא עכשיו', value: 'later', theme: 'secondary' },
        ],
    });
    if (choice === 'new') return createBackupFile();
    return false;
}

/**
 * @param {{ requestPermission: boolean, toastOnLive: boolean }} options
 */
async function attachStoredHandle({ requestPermission, toastOnLive }) {
    const handle = await DBManager.getHandle();
    if (!handle || !('getFile' in handle)) {
        fileHandle = null;
        setState({ backup: 'none' });
        return false;
    }

    const opts = { mode: /** @type {'readwrite'} */ ('readwrite') };
    let permission = await handle.queryPermission(opts);
    if (permission !== 'granted' && requestPermission)
        permission = await handle.requestPermission(opts);
    if (permission !== 'granted') {
        fileHandle = null;
        setState({ backup: 'pending' });
        if (requestPermission)
            Feedback.toast.warning('לא ניתנה הרשאת גישה לקובץ הגיבוי');
        return false;
    }

    const marker = await readCountMarker(/** @type {FileSystemFileHandle} */ (handle));
    if (marker === undefined) {
        fileHandle = null;
        setState({ backup: 'failed' });
        Feedback.toast.error('קובץ הגיבוי לא קריא');
        return false;
    }
    const countId = await DBManager.getSystem('countId');
    if (!marker || !countId || marker !== String(countId))
        return rejectForeignFile();

    fileHandle = /** @type {FileSystemFileHandle} */ (handle);
    setState({ backup: 'live' });
    if (toastOnLive)
        Feedback.toast.success('קובץ הגיבוי חובר מחדש');
    return true;
}

async function createBackupFile() {
    /** @type {FileSystemFileHandle} */
    let handle;
    try {
        handle = await window.showSaveFilePicker({
            suggestedName: `גיבוי_ספירת_מלאי_${new Date().toLocaleDateString().replace('.', '')}.csv`,
            types: [{
                description: 'CSV File',
                accept: { 'text/csv': ['.csv'] },
            }],
        });
    } catch (err) {
        const name = err && typeof err === 'object' && 'name' in err ? err.name : undefined;
        if (name !== 'AbortError') {
            console.error(err);
            Feedback.toast.error('שגיאה ביצירת קובץ הגיבוי');
            setState({ backup: 'failed' });
        }
        return false;
    }

    fileHandle = handle;
    const countId = await DBManager.getSystem('countId');
    const startedAt = await DBManager.getSystem('startedAt');
    const body = `\uFEFF${COLUMNS}\n${beginLine(countId, startedAt)}`;
    const written = await enqueue(() => writeToFile(body, false));
    if (!written || fileHandle !== handle) {
        fileHandle = null;
        setState({ backup: 'none' });
        return false;
    }

    try {
        await DBManager.saveHandle(handle);
    } catch (err) {
        console.error(err);
        fileHandle = null;
        setState({ backup: 'failed' });
        Feedback.toast.error('הקובץ נכתב, אבל לא נשמר החיבור אליו');
        return false;
    }

    setState({ backup: 'live' });
    Feedback.toast.success('קובץ הגיבוי הוגדר ומחובר בהצלחה');
    return true;
}

async function setupLiveBackup() {
    if (fileHandle && getState('backup') === 'live') return true;
    const handle = await DBManager.getHandle();
    if (handle) return reconnectBackup();
    return createBackupFile();
}

async function reconnectBackup() {
    if (fileHandle && getState('backup') === 'live') return true;
    try {
        return await attachStoredHandle({ requestPermission: true, toastOnLive: true });
    } catch (err) {
        console.error('שגיאה בחיבור מחדש לגיבוי', err);
        fileHandle = null;
        setState({ backup: 'failed' });
        return false;
    }
}

/** בודק handle שמור בלי לבקש הרשאה. נקרא בעלייה, לפני לחיצה. */
async function syncBackupStatus() {
    if (fileHandle && getState('backup') === 'live') return;
    try {
        await attachStoredHandle({ requestPermission: false, toastOnLive: false });
    } catch (err) {
        console.error('שגיאה בטעינת מצב הגיבוי', err);
        fileHandle = null;
        setState({ backup: 'failed' });
    }
}

/** שוכח את הקובץ בזיכרון. מחיקת ה-handle נעשית עם איפוס הספירה. */
function detach() {
    connectionGen += 1;
    fileHandle = null;
    setState({ backup: 'none' });
}

/** @param {dataToLogger} data */
function addRow(data) {
    const status = getState('backup');
    if (!fileHandle || status === 'none' || status === 'pending') {
        if (status === 'pending') setState({ backup: 'failed' });
        return;
    }
    const line = actionLine(data);
    return enqueue(() => writeToFile(line, true));
}

export const logger = {
    setupLiveBackup,
    reconnectBackup,
    syncBackupStatus,
    detach,
    addRow,
};
