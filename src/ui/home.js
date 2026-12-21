
import { Catalog } from "../core/catalog.js";
import { UI as primaryUI } from "../UI.js";
import { installApp } from "../services/install.js";
import { Modals } from "./modalsManager.js";
import { logger } from "../core/logger.js";
import { Settings } from "../core/settings.js";
import { Feedback } from '@simcha-adler/feedback-ui';
import { exportToExcel } from "../services/excel.js";
import { inventory } from "../core/inventory.js";
import { closeAndReset, deleteCatalogFromMenu, downloadCsv, openCountScreen, restoreBackupFromMenu, startNewCount } from "./sessionActions.js";
import { countSession } from "../core/countSession.js";
import { countPrefs } from "../core/countPrefs.js";
import { catalogStatusText } from "../core/catalogDelete.js";
const UI = primaryUI.HOME;


function loadListeners() {
    // --- ניווט בין מסכים ---
    UI.startScanBtn.whenClick(async () => {
        if (countSession.hasCountData())
            await openCountScreen();
        else
            await startNewCount();
    });

    UI.installAppBtn.whenClick(installApp);
    UI.installAppMenuBtn.whenClick(installApp);

    UI.connectBackupBtn.whenClick(() => {
        logger.setupLiveBackup();
    });

    UI.changeBackupBtn.whenClick(() => {
        logger.replaceBackup();
    });

    UI.restoreBackupBtn.whenClick(() => {
        restoreBackupFromMenu();
    });

    UI.reloadCatalogBtn.whenClick(() => {
        UI.hamburgerMenu.classList.remove('open');
        UI.csvInput.click();
    });

    UI.deleteCatalogBtn.whenClick(() => {
        deleteCatalogFromMenu();
    });

    // UI.toggleHelpBtn.whenClick(() => {
    //     UI.csvHelpText.toggleClass('active'); // לא קיים בעיצוב הנוכחי
    // });

    UI.csvInput.when('change', () => {
        const file = UI.csvInput.files && UI.csvInput.files[0];
        if (file)
            Modals.import.loadCatalog(file);
        UI.csvInput.value = '';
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
        if (exporter !== 'csv' && exporter !== 'excel') return;
        const items = inventory.getAll();
        if (!items.length) {
            await Feedback.alert({ message: 'אין מוצרים שנספרו.' });
            return;
        }
        if (exporter === 'csv')
            downloadCsv(items);
        else
            exportToExcel(items);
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

    UI.settingsBtn.whenClick(async () => {
        await Settings.open();
        updateHomeUI();
    });

    UI.startNewCountBtn.whenClick(() => {
        startNewCount();
    });

    UI.closeCountBtn.whenClick(() => {
        closeAndReset();
    });
}

function updateHomeUI() {
    const catalogStatus = $('catalogStatus');
    catalogStatus.textContent = catalogStatusText(Catalog.length(), countPrefs.alertOn());

    const startLabel = $('startScanLabel');
    if (startLabel)
        startLabel.textContent = countSession.hasCountData() ? 'המשך בספירה' : 'ספירה חדשה';
}


function init() {
    loadListeners();
}

export const homeScreen = {
    init,
    refresh: updateHomeUI
}