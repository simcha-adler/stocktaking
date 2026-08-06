
import { Catalog } from "../core/catalog.js";
import { UI as primaryUI } from "../UI.js";
import { installApp } from "../services/install.js";
import { Modals } from "./modalsManager.js";
import { logger } from "../core/logger.js";
import { renderTable } from "./counter.js";
import { Settings } from "../core/settings.js";
import { Dialog } from "../../lib/userFeedback.js";
import { exportToExcel } from "../services/excel.js";
import { inventory } from "../core/inventory.js";
import { csv } from "../services/csv.js";
const Screen = primaryUI.homeScreen;
const UI = primaryUI.HOME;


function loadListeners() {
    // --- ניווט בין מסכים ---
    UI.startScanBtn.whenClick(() => {
        primaryUI.scanScreen.addClass('active');
        Screen.removeClass('active');
        primaryUI.COUNTER.barcodeInput.focus(); // מומלץ למקד מיד את סמן הסריקה
        renderTable();
    });

    UI.installAppBtn.whenClick(installApp);

    UI.connectBackupBtn.whenClick(() => {
        logger.setupLiveBackup();
        UI.connectBackupBtn.classList.add('hidden');
    });

    // UI.toggleHelpBtn.whenClick(() => {
    //     UI.csvHelpText.toggleClass('active'); // לא קיים בעיצוב הנוכחי
    // });

    UI.csvInput.when('change', (e) => {
        const file = e.target.files[0];
        if (file)
            Modals.import.loadCatalog(file);
        e.target.value = '';
    });

    UI.exportBtn.whenClick(async () => {
        const exporter = await Dialog.confirm({
            message: 'בחר פורמט להורדה',
            title: 'ייצוא מלאי',
            buttons: [
                { text: 'קובץ csv', value: 'csv', theme: 'primary' },
                { text: 'קובץ אקסל', value: 'excel', theme: 'primary' },
                { text: 'ביטול', value: 'cancel', theme: 'secondary' }
            ]
        });
        if (exporter === 'cancel') return;
        const items = inventory.getAll();
        if (exporter === 'csv') {
            const text = csv.toExport(items)
            const blob = new Blob([text], { type: 'csv;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `ספירת מלאי-${Date.now()}.csv`;
            link.click();

            // שחרור זיכרון
            URL.revokeObjectURL(link.href);
            // כאן אמורה להיות פונקציית הורדה של הטקסט כקובץ csv
        } else if (exporter === 'excel')
            exportToExcel(items)
    });

    // בתוך loadListeners:
    UI.settingsBtn.whenClick(() => {
        Settings.fill(); // פונקציה מה-settings.js שלך
        primaryUI.settingsModal.classList.add('active');
    });
}

function updateHomeUI() {
    const isCatalogEmpty = Catalog.isEmpty(); // צריך לממש בקטלוג
    const catalogStatus = $('catalogStatus');
    const loadArea = $('loadCatalogArea');

    if (isCatalogEmpty) {
        catalogStatus.textContent = '⚠️ קטלוג לא טעון - סרוק ברקודים ללא שמות';
        loadArea.classList.remove('hidden');
    } else {
        catalogStatus.textContent = `✅ קטלוג טעון (${Catalog.count()} מוצרים)`;
        loadArea.classList.add('hidden');
    }

    // בדיקת גיבוי
    if (window.fileHandle) {
        UI.connectBackupBtn.innerHTML = '<span class="card-icon">✅</span><span class="card-title">גיבוי מחובר</span>';
        UI.connectBackupBtn.classList.add('connected');
    }
}


function init() {
    loadListeners();
}

export const homeScreen = {
    init,
    refresh: updateHomeUI
}