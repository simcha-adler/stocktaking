
let inventory = {};

// אלמנטים מסך ראשי
const barcodeInput = $('barcodeInput');
const qtyInput = $('qtyInput');
const addBtn = $('addBtn');
const inventoryBody = $('inventoryBody');

// אלמנטים פופאפ
const editModal = $('editModal');
const openEditBtn = $('openEditBtn');
const closeModalBtn = $('closeModalBtn');
const modalBarcode = $('modalBarcode');
const modalQty = $('modalQty');
const modalSaveBtn = $('modalSaveBtn');
const editWarning = $('editWarning');
const saveToFile = $('saveToFile');
const exportBtn = $('exportBtn');

// --- לוגיקה ראשית: הוספה מצטברת ---
function processItem() {
    const barcode = barcodeInput.value.trim();
    const qty = parseInt(qtyInput.value, 10);

    if (!barcode) return barcodeInput.focus();
    if (isNaN(qty) || qty <= 0) return alert("כמות לא חוקית");

    // הוספה לקיים או יצירה מחדש
    inventory[barcode] = (inventory[barcode] || 0) + qty;

    renderTable(barcode);
    resetMainInputs();
}

function resetMainInputs() {
    barcodeInput.value = '';
    qtyInput.value = '1';
    barcodeInput.focus();
}

function renderTable(highlightBarcode = null) {
    inventoryBody.innerHTML = '';
    for (const [barcode, qty] of Object.entries(inventory)) {
        const row = document.createElement('tr');
        if (barcode === highlightBarcode) row.classList.add('highlight-row');

        row.innerHTML = `<td><strong>${barcode}</strong></td><td>${qty}</td>`;
        inventoryBody.insertBefore(row, inventoryBody.firstChild);
    }
}

// --- לוגיקת פופאפ עריכה: דריסה ---
openEditBtn.whenClick(() => {
    editModal.classList.add('active');
    modalBarcode.value = '';
    modalQty.value = '';
    editWarning.classList.remove('active');
    modalBarcode.focus();
});

closeModalBtn.whenClick(() => {
    editModal.classList.remove('active');
    resetMainInputs();
});

// חיפוש חי בהקלדת ברקוד בפופאפ
modalBarcode.when('input', () => {
    const barcode = modalBarcode.value.trim();
    if (inventory[barcode] !== undefined) {
        // המוצר קיים במלאי - מציגים כמות קיימת ואזהרה
        modalQty.value = inventory[barcode];
        editWarning.classList.add('active');
    } else {
        // מוצר חדש או לא קיים
        modalQty.value = '';
        editWarning.classList.remove('active');
    }
});

// שמירה מהפופאפ
modalSaveBtn.whenClick(() => {
    const barcode = modalBarcode.value.trim();
    const newQty = parseInt(modalQty.value, 10);

    if (!barcode) return modalBarcode.focus();
    if (isNaN(newQty) || newQty < 0) return alert("הזן כמות חוקית (0 ומעלה)");

    // דריסה של הערך הקיים במקום הוספה
    inventory[barcode] = newQty;

    renderTable(barcode);
    editModal.classList.remove('active');
    resetMainInputs();
});

// --- ניווט במקלדת ---

// מסך ראשי
barcodeInput.when('keydown', (e) => {
    if (e.key === 'Enter' && barcodeInput.value.trim() !== '') {
        qtyInput.focus();
        qtyInput.select();
    }
});
qtyInput.when('keydown', (e) => {
    if (e.key === 'Enter') processItem();
});
addBtn.whenClick(processItem);

// פופאפ ניווט
modalBarcode.when('keydown', (e) => {
    if (e.key === 'Enter' && modalBarcode.value.trim() !== '') {
        modalQty.focus();
        modalQty.select();
    }
});
modalQty.when('keydown', (e) => {
    if (e.key === 'Enter') modalSaveBtn.click();
});

// סגירת פופאפ עם ESC
window.when('keydown', (e) => {
    if (e.key === 'Escape' && editModal.classList.contains('active')) {
        closeModalBtn.click();
    }
});

// עדכון החלק הקיים בקוד שאחראי על הקלדת הברקוד בפופאפ
modalBarcode.when('input', () => {
    const barcode = modalBarcode.value.trim();

    // משיכת שם המוצר מהקטלוג (אם לא קיים, נציג טקסט חלופי)
    if (catalog[barcode]) {
        modalName.value = catalog[barcode];
    } else {
        modalName.value = "מוצר לא מוכר";
    }

    if (inventory[barcode] !== undefined) {
        modalQty.value = inventory[barcode];
        editWarning.classList.add('active');
    } else {
        modalQty.value = '';
        editWarning.classList.remove('active');
    }
});

saveToFile.whenClick(() => writeToBackup(inventory));

window.onload = () => barcodeInput.focus();

