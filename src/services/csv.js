import { Feedback } from '@simcha-adler/feedback-ui';
import { skuForExport } from '../core/skuId.js';

/**
 * קורא קובץ טקסט ומזהה קידוד (UTF-8 או Windows-1255)
 * @param {File} file 
 * @returns {Promise<string>}
 */
export function readTextFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();

        const error = () => {
            Feedback.alert({ message: 'שגיאה! הקובץ ריק, או בלתי ניתן לקריאה' });
            resolve('');
        }

        reader.onload = () => {
            const text = reader.result;
            if (typeof text !== 'string') {
                error();
                return;
            }
            // בדיקה פשוטה אם יש תווים לא חוקיים (סימן לקידוד לא נכון)
            if (text.includes('\uFFFD')) {
                const fallbackReader = new FileReader();
                fallbackReader.onload = () => {
                    const fallbackText = fallbackReader.result;
                    if (typeof fallbackText === 'string' && fallbackText) resolve(fallbackText);
                    else error();
                }
                fallbackReader.onerror = () => error();
                fallbackReader.readAsText(file, 'windows-1255');
            } else {
                if (text) resolve(text);
                else error();
            }
        };

        reader.onerror = () => error();
        reader.readAsText(file, 'UTF-8');
    });
}

/**
 * 
 * @param {string} csvText 
 * @returns {{success: false, error: string} | {success: true, data:string[][]}} 
*/
function processCSV(csvText) {

    const cleanTable = _parseToTable(csvText);
    if (cleanTable.length === 0) return { success: false, error: "קובץ ריק או פגום" }

    const valid = _validateFile(cleanTable);
    if (valid.success === false) { return valid }

    return { success: true, data: cleanTable }
}

/**
 * @param {string[][]} table  
 * @returns {{success: false, error: string} | {success: true}} 
*/
function _validateFile(table) {
    const numFields = table[0].length;
    for (let i = 1; i < table.length; i++)
        if (table[i].length !== numFields)
            return { success: false, error: `קובץ לא תקין! בשורה ${i} חסרים ${numFields - table[i].length} שדות` }
    return { success: true }
}

/**
 * 
 * @param {string} csvText
 * @returns {string[][]} 
*/
function _parseToTable(csvText) {
    try {
        // פירוק לשורות - תומך גם ב-Windows (\r\n) וגם ב-Mac/Linux (\n)
        const lines = csvText.split(/\r?\n/);
        /**@type {string[][]} */
        const table = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // דילוג על שורות ריקות לחלוטין (קורה הרבה בסוף קבצי CSV)
            if (!line) continue;

            // פירוק לפי פסיקים, אבל התעלמות מפסיקים שנמצאים בתוך מירכאות
            const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
            const row = [];

            for (const col of columns) {
                // קודם רווחים, אחר כך מירכאות. אחרת ` "123"` נשאר `"123`.
                const cell = col.trim().replace(/^"|"$/g, '').replace(/""/g, '"');
                row.push(cell);
            }

            table.push(row);
        }
        return table;
    } catch {
        return [];
    }
}

/**
 * @param {item[]} items
 * @returns {string}
*/
function convertDataToCSV(items) {
    let csvText = "\uFEFFמקט,ברקוד,ברקוד 2,שם מוצר,כמות\n";

    for (const item of items) {
        // עוטפים במירכאות למקרה שיש פסיקים בשם המוצר
        csvText += `"${skuForExport(item.sku)}","${item.barcode || ''}","${item.barcode2 || ''}","${item.name || ''}",${item.qty || 0}\n`;
    }
    return csvText;
}

export const csv = {
    readFile: readTextFile,
    process: processCSV,
    toExport: convertDataToCSV
}
