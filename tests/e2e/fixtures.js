import { test as base, expect } from '@playwright/test';

export const test = base.extend({
    page: async ({ page }, use) => {
        await page.addInitScript(() => {
            /* eslint-disable no-undef -- הקוד הזה רץ בדפדפן */
            window.addEventListener('DOMContentLoaded', () => {
                const style = document.createElement('style');
                style.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }';
                document.head.appendChild(style);
            });
            /* eslint-enable no-undef */
        });
        await use(page);
    },
});

export { expect };
