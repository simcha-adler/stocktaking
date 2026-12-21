import { DBManager } from './indexedDB.js';
import { Feedback } from '@simcha-adler/feedback-ui';
import { csv } from '../services/csv.js';
import { getState, setState } from '../state.js';
import { inventory } from './inventory.js';
import { BACKUP_COLUMNS, actionLine, beginLine, parseBackupRow } from './backupFormat.js';
import { backupStatusFromStore, needsSnapshot, shouldBlockAction } from './backupGap.js';

/**
 * @typedef {object} dataToLogger
 * @property {'ADD_QTY' | 'SET_QTY' | 'NEW_ITEM' | 'UNDO' | 'REDO'} action
 * @property {string | number} [sku]
 * @property {number} [qty]
 * @property {string} [itemName]
 * @property {string} [barcode]
 * @property {string} [barcode2]
 * @property {boolean} [counted]
 */

/** @type {FileSystemFileHandle | null} */
let fileHandle = null;
let writeChain = Promise.resolve();
let connectionGen = 0;
/** @type {string[]} */
let pendingLines = [];
/** @type {ReturnType<typeof setTimeout> | null} */
let flushTimer = null;
let dirty = false;
let repairOpen = false;
const BATCH_MS = 1500;
const BATCH_MAX = 15;

const REPAIR_MESSAGE =
    'הספירה שמורה באפליקציה. אם תחבר גיבוי, המצב הנוכחי יגובה במלואו. בדוק אם הקובץ פתוח בתוכנה אחרת.';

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
    if (connectionGen !== gen || !fileHandle) return false;
    try {
        const writable = await fileHandle.createWritable({ keepExistingData: append });
        if (append) {
            const file = await fileHandle.getFile();
            await writable.seek(file.size);
        }
        await writable.write(content);
        await writable.close();
        return connectionGen === gen;
    } catch (err) {
        if (connectionGen !== gen) return false;
        console.error('שגיאה בכתיבה לקובץ:', err);
        return false;
    }
}

function clearFlushTimer() {
    if (flushTimer == null) return;
    clearTimeout(flushTimer);
    flushTimer = null;
}

async function markDirty() {
    dirty = true;
    try {
        await DBManager.putSystem('backupDirty', true);
    } catch (err) {
        console.error(err);
        setState({ backup: 'blocked' });
    }
}

async function clearDirty() {
    dirty = false;
    try {
        await DBManager.putSystem('backupDirty', false);
    } catch (err) {
        console.error(err);
    }
}

/** @param {boolean} value */
async function setActive(value) {
    try {
        await DBManager.putSystem('backupActive', value);
    } catch (err) {
        console.error(err);
    }
}

async function readDirty() {
    const stored = await DBManager.getSystem('backupDirty');
    dirty = stored === true;
    return dirty;
}

async function readActive() {
    const stored = await DBManager.getSystem('backupActive');
    if (stored === true || stored === false) return stored;
    return null;
}

/** כותב מיד את השורות שממתינות בזיכרון. */
export function flushBackup() {
    clearFlushTimer();
    if (!pendingLines.length) return Promise.resolve(true);
    const chunkLines = pendingLines.slice();
    const chunk = chunkLines.join('');
    pendingLines = [];
    return enqueue(async () => {
        const written = await writeToFile(chunk, true);
        if (!written) {
            pendingLines = chunkLines.concat(pendingLines);
            return false;
        }
        if (!pendingLines.length) await clearDirty();
        else scheduleFlush();
        return true;
    }).then(async (written) => {
        if (!written) await failWrite();
        return written;
    });
}

function scheduleFlush() {
    if (pendingLines.length >= BATCH_MAX) {
        flushBackup();
        return;
    }
    if (flushTimer != null) return;
    flushTimer = setTimeout(() => {
        flushTimer = null;
        flushBackup();
    }, BATCH_MS);
}

/**
 * @param {FileSystemFileHandle} handle
 * @returns {Promise<{ countId: string, startedAt: string } | undefined>}
 */
