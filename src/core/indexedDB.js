const DB_NAME = "InventoryAppDB";
const DB_VERSION = 3;
/**@type {IDBDatabase} */
let db;

/**
 * ניסיון אחד נוסף לפני שהכישלון נחשב סופי.
 * @template T
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
async function withRetry(task) {
    try {
        return await task();
    } catch {
        return await task();
    }
}

/**
 * @param {string[]} stores
 * @param {(tx: IDBTransaction) => void} work
 * @returns {Promise<void>}
 */
function writeTx(stores, work) {
    return withRetry(() => new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(stores, 'readwrite');
            work(tx);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
        } catch (err) {
            reject(err);
        }
    }));
}

export const DBManager = {
    /** @returns {Promise<void>} */
    init: function () {
        /** @returns {Promise<void>} */
        const open = () => new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = () => {
                db = request.result;

                // יצירת טבלה לקטלוג המוצרים
                if (!db.objectStoreNames.contains('catalog')) {
                    db.createObjectStore('catalog', { keyPath: 'sku' });
                }

                // יצירת טבלה לספורים
                if (!db.objectStoreNames.contains('counts')) {
                    db.createObjectStore('counts');
                }

                if (!db.objectStoreNames.contains('system')) {
                    db.createObjectStore('system');
                }

                if (!db.objectStoreNames.contains('undo')) {
                    db.createObjectStore('undo');
                }
            };

            request.onsuccess = () => {
                db = request.result;
                console.log("החיבור למסד הנתונים בוצע בהצלחה");
                resolve();
            };

            request.onerror = (event) => {
                console.error("שגיאה בפתיחת מסד הנתונים", event);
                reject(event);
            };
        });
        return withRetry(open);
    },

    isOpen() {
        return db != null;
    },

    /**@param {item} item */
    saveItemToCatalog: (item) => DBManager._saveItem(item, 'catalog'),

    /**@param {item} item */
    saveItemToCounts: (item) => DBManager._saveItem(item, 'counts'),

    /**
     * פונקציה לשמירת פריט בספירה
     * @param {item} item
     * @param {'catalog' | 'counts'} tableName
     * @returns {Promise<void>}
     */
    _saveItem: function (item, tableName) {
        return writeTx([tableName], (tx) => {
            const store = tx.objectStore(tableName);
            if (tableName === 'counts') store.put(null, item.sku);
            else store.put(item);
        });
    },

    /**
     * מחיקה וכתיבה מחדש. בשימוש שחזור בלבד.
     * ייבוא קטלוג לא עובר כאן, כדי לא למחוק כמויות שנספרו.
     * @param {item[]} catalog
     * @returns {Promise<void>}
     */
    saveCatalogBulk: function (catalog) {
        return new Promise((resolve) => {
            const tx = db.transaction(['catalog'], 'readwrite');
            const store = tx.objectStore('catalog');
            store.clear();
            for (const item of catalog) {
                store.put(item);
            }
            tx.oncomplete = () => resolve();
        });
    },

    /**
     * כתיבה בלי מחיקה. רק הפריטים שנמסרו.
     * @param {item[]} items
     */
    saveCatalogItems(items) {
        if (!items.length) return Promise.resolve();
        return writeTx(['catalog'], (tx) => {
            const store = tx.objectStore('catalog');
            for (const item of items) store.put(item);
        });
    },

    /**
     * ייבוא: המוצרים וסימון «נטען קובץ» בטרנזקציה אחת.
     * @param {{ items: item[], markFile: boolean }} data
     */
    saveCatalogImport(data) {
        return writeTx(['catalog', 'system'], (tx) => {
            const store = tx.objectStore('catalog');
            for (const item of data.items) store.put(item);
            if (data.markFile) tx.objectStore('system').put(true, 'catalogFromFile');
        });
    },

    /**
     * מוחק מוצרים שלא נספרו, מעדכן את יומן הביטול, ומוריד את סימון הקובץ.
     * @param {{ dropSkus: (string | number)[], log: import('./undoLog.js').UndoEntry[] }} data
     */
    commitCatalogDelete(data) {
        return writeTx(['catalog', 'undo', 'system'], (tx) => {
            const store = tx.objectStore('catalog');
            for (const sku of data.dropSkus) store.delete(sku);
            tx.objectStore('undo').put(data.log, 'entries');
            tx.objectStore('system').delete('catalogFromFile');
        });
    },

    /**
     * ספירה: המוצר, סימון הנספר, ויומן הביטול בטרנזקציה אחת.
     * @param {{ item: item, log: import('./undoLog.js').UndoEntry[] }} data
     */
    saveCountAction({ item, log }) {
        return writeTx(['catalog', 'counts', 'undo'], (tx) => {
            tx.objectStore('catalog').put(item);
            tx.objectStore('counts').put(null, item.sku);
            tx.objectStore('undo').put(log, 'entries');
        });
    },

    /**
     * אחרי ביטול. removeSku מוציא את המוצר מרשימת הנספרים.
     * @param {{ item: item, removeSku: string | number | null, log: import('./undoLog.js').UndoEntry[] }} data
     */
    saveUndo({ item, removeSku, log }) {
        return writeTx(['catalog', 'counts', 'undo'], (tx) => {
            tx.objectStore('catalog').put(item);
            if (removeSku != null) tx.objectStore('counts').delete(removeSku);
            tx.objectStore('undo').put(log, 'entries');
        });
    },

    /**
     * אחרי שחזור: מעדכן מוצרים, מחליף את רשימת הנספרים, ומאמץ את מזהה הספירה.
     * @param {{ items: item[], countedSkus: string[], countId: string, startedAt: number }} data
     */
    saveRestore(data) {
        return writeTx(['catalog', 'counts', 'undo', 'system'], (tx) => {
            const catalogStore = tx.objectStore('catalog');
            for (const item of data.items) catalogStore.put(item);
            const counts = tx.objectStore('counts');
            counts.clear();
            for (const sku of data.countedSkus) counts.put(null, sku);
            tx.objectStore('undo').put([], 'entries');
            const system = tx.objectStore('system');
            system.put(data.countId, 'countId');
            system.put(data.startedAt, 'startedAt');
        });
    },

    /** @param {import('./undoLog.js').UndoEntry[]} log */
    saveUndoLog(log) {
        return writeTx(['undo'], (tx) => {
            tx.objectStore('undo').put(log, 'entries');
        });
    },

    /** @returns {Promise<import('./undoLog.js').UndoEntry[]>} */
    getUndoLog() {
        return new Promise((resolve) => {
            const tx = db.transaction(['undo'], 'readonly');
            const request = tx.objectStore('undo').get('entries');
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => resolve([]);
        });
    },

    // שליפת כל הנתונים לעלייה מחדש של האפליקציה
    /**@returns {Promise<item[]>} */
    getCatalog: () => DBManager.getTable('catalog'),

    /**@returns {Promise<(string | number)[]>} */
    getInventory: () => DBManager.getTable('counts'),

    /** @param {'catalog' | 'counts' | 'system' | 'undo'} tableName */
    getTable: function (tableName) {
        return new Promise((resolve) => {
            const tx = db.transaction([tableName], 'readonly');
            let request;
            if (tableName === 'counts')
                request = tx.objectStore(tableName).getAllKeys();
            else request = tx.objectStore(tableName).getAll();
            request.onsuccess = () => {
                resolve(request.result);
            };
        });
    },

    /**
     * @param {FileSystemHandle} handle
     * @returns {Promise<void>}
     */
    saveHandle: function (handle) {
        return writeTx(['system'], (tx) => {
            tx.objectStore('system').put(handle, 'backup_file_handle');
        });
    },

    forgetHandle() {
        return writeTx(['system'], (tx) => {
            const system = tx.objectStore('system');
            system.delete('backup_file_handle');
            system.delete('backupActive');
            system.delete('backupDirty');
        });
    },

    /**@returns {Promise<FileSystemHandle | null>} */
    getHandle: function () {
        return new Promise((resolve) => {
            const tx = db.transaction(['system'], 'readonly');
            const request = tx.objectStore('system').get('backup_file_handle');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve(null);
        });
    },

    /** @param {string} key */
    getSystem(key) {
        return new Promise((resolve) => {
            const tx = db.transaction(['system'], 'readonly');
            const request = tx.objectStore('system').get(key);
            request.onsuccess = () => resolve(request.result ?? null);
            request.onerror = () => resolve(null);
        });
    },

    /**
     * @param {string} key
     * @param {unknown} value
     */
    putSystem(key, value) {
        return writeTx(['system'], (tx) => {
            tx.objectStore('system').put(value, key);
        });
    },

    /** @param {string} countId @param {number} startedAt */
    saveCountMeta(countId, startedAt) {
        return writeTx(['system'], (tx) => {
            const system = tx.objectStore('system');
            system.put(countId, 'countId');
            system.put(startedAt, 'startedAt');
        });
    },

    /**
     * מחיקת הספירה בטרנזקציה אחת, כולל ניתוק ה-handle של הגיבוי.
     * הקובץ עצמו לא נמחק.
     * @param {{ items: item[], clearCatalog: boolean, countId: string, startedAt: number }} data
     */
    commitSessionReset(data) {
        return writeTx(['catalog', 'counts', 'undo', 'system'], (tx) => {
            const catalogStore = tx.objectStore('catalog');
            catalogStore.clear();
            if (!data.clearCatalog)
                for (const item of data.items) catalogStore.put(item);
            tx.objectStore('counts').clear();
            tx.objectStore('undo').put([], 'entries');
            const system = tx.objectStore('system');
            system.put(data.countId, 'countId');
            system.put(data.startedAt, 'startedAt');
            system.delete('backup_file_handle');
            system.delete('backupActive');
            system.delete('backupDirty');
            system.delete('unknownProductAlert');
            if (data.clearCatalog) system.delete('catalogFromFile');
        });
    }

};

