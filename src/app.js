import '../vendor/frame.css';
import '@simcha-adler/feedback-ui/style.css';
import './styles/app.css';

import { createUI } from './UI.js';
import { Modals } from './ui/modalsManager.js';
import { showInstaller } from './services/install.js';
import { Catalog } from './core/catalog.js';
import { DBManager } from './core/indexedDB.js';
import { inventory } from './core/inventory.js';
import { Settings } from './core/settings.js';
import { statistic } from './core/statistics.js';
import { actionLog } from './core/actionLog.js';
import { countSession } from './core/countSession.js';
import { countPrefs } from './core/countPrefs.js';
import { logger } from './core/logger.js';
import { Sounder } from './services/sounds.js';
import { alertDbOpenFailed, alertSaveFailed } from './core/persistAlert.js';

// הרשמת ה-Service Worker כבויה בכוונה, עד ש-build מייצר SW שמכסה את ה-bundle.
// eslint-disable-next-line no-constant-condition
if ('serviceWorker' in navigator && false) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(err => {
                console.error('ServiceWorker registration failed: ', err);
            });
    });
}

document.when('DOMContentLoaded', async () => {

    // capture: לפני ה-handler. נגיעה במסך כבר מגיעה כ-click. מקש (גם סורק) לא.
    const unlockSound = () => Sounder.unlock();
    document.addEventListener('click', unlockSound, true);
    document.addEventListener('keydown', unlockSound, true);

    createUI();

    // --- התקנת האפליקציה על המחשב עצמו --- 
    // הדפדפן יורה את האירוע הזה כשהוא מזהה שה-PWA תקין ומוכן להתקנה
    window.when('beforeinstallprompt', (e) => showInstaller(e));

    // אתחול והפעלת המאזינים בכל המודאלים
    const modalKeys = /** @type {(keyof typeof Modals)[]} */ (Object.keys(Modals));
    modalKeys.forEach(modalKey => {
        const modal = Modals[modalKey];
        if ('init' in modal && modal.init)
            modal.init();
    });

    // קריאה ראשונית בהפעלת האפליקציה:
    try {
        await DBManager.init();
        await countSession.ensureMeta();
        await Catalog.loadFromDB();
        await countPrefs.load(Catalog.length());
        await inventory.loadFromDB();
        await logger.syncBackupStatus();
        Modals.homeScreen.refresh();
        Settings.init();
        await actionLog.loadFromDB();
        statistic.init();
    } catch (err) {
        console.error(err);
        if (!DBManager.isOpen()) await alertDbOpenFailed();
        else await alertSaveFailed();
    }

})