async function readBegin(handle) {
    const file = await handle.getFile();
    const parsed = csv.process(await file.text());
    if (!parsed.success) return undefined;
    const row = parsed.data.map(parseBackupRow).find((entry) => entry.action === 'BEGIN_COUNT');
    if (!row) return { countId: '', startedAt: '' };
    return { countId: row.sku, startedAt: row.startedAt };
}

function snapshotLines() {
    return inventory.getAll().map((item) => actionLine({
        action: 'SET_QTY',
        sku: item.sku,
        qty: Number(item.qty) || 0,
        barcode: item.barcode ?? '',
        barcode2: item.barcode2 ?? '',
        itemName: item.name ?? '',
        counted: true,
    })).join('');
}

async function forgetConnection() {
    fileHandle = null;
    connectionGen += 1;
    pendingLines = [];
    dirty = false;
    clearFlushTimer();
    try {
        await DBManager.forgetHandle();
    } catch (err) {
        console.error(err);
    }
    setState({ backup: 'off' });
}

/** המשתמש יודע שאין גיבוי פעיל. ה-handle נשאר לחיבור מאוחר יותר. */
async function goOff() {
    fileHandle = null;
    connectionGen += 1;
    pendingLines = [];
    clearFlushTimer();
    await setActive(false);
    setState({ backup: 'off' });
}

async function failWrite() {
    setState({ backup: 'blocked' });
    await askRepair();
}

/**
 * @returns {Promise<'reconnect' | 'new' | 'off'>}
 */
async function askRepairChoice() {
    const handle = fileHandle || await DBManager.getHandle();
    if (handle) {
        const choice = await Feedback.menu({
            title: 'הגיבוי לא פעיל',
            message: REPAIR_MESSAGE,
            buttons: [
                { text: 'לחבר שוב', value: 'reconnect', theme: 'primary' },
                { text: 'קובץ חדש', value: 'new', theme: 'primary' },
                { text: 'להמשיך בלי גיבוי', value: 'off', theme: 'warning' },
            ],
        });
        if (choice === 'reconnect' || choice === 'new') return choice;
        return 'off';
    }

    const create = await Feedback.confirm({
        title: 'הגיבוי לא פעיל',
        message: REPAIR_MESSAGE,
        confirmBtn: { text: 'לחבר קובץ חדש', theme: 'primary' },
        cancelBtn: { text: 'להמשיך בלי גיבוי', theme: 'secondary' },
    });
    return create ? 'new' : 'off';
}

async function askRepair() {
    if (repairOpen) return getState('backup') === 'live';
    repairOpen = true;
    try {
        while (getState('backup') === 'blocked') {
            const choice = await askRepairChoice();
            if (choice === 'reconnect') {
                if (await reconnectBackup({ evenIfOff: true })) return true;
                continue;
            }
            if (choice === 'new') {
                await forgetConnection();
                if (await createBackupFile()) return true;
                setState({ backup: 'blocked' });
                continue;
            }
            await goOff();
            return false;
        }
        return getState('backup') === 'live';
    } finally {
        repairOpen = false;
    }
}

/** לפני פעולה שנכתבת לגיבוי. ביטול הדיאלוג ממשיך בלי גיבוי. */
async function ensureReady() {
    if (!shouldBlockAction(getState('backup'))) return;
    await askRepair();
}

/**
 * מזהה שונה: לא מנתקים מיד. ממשיכים רק אם המשתמש מאשר, ואז מאמצים את מזהה הקובץ.
 * @param {FileSystemFileHandle} handle
 * @param {string} fileCountId
 */
