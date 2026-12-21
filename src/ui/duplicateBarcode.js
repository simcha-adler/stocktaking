import { Feedback } from '@simcha-adler/feedback-ui';
import { productChoiceLabel } from '../core/skuId.js';

/**
 * @param {item[]} items
 * @param {'barcode' | 'name'} [kind='barcode']
 * @returns {Promise<item | undefined>}
 */
async function duplicateManager(items, kind = 'barcode') {
    const picked = await Feedback.menu({
        title: kind === 'name' ? 'כמה מוצרים מתאימים לשם' : 'ברקוד משותף לכמה מוצרים',
        message: 'בחר את המוצר הנכון:',
        buttons: items.map((item) => ({
            text: productChoiceLabel(item),
            value: item,
            theme: 'primary',
        })),
        cancelBtn: { text: 'ביטול' },
    });
    return picked ?? undefined;
}

export const duplicateModal = {
    go: duplicateManager,
    init() {},
};