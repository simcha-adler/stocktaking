
import { Settings } from "../core/settings.js";
import { classifyQtyInput, packTotal } from "../core/countMath.js";
import { actions, EMPTY_ITEM_FORM } from "../core/actions.js";
import { UI as primaryUI } from "../UI.js";
import { Catalog } from "../core/catalog.js";
import { actionLog } from "../core/actionLog.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { Sounder } from "../services/sounds.js";
import { Modals } from "./modalsManager.js";
import { barcodeForDisplay, productChoiceLabel } from "../core/skuId.js";
import { announce } from "./announce.js";
const Modal = primaryUI.scanScreen;
const UI = primaryUI.COUNTER;

/** @type {string | number | null} */
let sku = null;

/** @type {item[]} */
let suggestItems = [];
let suggestIndex = -1;

function loadListeners() {
    UI.openEditBtn.whenClick(() => {
        addInventory(true)
    });

    UI.endScanBtn.whenClick(() => {
        Modal.removeClass('active');
        primaryUI.homeScreen.addClass('active');
        Modals.homeScreen.showHomeHeader();
        Modals.homeScreen.refresh();
    });


    // פעולות קלט בשדות

    UI.barcodeInput.when('input', () => {
        forgetSelection('barcode');
    });

    UI.barcodeInput.when('keydown', async (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const barcode = UI.barcodeInput.value.trim();
            if (!barcode) return;

            const item = await actions.getItem(barcode);
            if (item === EMPTY_ITEM_FORM) {
                showEmptyItemHint();
                UI.barcodeInput.focus();
                return;
            }
            if (!item) {
                UI.barcodeInput.focus();
                return;
            }

            if (Settings.get('continuousMode') === true) {
                add1ToInventory(item);
                itemUpdated(item, false, barcode)
            } else {
                itemUpdated(item, true, barcode)
            }
        }
    });

    UI.nameInput.when('keydown', async (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!suggestItems.length) return;
            e.preventDefault();
            const delta = e.key === 'ArrowDown' ? 1 : -1;
            suggestIndex = (suggestIndex + delta + suggestItems.length) % suggestItems.length;
            paintSuggest();
            return;
        }
        if (e.key === 'Escape') {
            hideSuggest();
            return;
        }
        if (e.key === 'Enter') {
            if (suggestItems.length && suggestIndex >= 0) {
                e.preventDefault();
                itemUpdated(suggestItems[suggestIndex]);
                return;
            }
            await searchNameFromField();
        }
    });

    UI.searchNameBtn.whenClick(() => {
        searchNameFromField();
    });

    UI.scanBarcodeBtn.whenClick(() => {
        hideQtyCalc();
        UI.barcodeScanSheet.classList.remove('hidden');
    });

    UI.closeBarcodeScanBtn.whenClick(() => {
        closeBarcodeScan();
    });

    UI.barcodeScanSheet.whenClick((e) => {
        if (e.target === UI.barcodeScanSheet) closeBarcodeScan();
    });

    UI.openQtyCalcBtn.whenClick(() => {
        openQtyCalc();
    });

    UI.calcCancelBtn.whenClick(() => {
        closeQtyCalc();
    });

    UI.qtyCalcSheet.whenClick((e) => {
        if (e.target === UI.qtyCalcSheet) closeQtyCalc();
    });

    UI.calcConfirmBtn.whenClick(() => {
        confirmQtyCalc();
    });

    UI.calcModeUnits.whenClick(() => {
        setCalcMode('units');
    });

    UI.calcModePacks.whenClick(() => {
        setCalcMode('packs');
    });

    UI.calcBackspace.whenClick(() => {
        backspaceCalc();
    });

    UI.qtyCalcSheet.querySelectorAll('[data-digit]').forEach((node) => {
        if (!(node instanceof HTMLButtonElement)) return;
        const digit = node.dataset.digit;
        if (digit == null || !/^\d$/.test(digit)) return;
        node.whenClick(() => {
            pushDigit(digit);
        });
    });

    UI.qtyCalcSheet.querySelectorAll('[data-pack]').forEach((node) => {
        if (!(node instanceof HTMLButtonElement)) return;
        const field = node.dataset.pack;
        if (field !== 'per' && field !== 'packs' && field !== 'loose') return;
        node.whenClick(() => {
            packField = field;
            UI.calcPackHint.classList.add('hidden');
            paintCalc();
        });
    });

    UI.nameInput.when('input', () => {
        forgetSelection('name');
        const name = UI.nameInput.value.trim();
        if (name.length < 3) {
            hideSuggest();
            hideNameEmptyHint();
            return;
        }
        const matches = Catalog.searchByName(name);
        showSuggest(matches);
        if (matches.length) hideNameEmptyHint();
        else showNameEmptyHint();
    });

    UI.nameInput.when('blur', () => {
        hideSuggest();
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

    UI.redoBtn.whenClick(() => {
        redoLast();
    });

    document.when('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        const key = String(e.key).toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        if (!Modal.classList.contains('active')) return;
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        if (key === 'y') redoLast();
        else undoLast();
    });

    document.when('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!UI.qtyCalcSheet.classList.contains('hidden')) {
            e.preventDefault();
            closeQtyCalc();
            return;
        }
        if (!UI.barcodeScanSheet.classList.contains('hidden')) {
            e.preventDefault();
            closeBarcodeScan();
        }
    });
}

