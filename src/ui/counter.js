
import { Settings } from "../core/settings.js";
import { actions } from "../core/actions.js";
import { UI as primaryUI } from "../UI.js";
import { Catalog } from "../core/catalog.js";
import { lasters } from "../core/lasters.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { Sounder } from "../services/sounds.js";
const Modal = primaryUI.scanScreen;
const UI = primaryUI.COUNTER;

let sku;

function loadListeners() {
    UI.openEditBtn.whenClick(() => {
        addInventory(true)
    });

    UI.endScanBtn.whenClick(() => {
        Modal.removeClass('active');
        primaryUI.homeScreen.addClass('active');
    });


    // פעולות קלט בשדות

    UI.barcodeInput.when('keydown', async (e) => {
        if (e.key === 'Enter') {
            const barcode = e.target.value.trim();
            if (!barcode) return;

            const item = await actions.getItem(barcode);
            if (!item) return;

            if (Settings.get('ratsif') === true) {
                add1ToInventory(item);
                itemUpdated(item, false)
            } else {
                itemUpdated(item)
            }
        }
    });

    UI.nameInput.when('keydown', async (e) => {
        if (e.key === 'Enter') {
            const name = e.target.value.trim();
            const item = await actions.getItemByName(name);
            if (item)
                itemUpdated(item);
        }
    });

    UI.nameInput.when('input', (e) => {
        // כאן אמור להיפתח תפריט השלמה אוטומטית
    });


    // ביצוע ההוספה למלאי

    UI.qtyInput.when('keydown', (e) => {
        if (e.key === 'Enter')
            addInventory();
    });

    UI.addBtn.whenClick(() => {
        addInventory();
    });
}

async function add1ToInventory(item) {
    // במצב תיקוף - מוסיפים 1 מיד
    await actions.counterUpdated({ item });
    renderTable(item.sku);
    resetMainInputs();
}

// --- לוגיקה ראשית: הוספה מצטברת ---
async function addInventory(overwrite = false) {
    const qty = parseInt(UI.qtyInput.value, 10);

    if (!sku) return UI.barcodeInput.focus();
    if (isNaN(qty)) return UI.qtyInput.focus();

    if (qty <= 0) {
        const updateMinus = await Feedback.confirm({
            message: "כמות שלילית! לאשר?",
            buttons: [
                { text: 'כן. תאשר.', value: true, theme: 'primary' },
                { text: 'לא. זו טעות.', value: false, theme: 'secondary' }
            ]
        });
        if (!updateMinus) return cancelCounting();
    }

    const item = Catalog.get(sku);

    // במקרה של דריסה, וודא שאכן זו כוונת הלקוח
    if (overwrite && !await Feedback.confirm({
        message: 'פעולה זו תדרוס את הכמות הקיימת במקום להוסיף עליה!',
        title: 'זהירות',
        buttons: [
            { text: 'דרוס כמות קודמת', value: true, theme: 'danger' },
            { text: 'ביטול', value: false, theme: 'secondary' }
        ]
    })) return cancelCounting();

    // הוספה לקיים או יצירה מחדש
    await actions.counterUpdated({ item, qty, overwrite });

    renderTable(item.sku);
    resetMainInputs();
}

function resetMainInputs() {
    UI.barcodeInput.value = '';
    UI.nameInput.value = '';
    UI.qtyInput.value = '1';
    sku = null;
    UI.barcodeInput.focus();
}

function itemUpdated(item, nextToQty = true) {
    if (!item) return;
    sku = item.sku;
    UI.barcodeInput.value = item.barcode || '';
    UI.nameInput.value = item.name || '';
    UI.qtyInput.value = '1';
    if (nextToQty) {
        UI.qtyInput.focus();
        UI.qtyInput.select();
    }
}

function cancelCounting() {
    Sounder.warning();
    resetMainInputs();
}

export function renderTable(highlightSku = null) {
    UI.inventoryBody.innerHTML = '';
    for (const sku of lasters.get()) {
        const item = Catalog.get(sku);
        const row = document.createElement('tr');
        if (item.sku === highlightSku) row.classList.add('highlight-row');

        row.innerHTML = `<td><strong>${item.barcode}</strong></td><td>${item.name || 'ללא שם'}</td><td>${item.qty}</td>`;
        UI.inventoryBody.insertBefore(row, UI.inventoryBody.firstChild);
    }
}


function init() {
    loadListeners();
}

function addItem() {

}

export const counterScreen = {
    go: addItem,
    init
}