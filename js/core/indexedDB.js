import { Dialog } from "../../lib/userFeedback.js";

const DB_NAME = "InventoryAppDB";
const DB_VERSION = 1;
/**@type {IDBDatabase} */
let db;

export const DBManager = {
    init: function () {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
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
    },

    saveItemToCatalog: (item) => DBManager.saveItem(item, 'catalog'),
    saveItemToCounts: (item) => DBManager.saveItem(item, 'counts'),

    /**
     * פונקציה לשמירת פריט בספירה
     * @param {item} item 
     * @returns 
     */
    saveItem: function (item, tableName) {
        return new Promise((resolve, reject) => {
            const error = (e) => {
                Dialog.alert({ message: `שגיאה בשמירת פריט ${item.name || item.barcode} למסד הנתונים: ${e} \n הנתונים יימחקו בזמן רענון! \n נסה להוסיף 0 למוצר זה כדי לשמור את המלאי הקיים. \n אם השגיאה חוזרת, ייצא את הנתונים לפני רענון, או הפעל שחזור מגיבוי מיד אחרי הרענון. ` });
                reject(e)
            }
            try {
                const transaction = db.transaction([tableName], 'readwrite');
                const store = transaction.objectStore(tableName);
                let request;
                if (tableName === 'counts')
                    request = store.put(null, item.sku); // Put = הוספה או דריסה
                else request = store.put(item); // Put = הוספה או דריסה

                request.onsuccess = () => resolve();
                request.onerror = error;
            } catch (err) {
                error(err)
            }

        });
    },

    // שמירת קטלוג שלם בבת אחת (יעיל יותר לקבצים גדולים)
    saveCatalogBulk: function (catalog) {
        return new Promise((resolve) => {
            const tx = db.transaction(['catalog'], 'readwrite');
            const store = tx.objectStore('catalog');
            store.clear(); // מחיקת הקטלוג הישן
            for (const item of catalog) {
                store.put(item);
            }
            tx.oncomplete = () => resolve();
        });
    },

    // שליפת כל הנתונים לעלייה מחדש של האפליקציה
    getCatalog: () => DBManager.getTable('catalog'),
    getInventory: () => DBManager.getTable('counts'),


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

    saveHandle: function (handle) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['system'], 'readwrite');
            const request = tx.objectStore('system').put(handle, 'backup_file_handle');
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    },

    getHandle: function () {
        return new Promise((resolve) => {
            const tx = db.transaction(['system'], 'readonly');
            const request = tx.objectStore('system').get('backup_file_handle');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve(null);
        });
    }

};

