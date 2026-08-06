




import { UI as primaryUI } from "../UI.js";
const Modal = primaryUI.doubleScanModal;
const UI = primaryUI.DOUBLE_SCAN;


function loadListeners() {
    // --- מודאל התראת תיקוף כפול ---
    UI.confirmDoubleScanBtn.whenClick(() => {
        // קריאה למודול ההוספה למרות האזהרה
        Modal.removeClass('active');
    });

    UI.cancelDoubleScanBtn.whenClick(() => {
        // ביטול הפעולה וחזרה לסריקה
        Modal.removeClass('active');
    });
}

function init() {
    loadListeners();
}

function doubleScan() {

}

export const doubleScanModal = {
    go: doubleScan,
    init
}