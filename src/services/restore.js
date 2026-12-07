import { services } from "../services/servicesManager.js";
import { Catalog } from "../core/catalog.js";
import { inventory } from "../core/inventory.js";
import { DBManager } from "../core/indexedDB.js";
import { Feedback } from '@simcha-adler/feedback-ui';

/**
* שחזור מלאי וקטלוג מתוך קובץ גיבוי קיים
* @param {File} file 
*/
export async function restoreFromBackup(file) {
    // 1. קריאת ועיבוד הקובץ דרך שירות ה-CSV הקיים שלך
    const text = await services.csv.readFile(file);
    if (!text) return;

    const result = services.csv.process(text);
    if (!result.success) {
        Feedback.toast.error(`שגיאה בקריאת הגיבוי: ${result.error}`);
        return;
    }

    const rows = result.data.slice(1); // חיתוך שורת הכותרת

    // 2. איפוס המלאי הנוכחי (כדי למנוע כפילויות לפני השחזור)
    inventory.clear();

    // אופציונלי: איפוס מוחלט של האינדקסד (db) כאן

    // 3. ריצה כרונולוגית על כל הפעולות
    for (const row of rows) {
        // התאמה למבנה: תאריך, שעה, פעולה, מקט, כמות, ברקוד, שם
        const action = row[2];
        const sku = row[3];
        const qty = Number(row[4]) || 0;
        const barcode = row[5] || '';
        const name = row[6] || '';

        if (action === 'NEW_ITEM') {
            // הוספה לקטלוג (הפונקציה set כבר דואגת לאינדוקס)
            Catalog.set({ sku, barcode, name, qty: 0 });

        } else if (action === 'ADD_QTY') {
            let item = Catalog.get(sku);
            if (item) {
                item.qty = (item.qty || 0) + qty;
                inventory.addItem(item);
            }

        } else if (action === 'SET_QTY') {
            let item = Catalog.get(sku);
            if (item) {
                item.qty = qty;
                inventory.addItem(item);
            }
        }
    }

    // 4. שמירת התוצאות הסופיות למסד הנתונים המקומי
    const catalogItems = Catalog.getAll();
    const countItems = inventory.getAll();

    await DBManager.saveCatalogBulk(catalogItems);

    // שמירת הספירות (בנצ' יחיד או לולאה של saveItemToCounts)
    for (const item of countItems) {
        await DBManager.saveItemToCounts(item);
    }

    Feedback.toast.success('השחזור בוצע בהצלחה!');
}