async function resolveForeignFile(handle, fileCountId) {
    const proceed = await Feedback.confirm({
        title: 'גיבוי מספירה קודמת',
        message: 'הגיבוי נשאר מספירה קודמת ועלול לשבש שחזור במקרה הצורך. מומלץ להתחיל קובץ חדש שיגבה גם את מה שנספר. להמשיך עם הקובץ הזה?',
        confirmBtn: { text: 'להמשיך', theme: 'warning' },
        cancelBtn: { text: 'לא להמשיך', theme: 'secondary' },
    });
    if (proceed) {
        if (fileCountId) await DBManager.putSystem('countId', fileCountId);
        fileHandle = handle;
        await setActive(true);
        setState({ backup: 'live' });
        Feedback.toast.success('קובץ הגיבוי חובר, ומזהה הספירה הותאם לקובץ');
        return true;
    }

    const openNew = await Feedback.confirm({
        title: 'קובץ גיבוי חדש',
        message: 'לפתוח גיבוי חדש? הקובץ הקודם נשאר על הדיסק.',
        confirmBtn: { text: 'לפתוח קובץ חדש', theme: 'primary' },
        cancelBtn: { text: 'להישאר בלי גיבוי', theme: 'secondary' },
    });
    await forgetConnection();
    if (openNew) return createBackupFile();
    return false;
}

/**
 * @param {FileSystemFileHandle} handle
 * @param {boolean} wasOff
 */
async function finishAttach(handle, wasOff) {
    const begin = await readBegin(handle);
    if (begin === undefined) {
        fileHandle = null;
        setState({ backup: 'blocked' });
        Feedback.toast.error('קובץ הגיבוי לא קריא');
        return false;
    }
    const countId = await DBManager.getSystem('countId');
    if (!begin.countId || !countId || begin.countId !== String(countId))
        return resolveForeignFile(handle, begin.countId);

    fileHandle = handle;
    await readDirty();
    if (needsSnapshot({ wasOff, dirty, pendingCount: pendingLines.length })) {
        await markDirty();
        const written = await enqueue(() => writeToFile(snapshotLines(), true));
        if (!written) {
            fileHandle = null;
            setState({ backup: 'blocked' });
            return false;
        }
        pendingLines = [];
        await clearDirty();
    } else if (pendingLines.length) {
        const flushed = await flushBackup();
        if (!flushed) return false;
    }

    await setActive(true);
    setState({ backup: 'live' });
    return true;
}

/**
 * @param {{ requestPermission: boolean, toastOnLive: boolean }} options
 */
async function attachStoredHandle({ requestPermission, toastOnLive }) {
    const handle = await DBManager.getHandle();
    const active = await readActive();
    if (!handle || !('getFile' in handle)) {
        fileHandle = null;
        setState({ backup: 'off' });
        return false;
    }
    if (active === false && !requestPermission) {
        fileHandle = null;
        setState({ backup: 'off' });
        return false;
    }

    const opts = { mode: /** @type {'readwrite'} */ ('readwrite') };
    let permission = await handle.queryPermission(opts);
    const status = backupStatusFromStore({
        hasHandle: true,
        active: requestPermission ? true : active,
        permissionGranted: permission === 'granted',
    });
    if (permission !== 'granted' && requestPermission)
        permission = await handle.requestPermission(opts);
    if (permission !== 'granted') {
        fileHandle = null;
        if (requestPermission) {
            await goOff();
            Feedback.toast.warning('לא ניתנה הרשאת גישה לקובץ הגיבוי');
        } else {
            setState({ backup: status === 'off' ? 'off' : 'blocked' });
        }
        return false;
    }

    const wasOff = active === false;
    const attached = await finishAttach(/** @type {FileSystemFileHandle} */ (handle), wasOff);
    if (attached && toastOnLive)
        Feedback.toast.success('קובץ הגיבוי חובר מחדש');
    return attached;
}

