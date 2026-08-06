
import { createUI } from './UI.js';
import { services } from './services/servicesManager.js';
import { EventBus } from './core/eventBus.js';
import { Modals } from './ui/modalsManager.js';
import { showInstaller } from './services/install.js';
import { Catalog } from './core/catalog.js';
import { DBManager } from './core/indexedDB.js';
import { inventory } from './core/inventory.js';
import { Settings } from './core/settings.js';
import { statistic } from './core/statistics.js';

// 1. אתחול מודולים
const sounder = services.Sounder;

// 2. חיבור אירועים גלובליים
EventBus.on('inventory-updated', () => {
    sounder.success();
    // כאן אפשר להוסיף קריאה לשמירה במסד הנתונים:
    // db.saveAll(inventory.getAll());
});


// בדיקה האם הדפדפן תומך ב-Service Workers
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('../sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(err => {
                console.error('ServiceWorker registration failed: ', err);
            });
    });
}

document.addEventListener('DOMContentLoaded', async () => {


    createUI();

    /*==========================================================
    הצמדת מאזינים (Listeners)
    ============================================================*/

    // --- התקנת האפליקציה על המחשב עצמו --- 
    // הדפדפן יורה את האירוע הזה כשהוא מזהה שה-PWA תקין ומוכן להתקנה
    window.when('beforeinstallprompt', (e) => showInstaller(e));

    // אתחול והפעלת המאזינים בכל המודאלים
    Object.keys(Modals).forEach(modalKey => {
        if ('init' in Modals[modalKey])
            Modals[modalKey].init()
    });

    // קריאה ראשונית בהפעלת האפליקציה:
    await DBManager.init();
    await Catalog.loadFromDB();
    await inventory.loadFromDB();
    Modals.homeScreen.refresh();
    Settings.init();
    statistic.init();

})
