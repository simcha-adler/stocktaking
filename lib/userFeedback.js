
/**
* dialogs.js - ספריה עצמאית לניהול חלונות קופצים מעוצבים
*/

/**
* @typedef {Object} DialogButton
* @property {string} text - טקסט הכפתור
* @property {any} value - הערך שיוחזר בעת לחיצה
* @property {'primary'|'secondary'|'danger'|'warning'} [theme='primary'] - עיצוב הכפתור
*/

const DialogManager = {
    /**
     * פונקציית תשתית ליצירת הדיאלוג
     */
    createDialog({ title, message, buttonsHtml, onRender }) {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'dialog-overlay';

            overlay.innerHTML = `
               <div class="dialog-box">
                   ${title ? `<h3 class="dialog-title">${title}</h3>` : ''}
                   ${message ? `<p class="dialog-message">${message}</p>` : ''}
                   <div id="dialog-dynamic-content"></div>
                   <div class="dialog-buttons">${buttonsHtml}</div>
               </div>
           `;

            document.body.appendChild(overlay);

            // מנגנון סגירה וניקוי
            const close = (value) => {
                overlay.classList.remove('active');
                setTimeout(() => {
                    overlay.remove();
                    resolve(value);
                }, 200);
            };

            if (onRender) onRender(overlay, close);

            // הפעלת אנימציית כניסה
            requestAnimationFrame(() => overlay.classList.add('active'));
        });
    },

    /**
     * הודעת אישור (Alert) פשוטה
     * @param {Object} options
     * @param {string} options.message - תוכן ההודעה
     * @param {string} [options.title="הודעה"] - כותרת
     * @param {string} [options.btnText="אישור"] - טקסט על הכפתור
     * @returns {Promise<void>}
     */
    alert({ message, title = 'הודעה', btnText = 'אישור' }) {
        const buttonsHtml = `<button class="dialog-btn dialog-btn-primary" id="dialog-btn-alert">${btnText}</button>`;
        return DialogManager.createDialog({
            title, message, buttonsHtml,
            onRender: (overlay, close) => {
                const btn = overlay.querySelector('#dialog-btn-alert');
                btn.onclick = () => close();
                btn.focus();

                overlay.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') close();
                });
            }
        });
    },

    /**
     * אישור פעולה עם אפשרויות מרובות
     * @param {Object} options
     * @param {string} options.message - תוכן ההודעה
     * @param {string} [options.title="אישור נדרש"] - כותרת
     * @param {DialogButton[]} [options.buttons] - מערך של כפתורים מותאמים
     * @returns {Promise<any>} מחזיר את הערך (value) של הכפתור שנלחץ
     */
    confirm({ message, title = 'אישור נדרש', buttons }) {
        // ברירת מחדל של כן/לא אם לא נשלחו כפתורים
        const defaultButtons = [
            { text: 'אישור', value: true, theme: 'primary' },
            { text: 'ביטול', value: false, theme: 'secondary' }
        ];

        const activeButtons = buttons?.length > 0 ? buttons : defaultButtons;

        let buttonsHtml = '';
        activeButtons.forEach((btn, index) => {
            buttonsHtml += `<button class="dialog-btn dialog-btn-${btn.theme || 'primary'}" data-index="${index}">${btn.text}</button>`;
        });

        return DialogManager.createDialog({
            title, message, buttonsHtml,
            onRender: (overlay, close) => {
                const domButtons = overlay.querySelectorAll('.dialog-btn');

                domButtons.forEach(btn => {
                    btn.onclick = () => {
                        const index = btn.getAttribute('data-index');
                        close(activeButtons[index].value);
                    };
                });

                // פוקוס על הכפתור הראשון
                if (domButtons.length > 0) domButtons[0].focus();
            }
        });
    },

    /**
     * בקשת קלט (Prompt)
     * @param {Object} options
     * @param {string} options.message - תוכן ההודעה
     * @param {string} [options.title="הזנת נתונים"] - כותרת
     * @param {string} [options.defaultText=""] - קלט התחלתי
     * @param {string} [options.placeholder="הקלד כאן..."] - טקסט רקע
     * @param {string} [options.confirmText="שמור"] - טקסט כפתור אישור
     * @param {string} [options.cancelText="ביטול"] - טקסט כפתור ביטול
     * @returns {Promise<string|null>} מחזיר מחרוזת, או null אם בוטל
     */
    prompt({
        message,
        title = 'הזנת נתונים',
        defaultText = '',
        placeholder = 'הקלד כאן...',
        confirmText = 'שמור',
        cancelText = 'ביטול'
    }) {
        const buttonsHtml = `
           <button class="dialog-btn dialog-btn-primary" id="dialog-btn-confirm">${confirmText}</button>
           <button class="dialog-btn dialog-btn-secondary" id="dialog-btn-cancel">${cancelText}</button>
       `;

        return DialogManager.createDialog({
            title, message, buttonsHtml,
            onRender: (overlay, close) => {
                const dynamicContent = overlay.querySelector('#dialog-dynamic-content');
                dynamicContent.innerHTML = `<input type="text" class="dialog-input" value="${defaultText}" placeholder="${placeholder}">`;

                const input = dynamicContent.querySelector('.dialog-input');
                const btnConfirm = overlay.querySelector('#dialog-btn-confirm');
                const btnCancel = overlay.querySelector('#dialog-btn-cancel');

                btnConfirm.onclick = () => close(input.value);
                btnCancel.onclick = () => close(null);

                // ניהול מקלדת
                input.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') close(input.value);
                    if (e.key === 'Escape') close(null);
                });

                // השהייה קטנה כדי לתת לאנימציה להסתיים לפני מיקוד
                setTimeout(() => input.focus(), 50);
            }
        });
    }
}