async function createBackupFile() {
    if (typeof window.showSaveFilePicker !== 'function') {
        await Feedback.alert({ message: 'הדפדפן הזה לא תומך בגיבוי חי.' });
        return false;
    }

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
            setState({ backup: 'blocked' });
        }
        return false;
    }

    fileHandle = handle;
    const countId = await DBManager.getSystem('countId');
    const startedAt = await DBManager.getSystem('startedAt');
    const body = `\uFEFF${BACKUP_COLUMNS}\n${beginLine(countId, startedAt)}${snapshotLines()}`;
    const written = await enqueue(() => writeToFile(body, false));
    if (!written || fileHandle !== handle) {
        fileHandle = null;
        setState({ backup: 'blocked' });
        if (!repairOpen) await askRepair();
        return getState('backup') === 'live';
    }

    try {
        await DBManager.saveHandle(handle);
        await setActive(true);
        await clearDirty();
    } catch (err) {
        console.error(err);
        fileHandle = null;
        setState({ backup: 'blocked' });
        Feedback.toast.error('הקובץ נכתב, אבל לא נשמר החיבור אליו');
        return false;
    }

    pendingLines = [];
    setState({ backup: 'live' });
    Feedback.toast.success('קובץ הגיבוי הוגדר ומחובר בהצלחה');
    return true;
}

async function setupLiveBackup() {
    if (fileHandle && getState('backup') === 'live') return true;
    const handle = await DBManager.getHandle();
    if (handle) return reconnectBackup({ evenIfOff: true });
    return createBackupFile();
}

/** @param {{ evenIfOff?: boolean }} [options] */
async function reconnectBackup(options = {}) {
    if (fileHandle && getState('backup') === 'live') return true;
    if (!options.evenIfOff && getState('backup') === 'off') return false;
    try {
        return await attachStoredHandle({ requestPermission: true, toastOnLive: true });
    } catch (err) {
        console.error('שגיאה בחיבור מחדש לגיבוי', err);
        fileHandle = null;
        setState({ backup: 'blocked' });
        return false;
    }
}

/** בודק handle שמור בלי לבקש הרשאה. נקרא בעלייה אחרי טעינת המלאי. */
async function syncBackupStatus() {
    if (fileHandle && getState('backup') === 'live') return;
    try {
        await attachStoredHandle({ requestPermission: false, toastOnLive: false });
    } catch (err) {
        console.error('שגיאה בטעינת מצב הגיבוי', err);
        fileHandle = null;
        setState({ backup: 'blocked' });
    }
}

/** מחליף את קובץ הגיבוי. הקובץ הקודם נשאר על הדיסק. */
async function replaceBackup() {
    await flushBackup();
    await forgetConnection();
    return createBackupFile();
}

/**
 * מחבר קובץ שכבר נבחר, בלי לכתוב אותו מחדש.
 * @param {FileSystemFileHandle} handle
 */
async function adoptBackupFile(handle) {
    const opts = { mode: /** @type {'readwrite'} */ ('readwrite') };
    let permission = await handle.queryPermission(opts);
    if (permission !== 'granted')
        permission = await handle.requestPermission(opts);
    if (permission !== 'granted') {
        await goOff();
        Feedback.toast.warning('השחזור בוצע, אבל לא ניתנה הרשאה לחבר את הקובץ');
        return false;
    }
    fileHandle = handle;
    try {
        await DBManager.saveHandle(handle);
        await setActive(true);
        await clearDirty();
    } catch (err) {
        console.error(err);
        fileHandle = null;
        setState({ backup: 'blocked' });
        Feedback.toast.error('השחזור בוצע, אבל החיבור לקובץ לא נשמר');
        return false;
    }
    setState({ backup: 'live' });
    return true;
}

/** שוכח את הקובץ בזיכרון אחרי כתיבת מה שנשאר. מחיקת ה-handle נעשית עם איפוס הספירה. */
async function detach() {
    await flushBackup();
    connectionGen += 1;
    fileHandle = null;
    pendingLines = [];
    dirty = false;
    clearFlushTimer();
    setState({ backup: 'off' });
}

/** @param {dataToLogger} data */
async function addRow(data) {
    if (!fileHandle || getState('backup') !== 'live') return;
    pendingLines.push(actionLine(data));
    await markDirty();
    scheduleFlush();
}

if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
        flushBackup();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushBackup();
    });
}

export const logger = {
    setupLiveBackup,
    reconnectBackup,
    syncBackupStatus,
    replaceBackup,
    adoptBackupFile,
    detach,
    addRow,
    flushBackup,
    ensureReady,
};
