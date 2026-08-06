
import { Dialog } from "../../lib/userFeedback.js";
import { Catalog } from "../core/catalog.js";
import { statistic } from "../core/statistics.js";
import { UI as primaryUI } from "../UI.js";
const Modal = primaryUI.addProductModal;
const UI = primaryUI.ADD_ITEM;

function createNewItem() {
    const name = UI.name.value.trim();
    const barcode = UI.barcode.value.trim();
    const sku = UI.sku.value.trim();

    // שמירה לקטלוג הראשי
    const item = Catalog.set({
        sku,
        name,
        barcode: barcode || ''
    });

    // סיום וסגירה
    statistic.catalogUpdated();

    // אם היית משתמש ב-Event Bus שדיברנו עליו, היית פשוט עושה:
    // EventBus.emit('catalog-updated', { catalog });

    Dialog.toast.success(`המוצר "${name}" נוסף בהצלחה למערכת!`);
    return item;
}

async function addItem() {
    return new Promise((resolve) => {

        const playAdditing = () => {
            const item = createNewItem();
            close();
            resolve(item);
        }

        const close = () => {
            Modal.classList.remove('active');
            UI.saveBtn.removeEventListener('click', playAdditing);
            UI.cancelBtn.removeEventListener('click', cancal);
        }

        const cancal = () => {
            close();
            resolve(null);
        }

        // כפתור שמירה
        UI.saveBtn.whenClick(playAdditing)
        // כפתור ביטול
        UI.cancelBtn.whenClick(cancal);
    });
}

async function go(barcode = '') {
    UI.name.value = '';
    UI.barcode.value = barcode;
    UI.sku.value = '';
    Modal.classList.add('active');
    UI.name.focus();
    return await addItem();
}

export const addItemModal = {
    go
}