const ToastManager = {
    /**
     * מחזירה את הקונטיינר של הטואסטים, ואם לא קיים - יוצרת אותו
     * @returns {HTMLElement}
     */
    getContainer() {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        return container;
    },

    /**
     * הפונקציה המרכזית להצגת הודעה
     * @param {string} text - תוכן ההודעה
     * @param {'success'|'error'|'warning'|'info'} type - סוג ההודעה לעיצוב
     * @param {string} icon - אייקון
     * @param {number} duration - זמן תצוגה באלפיות שניה
     */
    show(text, type, icon, duration = 3000) {
        const container = ToastManager.getContainer();
        const toast = document.createElement('div');

        toast.className = `toast-message toast-${type}`;
        toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${text}</span>`;

        container.appendChild(toast);

        // טיימר להעלמת ההודעה
        setTimeout(() => {
            toast.classList.add('toast-exit');
            // המתנה לסיום אנימציית היציאה לפני מחיקה מה-DOM
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, duration);
    },

    /**
     * הודעת הצלחה (ירוק)
     * @param {string} text 
     * @param {number} [duration=3000] 
     */
    success(text, duration) {
        ToastManager.show(text, 'success', '✅', duration);
    },

    /**
     * הודעת שגיאה (אדום) - לשגיאות לא קריטיות
     * @param {string} text 
     * @param {number} [duration=4000] 
     */
    error(text, duration = 4000) {
        ToastManager.show(text, 'error', '❌', duration);
    },

    /**
     * הודעת אזהרה (צהוב/כתום)
     * @param {string} text 
     * @param {number} [duration=3500] 
     */
    warning(text, duration = 3500) {
        ToastManager.show(text, 'warning', '⚠️', duration);
    },

    /**
     * הודעת מידע כללית (כחול)
     * @param {string} text 
     * @param {number} [duration=3000] 
     */
    info(text, duration) {
        ToastManager.show(text, 'info', 'ℹ️', duration);
    }
}

export const Dialog = {
    alert: DialogManager.alert,
    confirm: DialogManager.confirm,
    prompt: DialogManager.prompt,
    toast: {
        success: ToastManager.success,
        info: ToastManager.info,
        error: ToastManager.error,
        warning: ToastManager.warning
    }
};