/** @type {'units' | 'packs'} */
let calcMode = 'units';
let unitsText = '';
let unitsReplace = false;
/** @type {{ per: string, packs: string, loose: string }} */
let packText = { per: '', packs: '', loose: '' };
/** @type {'per' | 'packs' | 'loose'} */
let packField = 'per';

/** חיפוש לפי הטקסט בשדה השם. לא בוחר שורה מסומנת ברשימת ההשלמה. */
async function searchNameFromField() {
    const name = UI.nameInput.value.trim();
    if (!name) {
        UI.nameInput.focus();
        return;
    }
    const item = await actions.getItemByName(name);
    hideSuggest();
    if (item && item !== EMPTY_ITEM_FORM)
        itemUpdated(item);
    else
        UI.nameInput.focus();
}

function closeBarcodeScan() {
    UI.barcodeScanSheet.classList.add('hidden');
    UI.barcodeInput.focus();
}

function hideQtyCalc() {
    UI.qtyCalcSheet.classList.add('hidden');
}

function closeQtyCalc() {
    hideQtyCalc();
    UI.qtyInput.focus();
}

function openQtyCalc() {
    UI.barcodeScanSheet.classList.add('hidden');
    const current = UI.qtyInput.value.trim();
    unitsText = /^(?:0|[1-9]\d{0,5})$/.test(current) ? current : '';
    unitsReplace = unitsText !== '';
    packText = { per: '', packs: '', loose: '' };
    packField = 'per';
    calcMode = 'units';
    UI.calcPackHint.classList.add('hidden');
    paintCalc();
    UI.qtyCalcSheet.classList.remove('hidden');
}

/** @param {'units' | 'packs'} mode */
function setCalcMode(mode) {
    calcMode = mode;
    UI.calcPackHint.classList.add('hidden');
    paintCalc();
}

/** @param {string} digit */
function pushDigit(digit) {
    UI.calcPackHint.classList.add('hidden');
    if (calcMode === 'units') {
        if (unitsReplace || unitsText === '' || unitsText === '0') unitsText = digit;
        else if (unitsText.length < 6) unitsText += digit;
        unitsReplace = false;
    } else {
        const current = packText[packField];
        if (current === '' || current === '0') packText[packField] = digit;
        else if (current.length < 6) packText[packField] += digit;
    }
    paintCalc();
}

function backspaceCalc() {
    UI.calcPackHint.classList.add('hidden');
    if (calcMode === 'units') {
        if (unitsReplace) {
            unitsText = '';
            unitsReplace = false;
        } else {
            unitsText = unitsText.slice(0, -1);
        }
    } else {
        packText[packField] = packText[packField].slice(0, -1);
    }
    paintCalc();
}

