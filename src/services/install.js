
import { UI } from "../UI.js";

/** @type {BeforeInstallPromptEvent | null} */
let deferredPrompt = null;

function showInstallButtons() {
    if (UI.HOME.installAppBtn) UI.HOME.installAppBtn.style.display = 'inline-flex';
    if (UI.HOME.installAppMenuBtn) UI.HOME.installAppMenuBtn.style.display = 'block';
}

/** @param {BeforeInstallPromptEvent} e */
export function showInstaller(e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButtons();
}

export async function installApp() {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    await deferredPrompt.userChoice;

    deferredPrompt = null;
    if (UI.HOME.installAppBtn) UI.HOME.installAppBtn.style.display = 'none';
    if (UI.HOME.installAppMenuBtn) UI.HOME.installAppMenuBtn.style.display = 'none';
}