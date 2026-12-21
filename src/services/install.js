
import { Feedback } from '@simcha-adler/feedback-ui';
import { UI } from "../UI.js";

/** @type {BeforeInstallPromptEvent | null} */
let deferredPrompt = null;
let installed = false;

function isInstalled() {
    if (installed) return true;
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    return 'standalone' in window.navigator && window.navigator.standalone === true;
}

function showInstallButtons() {
    if (UI.HOME.installAppBtn) UI.HOME.installAppBtn.style.display = 'inline-flex';
}

/** @param {BeforeInstallPromptEvent} e */
export function showInstaller(e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButtons();
}

if (typeof window !== 'undefined') {
    window.addEventListener('appinstalled', () => {
        installed = true;
        deferredPrompt = null;
        if (UI.HOME.installAppBtn) UI.HOME.installAppBtn.style.display = 'none';
    });
}

export async function installApp() {
    if (isInstalled()) {
        Feedback.toast.info('האפליקציה כבר מותקנת.');
        return;
    }
    if (!deferredPrompt) {
        Feedback.toast.info('הדפדפן לא מציע התקנה כרגע.');
        return;
    }

    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (UI.HOME.installAppBtn) UI.HOME.installAppBtn.style.display = 'none';
    if (choice.outcome === 'accepted') installed = true;
}