import { DBManager } from './indexedDB.js';
import { unknownAlertOn } from './skuId.js';

/** @see commitSessionReset */
const CATALOG_FROM_FILE = 'catalogFromFile';
const UNKNOWN_ALERT = 'unknownProductAlert';

let catalogFromFile = false;
/** @type {boolean | null} */
let alertChoice = null;

export const countPrefs = {
    /** ההתראה האפקטיבית לספירה הנוכחית. */
    alertOn() {
        return unknownAlertOn(catalogFromFile, alertChoice);
    },

    /**
     * קטלוג שכבר היה שמור לפני שהדגל הזה קיים נחשב קובץ שנטען,
     * כדי שברקוד לא מוכר ימשיך לפתוח טופס כמו קודם.
     * @param {number} catalogSize
     */
    async load(catalogSize) {
        const storedFile = await DBManager.getSystem(CATALOG_FROM_FILE);
        if (storedFile === true)
            catalogFromFile = true;
        else if (storedFile == null && catalogSize > 0) {
            catalogFromFile = true;
            try {
                await DBManager.putSystem(CATALOG_FROM_FILE, true);
            } catch (err) {
                console.error(err);
            }
        } else
            catalogFromFile = false;

        const storedAlert = await DBManager.getSystem(UNKNOWN_ALERT);
        alertChoice = storedAlert === true || storedAlert === false ? storedAlert : null;
    },

    /** נטען קובץ קטלוג. לא משנה בחירה שהמשתמש כבר שמר. */
    async markCatalogImported() {
        if (catalogFromFile) return;
        catalogFromFile = true;
        try {
            await DBManager.putSystem(CATALOG_FROM_FILE, true);
        } catch (err) {
            catalogFromFile = false;
            throw err;
        }
    },

    /** @param {boolean} value */
    async setAlert(value) {
        const previous = alertChoice;
        alertChoice = value;
        try {
            await DBManager.putSystem(UNKNOWN_ALERT, value);
        } catch (err) {
            alertChoice = previous;
            throw err;
        }
    },

    /**
     * אחרי איפוס ספירה שכבר נשמר. הבחירה נמחקת.
     * דגל הקובץ נשאר רק אם הקטלוג נשאר.
     * @param {{ keepCatalog: boolean }} options
     */
    noteSessionReset({ keepCatalog }) {
        alertChoice = null;
        if (!keepCatalog) catalogFromFile = false;
    }
};
