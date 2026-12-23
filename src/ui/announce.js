import { UI as primaryUI } from '../UI.js';

/**
 * כותב לקריין המוסתר. ניקוי קודם כדי שאותו משפט יוקרא שוב.
 * @param {string} message
 */
export function announce(message) {
    primaryUI.announcer.textContent = '';
    primaryUI.announcer.textContent = message;
}
