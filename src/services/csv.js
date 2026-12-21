import { Feedback } from '@simcha-adler/feedback-ui';
import Papa from 'papaparse';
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
 * @param {string} csvText
 * @returns {{success: false, error: string} | {success: true, data: string[][]}}
 */
function processCSV(csvText) {
    const parsed = Papa.parse(csvText, {
        header: false,
        skipEmptyLines: false,
        worker: false,
        delimitersToGuess: [',', ';'],
    });
    const table = parsed.data.map(normalizeRow);
    return validateTable(table, csvText);
}

/**
 * @param {unknown} row
 * @returns {string[]}
 */
function normalizeRow(row) {
    if (!Array.isArray(row)) return [];
    return row.map((cell) => (cell === undefined || cell === null) ? '' : String(cell));
}

/**
 * @param {string[]} row
 */
function isEmptyRow(row) {
    return row.every((cell) => cell.trim() === '');
}

/**
 * פסיק או נקודה-פסיק מחוץ למירכאות הם מפריד. בתוך מירכאות זה טקסט.
 * @param {string} csvText
 */
function hasUnquotedSeparator(csvText) {
    let inQuotes = false;
    for (let i = 0; i < csvText.length; i++) {
        const ch = csvText[i];
        if (ch === '"') {
            if (inQuotes && csvText[i + 1] === '"') {
                i++;
                continue;
            }
            inQuotes = !inQuotes;
            continue;
        }
        if (!inQuotes && (ch === ',' || ch === ';')) return true;
    }
    return false;
}

/**
 * @param {string[][]} table
 * @param {string} csvText
 * @returns {{success: false, error: string} | {success: true, data: string[][]}}
 */
function validateTable(table, csvText) {
    let width = -1;
    for (let i = 0; i < table.length; i++) {
        const row = table[i];
        if (isEmptyRow(row)) continue;
        if (width < 0) {
            width = row.length;
            continue;
        }
        if (row.length !== width) {
            return {
                success: false,
                error: `קובץ לא תקין! בשורה ${i + 1} יש ${row.length} שדות במקום ${width}`,
            };
        }
    }
    if (width < 0) return { success: false, error: 'קובץ ריק או פגום' };
    if (width === 1 && hasUnquotedSeparator(csvText)) {
        return { success: false, error: 'קובץ לא תקין! לא זוהה מפריד בין השדות' };
    }
    return { success: true, data: table.filter((row) => !isEmptyRow(row)) };
}

/**
 * @param {item[]} items
 * @returns {string}
 */
function convertDataToCSV(items) {
    const data = items.map((item) => [
        skuForExport(item.sku),
        item.barcode || '',
        item.barcode2 || '',
        item.name || '',
        typeof item.qty === 'number' ? item.qty : 0,
    ]);
    const body = Papa.unparse({
        fields: ['מקט', 'ברקוד', 'ברקוד 2', 'שם מוצר', 'כמות'],
        data,
    }, { escapeFormulae: true });
    return `\uFEFF${body}`;
}

export const csv = {
    readFile: readTextFile,
    process: processCSV,
    toExport: convertDataToCSV
}
