
const DB_NAME = "InventoryAppDB";
const DB_VERSION = 1;
let db;

const DBManager = {
    init: function () {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                db = event.target.result;
                // יצירת טבלה למלאי הנספר
                if (!db.objectStoreNames.contains('counts')) {
                    db.createObjectStore('counts', { keyPath: 'barcode' });
                }
                // יצירת טבלה לקטלוג המוצרים
                if (!db.objectStoreNames.contains('catalog')) {
                    db.createObjectStore('catalog', { keyPath: 'barcode' });
                }
            };

            request.onsuccess = (event) => {
                db = event.target.result;
                console.log("החיבור למסד הנתונים בוצע בהצלחה");
                resolve();
            };

            request.onerror = (event) => {
                console.error("שגיאה בפתיחת מסד הנתונים", event);
                reject(event);
            };
        });
    },

    // פונקציה לשמירת פריט בספירה
    saveCount: function (barcode, qty) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['counts'], 'readwrite');
            const store = transaction.objectStore('counts');
            const request = store.put({ barcode: barcode, qty: qty }); // Put = הוספה או דריסה

            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    }
};

// קריאה ראשונית בהפעלת האפליקציה:
// DBManager.init().then(() => { /* טעינת הנתונים לממשק */ });


let fileHandle;

// פונקציה שתופעל על ידי כפתור "הגדר קובץ גיבוי"
async function setupLiveBackup() {
    try {
        // פתיחת חלון "שמירה בשם" של מערכת ההפעלה
        fileHandle = await window.showSaveFilePicker({
            suggestedName: 'live_backup.csv',
            types: [{
                description: 'CSV File',
                accept: { 'text/csv': ['.csv'] },
            }],
        });

        alert("קובץ הגיבוי הוגדר בהצלחה. כל סריקה תישמר אליו אוטומטית.");
    } catch (err) {
        console.error("המשתמש ביטל או שהייתה שגיאה:", err);
    }
}

// פונקציה שנקרא לה אחרי כל סריקה מוצלחת בלולאה שלנו
async function writeToBackup(currentInventoryData) {
    if (!fileHandle) return; // אם המשתמש לא הגדיר גיבוי, לא עושים כלום

    try {
        // יצירת תוכן ה-CSV המעודכן
        let csvContent = "\uFEFFברקוד,כמות\n";
        for (const [barcode, qty] of Object.entries(currentInventoryData)) {
            csvContent += `"${barcode}",${qty}\n`;
        }

        // פתיחת ערוץ כתיבה לקובץ החיצוני
        const writable = await fileHandle.createWritable();
        // כתיבת התוכן
        await writable.write(csvContent);
        // סגירה ושמירה בדיסק הקשיח
        await writable.close();

        console.log("גיבוי חי עודכן בדיסק!");
    } catch (error) {
        console.error("שגיאה בכתיבה לקובץ הגיבוי:", error);
    }
}