/** @param {string} text */
function packNumber(text) {
    if (text === '') return 0;
    const value = parseInt(text, 10);
    return Number.isNaN(value) ? 0 : value;
}

function confirmQtyCalc() {
    if (calcMode === 'units') {
        if (unitsText === '') return;
        UI.qtyInput.value = String(parseInt(unitsText, 10));
    } else {
        const per = packNumber(packText.per);
        const packs = packNumber(packText.packs);
        const loose = packNumber(packText.loose);
        if (packs > 0 && per === 0) {
            UI.calcPackHint.classList.remove('hidden');
            announce(UI.calcPackHint.textContent || '');
            return;
        }
        UI.qtyInput.value = String(packTotal(per, packs, loose));
    }
    hideQtyCalc();
    UI.qtyInput.focus();
    UI.qtyInput.select();
}

function paintCalc() {
    const units = calcMode === 'units';
    UI.calcModeUnits.classList.toggle('is-active', units);
    UI.calcModePacks.classList.toggle('is-active', !units);
    UI.calcModeUnits.setAttribute('aria-pressed', units ? 'true' : 'false');
    UI.calcModePacks.setAttribute('aria-pressed', units ? 'false' : 'true');
    UI.calcUnitsDisplay.textContent = unitsText;
    UI.calcUnitsDisplay.classList.toggle('hidden', !units);
    UI.calcPackPane.classList.toggle('hidden', units);
    UI.calcPer.textContent = packText.per === '' ? '0' : packText.per;
    UI.calcPacks.textContent = packText.packs === '' ? '0' : packText.packs;
    UI.calcLoose.textContent = packText.loose === '' ? '0' : packText.loose;
    UI.calcTotal.textContent = String(packTotal(
        packNumber(packText.per),
        packNumber(packText.packs),
        packNumber(packText.loose),
    ));
    UI.qtyCalcSheet.querySelectorAll('[data-pack]').forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        node.classList.toggle('is-active', node.dataset.pack === packField);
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

async function redoLast() {
    await actions.redoLast();
    renderTable();
    resetMainInputs();
}

/**
 * «הוסף» ו«עדכון ידני»: מוצר בזיכרון, אחרת כמו Enter על הברקוד, אחרת כמו Enter על השם.
 * @returns {Promise<item | null>}
 */
async function itemForAdd() {
    const typedBarcode = UI.barcodeInput.value.trim();
    const typedName = UI.nameInput.value.trim();
    const selected = sku != null ? Catalog.get(sku) : undefined;

    if (selected) return selected;

    /** @type {item | null | undefined | void | typeof EMPTY_ITEM_FORM} */
    let item;
    if (typedBarcode)
        item = await actions.getItem(typedBarcode);
    else if (typedName)
        item = await actions.getItemByName(typedName);
    else
        return null;

    if (item === EMPTY_ITEM_FORM) {
        showEmptyItemHint();
        UI.barcodeInput.focus();
        return null;
    }
    if (!item || item.sku == null) return null;
    fillSelectedProduct(item, typedBarcode);
    return item;
}

// --- לוגיקה ראשית: הוספה מצטברת ---
async function addInventory(overwrite = false) {
    const qty = parseInt(UI.qtyInput.value, 10);
    if (isNaN(qty)) return UI.qtyInput.focus();

    // לפני זיהוי: אפס בהוספה לא יוצר מוצר ולא נכתב לגיבוי
    if (classifyQtyInput(qty, overwrite) === 'ignore') return UI.qtyInput.focus();

    const item = await itemForAdd();
    if (!item) {
        const typedBarcode = UI.barcodeInput.value.trim();
        const typedName = UI.nameInput.value.trim();
        if (!typedBarcode && !typedName) {
            showMissingProduct();
            UI.barcodeInput.focus();
        } else if (!typedBarcode)
            UI.nameInput.focus();
        else
            UI.barcodeInput.focus();
        return;
    }
    hideMissingProduct();

    if (classifyQtyInput(qty, overwrite) === 'confirm-negative') {
        const updateMinus = await Feedback.confirm({
            message: "כמות שלילית! לאשר?",
            confirmBtn: { text: 'כן. תאשר.', theme: 'primary' },
            cancelBtn: { text: 'לא. זו טעות.', theme: 'secondary' },
        });
        if (!updateMinus) return cancelCounting();
    }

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
    hideSuggest();
    hideMissingProduct();
    hideEmptyItemHint();
    hideNameEmptyHint();
    UI.barcodeInput.focus();
}

/**
 * הקלדה בשדה אחד מבטלת את הבחירה ומוחקת את השדה השני.
 * מילוי תוכנה של השדות לא עובר כאן.
 * @param {'barcode' | 'name'} keep
 */
function forgetSelection(keep) {
    sku = null;
    if (keep !== 'barcode') UI.barcodeInput.value = '';
    if (keep !== 'name') UI.nameInput.value = '';
    hideSuggest();
    hideMissingProduct();
    hideEmptyItemHint();
    hideNameEmptyHint();
}

function showMissingProduct() {
    UI.missingProductHint.classList.remove('hidden');
    announce(UI.missingProductHint.textContent || '');
}

function hideMissingProduct() {
    UI.missingProductHint.classList.add('hidden');
}

function showEmptyItemHint() {
    UI.emptyItemHint.classList.remove('hidden');
    announce(UI.emptyItemHint.textContent || '');
}

function hideEmptyItemHint() {
    UI.emptyItemHint.classList.add('hidden');
}

function showNameEmptyHint() {
    UI.nameEmptyHint.classList.remove('hidden');
    announce(UI.nameEmptyHint.textContent || '');
}

function hideNameEmptyHint() {
    UI.nameEmptyHint.classList.add('hidden');
}

/**
 * ממלא את שדות המוצר שנבחר. כל בחירה עוברת כאן.
 * @param {item} item
 * @param {string} [barcodeShown] הברקוד ששימש לזיהוי, אם היה
 */
function fillSelectedProduct(item, barcodeShown) {
    sku = item.sku ?? null;
    const typed = barcodeShown == null ? '' : barcodeShown.trim();
    UI.barcodeInput.value = typed || barcodeForDisplay(item);
    UI.nameInput.value = item.name || '';
    hideSuggest();
    hideMissingProduct();
    hideEmptyItemHint();
    hideNameEmptyHint();
}

/**
 * @param {item | null | undefined | void} item
 * @param {boolean} [nextToQty]
 * @param {string} [barcodeShown]
 */
function itemUpdated(item, nextToQty = true, barcodeShown) {
    if (!item) return;
    fillSelectedProduct(item, barcodeShown);
    UI.qtyInput.value = '1';
    if (nextToQty) {
        UI.qtyInput.focus();
        UI.qtyInput.select();
    }
}

/** @param {item[]} items */
function showSuggest(items) {
    suggestItems = items;
    suggestIndex = items.length ? 0 : -1;
    paintSuggest();
}

function hideSuggest() {
    suggestItems = [];
    suggestIndex = -1;
    UI.nameSuggest.replaceChildren();
    UI.nameSuggest.classList.add('hidden');
}

function paintSuggest() {
    UI.nameSuggest.replaceChildren();
    if (!suggestItems.length) {
        UI.nameSuggest.classList.add('hidden');
        return;
    }
    suggestItems.forEach((item, index) => {
        const row = document.createElement('li');
        row.setAttribute('role', 'option');
        row.textContent = productChoiceLabel(item);
        if (index === suggestIndex) row.classList.add('active');
        row.addEventListener('mousedown', (event) => {
            event.preventDefault();
            itemUpdated(item);
        });
        UI.nameSuggest.appendChild(row);
    });
    UI.nameSuggest.classList.remove('hidden');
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