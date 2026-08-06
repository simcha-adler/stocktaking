
import { UI as primaryUI } from "../UI.js";
const UI = primaryUI.DUPLICATEֹֹ_BARCODES;
const Modal = primaryUI.duplicateBarcodeModal;

// --- (One-to-Many) ---
/**
 * טיפול בכפילויות מוצרים, ובחירת מוצר מסויים
 * @param {item[]} items 
 */
function showDuplicateSelection(items) {
    UI.duplicateList.innerHTML = ''; // ניקוי רשימה ישנה

    const buttons = new Map();
    items.forEach(item => {
        const btn = document.createElement('button');
        btn.style.cssText = "padding: 15px; text-align: right; background: #f8f9fa; border: 1px solid #ced4da; border-radius: 6px; cursor: pointer; font-size: 16px;";

        btn.innerHTML = `<strong>${item ? item.name : 'מוצר לא ידוע'}</strong><br><small style="color: #6c757d;">מק"ט: ${item.sku}</small>`;
        UI.duplicateList.appendChild(btn);

        buttons.set(btn, item);
    });

    Modal.classList.add('active');
    return buttons;
}

async function duplicateManager(items) {
    const buttons = showDuplicateSelection(items);
    return new Promise((resolve) => {
        buttons.forEach((item, btn) => {

            const returnAndClose = () => {
                Modal.classList.remove('active');
                resolve(item);
                btn.removeEventListener('click', returnAndClose);
            }
            // בעת לחיצה על אחד המוצרים בכפילות
            btn.whenClick(returnAndClose);
        });
    });
}

function init() {
    UI.closeBtn.whenClick(() => {
        Modal.classList.remove('active');
    });
}

export const duplicateModal = {
    go: duplicateManager,
    init
}