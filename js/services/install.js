
import { UI } from "../UI.js";

let deferredPrompt;

export function showInstaller(e) {
    // מונע מהדפדפן להקפיץ את הבאנר האוטומטי
    e.preventDefault();
    // שומר את האירוע כדי שנוכל להפעיל אותו בלחיצת כפתור
    deferredPrompt = e;
    // מציג את כפתור ההתקנה
    UI.HOME.installAppBtn.style.display = 'inline-block';
};

export async function installApp() {
    if (!deferredPrompt) return;

    // מפעיל את חלון ההתקנה הרשמי של מערכת ההפעלה
    deferredPrompt.prompt();

    // מחכה לראות אם המשתמש אישר או ביטל
    await deferredPrompt.userChoice;

    // מאפס את המשתנה ומעלים את הכפתור
    deferredPrompt = null;
    UI.HOME.installAppBtn.style.display = 'none';
};
