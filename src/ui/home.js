
import { Catalog } from "../core/catalog.js";
import { UI as primaryUI } from "../UI.js";
import { installApp } from "../services/install.js";
import { Modals } from "./modalsManager.js";
import { logger } from "../core/logger.js";
import { renderTable } from "./counter.js";
import { Settings } from "../core/settings.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { exportToExcel } from "../services/excel.js";
import { inventory } from "../core/inventory.js";
import { csv } from "../services/csv.js";
const Screen = primaryUI.homeScreen;
const UI = primaryUI.HOME;


function loadListeners() {
    // --- ניווט בין מסכים ---
    UI.startScanBtn.whenClick(async () => {
        primaryUI.scanScreen.addClass('active');
        Screen.removeClass('active');
        await logger.reconnectBackup();
        primaryUI.COUNTER.barcodeInput.focus(); // מומלץ למקד מיד את סמן הסריקה
        renderTable();
    });

    UI.installAppBtn.whenClick(installApp);
    UI.installAppMenuBtn.whenClick(installApp);

    UI.connectBackupBtn.whenClick(async () => {
        await logger.setupLiveBackup();
        updateHomeUI();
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
        const exporter = await Feedback.menu({
            message: 'בחר פורמט להורדה',
            title: 'ייצוא מלאי',
            buttons: [
                { text: 'קובץ csv', value: 'csv', theme: 'primary' },
                { text: 'קובץ אקסל', value: 'excel', theme: 'primary' },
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
    // --- שליטה בתפריט ההמבורגר ---
    // פתיחה
    UI.openHamburgerBtn.addEventListener('click', () => {
        UI.hamburgerMenu.classList.add('open');
    });

    // סגירה
    UI.closeHamburgerBtn.whenClick(() => {
        UI.hamburgerMenu.classList.remove('open');
    });

    UI.settingsBtn.whenClick(() => {
        Settings.open(); // פונקציה מה-settings.js שלך
    });
}

async function updateHomeUI() {
    const isCatalogEmpty = Catalog.isEmpty();
    const catalogStatus = $('catalogStatus');

    if (isCatalogEmpty) {
        catalogStatus.textContent = '⚠️ קטלוג לא טעון - סרוק ברקודים ללא שמות';
    } else {
        catalogStatus.textContent = `✅ קטלוג טעון (${Catalog.length()} מוצרים)`;
    }

    if (await logger.hasBackup()) {
        UI.connectBackupBtn.innerHTML = '<span class="card-icon">✅</span><span class="card-title">גיבוי מחובר</span>';
        UI.connectBackupBtn.classList.add('hidden');
    }
}


function init() {
    loadListeners();
}

export const homeScreen = {
    init,
    refresh: updateHomeUI
}