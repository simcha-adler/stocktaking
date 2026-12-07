import { Feedback } from '@simcha-adler/feedback-ui';

/**
 * @param {item[]} items
 * @returns {Promise<item | undefined>}
 */
async function duplicateManager(items) {
    const picked = await Feedback.menu({
        title: 'ברקוד משותף לכמה מוצרים',
        message: 'בחר את המוצר הנכון:',
        buttons: items.map((item) => ({
            text: `${item.name || 'ללא שם'} · מק"ט ${item.sku}`,
            value: item,
            theme: 'primary',
        })),
        cancelBtn: { text: 'ביטול', value: null },
    });
    return picked ?? undefined;
}

export const duplicateModal = {
    go: duplicateManager,
    init() {},
};