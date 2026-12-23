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
import { catalogStatusMark, catalogStatusText } from "../core/catalogDelete.js";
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
    UI.openHamburgerBtn.whenClick(() => {
        setMenuOpen(!UI.hamburgerMenu.classList.contains('open'));
    });

    UI.closeHamburgerBtn.whenClick(() => {
        closeMenu();
    });

    UI.hamburgerMenu.addEventListener('click', (e) => {
        const target = e.target;
        if (target instanceof Element && target.closest('.menu-item'))
            closeMenu();
    }, true);

    document.when('click', (e) => {
        if (!menuOpen()) return;
        const target = e.target;
        if (!(target instanceof Node)) return;
        if (UI.hamburgerMenu.contains(target) || UI.openHamburgerBtn.contains(target)) return;
        closeMenu();
    });

    document.when('keydown', (e) => {
        if (e.key === 'Escape' && UI.hamburgerMenu.classList.contains('open')) {
            e.preventDefault();
            closeMenu();
        }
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

function menuOpen() {
    return UI.hamburgerMenu.classList.contains('open');
}

/** @param {boolean} open */
function setMenuOpen(open) {
    UI.hamburgerMenu.classList.toggle('open', open);
    UI.openHamburgerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
        UI.hamburgerMenu.removeAttribute('inert');
        UI.hamburgerMenu.setAttribute('aria-hidden', 'false');
        UI.closeHamburgerBtn.focus();
    } else {
        const hadFocus = UI.hamburgerMenu.contains(document.activeElement);
        UI.hamburgerMenu.setAttribute('inert', '');
        UI.hamburgerMenu.setAttribute('aria-hidden', 'true');
        if (hadFocus) UI.openHamburgerBtn.focus();
    }
}

function closeMenu() {
    if (menuOpen()) setMenuOpen(false);
}

function showHomeHeader() {
    closeMenu();
    primaryUI.homeHeader.classList.remove('hidden');
    primaryUI.countHeader.classList.add('hidden');
}

function showCountHeader() {
    closeMenu();
    primaryUI.homeHeader.classList.add('hidden');
    primaryUI.countHeader.classList.remove('hidden');
}

function updateHomeUI() {
    const catalogStatus = $('catalogStatus');
    const text = catalogStatusText(Catalog.length(), countPrefs.alertOn());
    const mark = catalogStatus.querySelector('.catalog-status-mark');
    const line = catalogStatus.querySelector('.catalog-status-text');
    if (mark) mark.textContent = catalogStatusMark(Catalog.length());
    if (line) line.textContent = text;
    catalogStatus.setAttribute('data-tooltip', text);
    catalogStatus.setAttribute('aria-label', text);

    const startLabel = $('startScanLabel');
    if (startLabel)
        startLabel.textContent = countSession.hasCountData() ? 'המשך בספירה' : 'ספירה חדשה';
}


function init() {
    loadListeners();
}

export const homeScreen = {
    init,
    refresh: updateHomeUI,
    closeMenu,
    showHomeHeader,
    showCountHeader
}
