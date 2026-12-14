
class SoundManager {
    #audioCtx

    constructor() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.#audioCtx = new /** @type {typeof AudioContext} */ (Ctx)();
    }

    // פונקציית הבסיס שמייצרת את הצליל
    /**
     * @param {number} frequency
     * @param {OscillatorType} type
     * @param {number} duration
     */
    #playTone(frequency, type, duration) {
        if (!this.#audioCtx) return;

        const oscillator = this.#audioCtx.createOscillator();
        const gainNode = this.#audioCtx.createGain();

        oscillator.type = type; // סוג הגל: sine, square, sawtooth, triangle
        oscillator.frequency.setValueAtTime(frequency, this.#audioCtx.currentTime);

        // שליטה בעוצמת הקול (Fade out טבעי)
        gainNode.gain.setValueAtTime(0.5, this.#audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.#audioCtx.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(this.#audioCtx.destination);

        oscillator.start();
        oscillator.stop(this.#audioCtx.currentTime + duration);
    }

    // 1. צפצוף הצלחה (סריקה רגילה) - תדר גבוה וקצר מאוד, סטנדרט של סורקי ברקוד (כמו קופה רושמת)
    success() {
        this.#playTone(2000, 'sine', 0.08);
    }

    // 2. צפצוף שגיאה (כמות לא חוקית / ברקוד ריק) - תדר נמוך צורם (באזר) שמסמן שגיאה מובהקת
    error() {
        this.#playTone(150, 'sawtooth', 0.35);
    }

    // 3. צפצוף אזהרה (סריקה כפולה) - שני צפצופים מהירים ורכים יותר למשוך תשומת לב בלי להבהיל
    warning() {
        this.#playTone(850, 'sine', 0.1);
        setTimeout(() => this.#playTone(850, 'sine', 0.1), 120);
    }
}

// אתחול המנוע הקולי (דפדפנים דורשים לחיצה של משתמש לפני שהם מאפשרים השמעת קול)
export const Sounder = new SoundManager();
