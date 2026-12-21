import { Feedback } from '@simcha-adler/feedback-ui';
import * as XLSX from 'xlsx';
import { skuForExport } from '../core/skuId.js';

/** @param {item[]} items */
export function exportToExcel(items) {
    if (items.length === 0) return Feedback.alert({ message: 'אין מוצרים שנספרו.' });

    const data = [];
    for (const item of items) {
        data.push({
            'מק"ט': skuForExport(item.sku),
            "ברקוד": item.barcode ?? "",
            "ברקוד 2": item.barcode2 ?? "",
            "שם מוצר": item.name ?? "",
            "כמות": item.qty ?? 0
        })
    }

    // 1. המרת מערך האובייקטים לגיליון עבודה (Worksheet)
    const worksheet = XLSX.utils.json_to_sheet(data);

    // 2. יצירת חוברת עבודה חדשה (Workbook)
    const workbook = XLSX.utils.book_new();

    // 3. צירוף הגיליון לחוברת העבודה
    XLSX.utils.book_append_sheet(workbook, worksheet, "ספירת מלאי");

    // 4. הפעלת הורדת הקובץ אצל המשתמש
    XLSX.writeFile(workbook, `inventory_${new Date().toLocaleDateString()}.xlsx`);
}
