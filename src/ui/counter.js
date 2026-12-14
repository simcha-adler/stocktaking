
import { Settings } from "../core/settings.js";
import { actions } from "../core/actions.js";
import { UI as primaryUI } from "../UI.js";
import { Catalog } from "../core/catalog.js";
import { actionLog } from "../core/actionLog.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { Sounder } from "../services/sounds.js";
import { closeAndReset } from "./sessionActions.js";
import { Modals } from "./modalsManager.js";
const Modal = primaryUI.scanScreen;
const UI = primaryUI.COUNTER;

/** @type {string | number | null} */
let sku = null;

function loadListeners() {
    UI.openEditBtn.whenClick(() => {
        addInventory(true)
    });

    UI.endScanBtn.whenClick(() => {
        Modal.removeClass('active');
        primaryUI.homeScreen.addClass('active');
        Modals.homeScreen.refresh();
    });


    // פעולות קלט בשדות

    UI.barcodeInput.when('keydown', async (e) => {
        if (e.key === 'Enter') {
            const barcode = UI.barcodeInput.value.trim();
            if (!barcode) return;

            const item = await actions.getItem(barcode);
            if (!item) return;

            if (Settings.get('continuousMode') === true) {
                add1ToInventory(item);
                itemUpdated(item, false)
            } else {
                itemUpdated(item)
            }
        }
    });

    UI.nameInput.when('keydown', async (e) => {
        if (e.key === 'Enter') {
            const name = UI.nameInput.value.trim();
            const item = await actions.getItemByName(name);
            if (item)
                itemUpdated(item);
        }
    });

    UI.nameInput.when('input', () => {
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

    UI.undoBtn.whenClick(() => {
        undoLast();
    });

    UI.closeCountBtn.whenClick(() => {
        closeAndReset();
    });

    document.when('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== 'z') return;
        if (!Modal.classList.contains('active')) return;
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        undoLast();
    });
}

/** @param {item} item */
async function add1ToInventory(item) {
    const entry = await actions.counterUpdated({ item });
    if (!entry) return;
    renderTable(entry.ts);
    resetMainInputs();
}

async function undoLast() {
    await actions.undoLast();
    renderTable();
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
            confirmBtn: { text: 'כן. תאשר.', theme: 'primary' },
            cancelBtn: { text: 'לא. זו טעות.', theme: 'secondary' },
        });
        if (!updateMinus) return cancelCounting();
    }

    const item = Catalog.get(sku);

    // במקרה של דריסה, וודא שאכן זו כוונת הלקוח
    if (overwrite && !await Feedback.confirm({
        message: 'פעולה זו תדרוס את הכמות הקיימת במקום להוסיף עליה!',
        title: 'זהירות',
        confirmBtn: { text: 'דרוס כמות קודמת', theme: 'danger' },
        cancelBtn: { text: 'ביטול', theme: 'secondary' },
    })) return cancelCounting();

    // הוספה לקיים או יצירה מחדש
    const entry = await actions.counterUpdated({ item, qty, overwrite });
    if (!entry) return resetMainInputs();

    renderTable(entry.ts);
    resetMainInputs();
}

export function resetCountingForm() {
    resetMainInputs();
}

function resetMainInputs() {
    UI.barcodeInput.value = '';
    UI.nameInput.value = '';
    UI.qtyInput.value = '1';
    sku = null;
    UI.barcodeInput.focus();
}

/** @param {item | null | undefined | void} item */
function itemUpdated(item, nextToQty = true) {
    if (!item) return;
    sku = item.sku ?? null;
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

/** @param {number | null} highlightTs חותמת הזמן של הפעולה להדגשה */
export function renderTable(highlightTs = null) {
    UI.inventoryBody.replaceChildren();
    for (const entry of actionLog.get()) {
        const item = Catalog.get(entry.sku);
        const row = document.createElement('tr');
        if (entry.ts === highlightTs) row.classList.add('highlight-row');

        const barcodeCell = document.createElement('td');
        const barcode = document.createElement('strong');
        barcode.textContent = item?.barcode || '';
        barcodeCell.appendChild(barcode);

        const nameCell = document.createElement('td');
        nameCell.textContent = item?.name || 'ללא שם';

        const qtyCell = document.createElement('td');
        qtyCell.textContent = String(entry.newQty);

        row.append(barcodeCell, nameCell, qtyCell);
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