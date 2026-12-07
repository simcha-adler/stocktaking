interface HTMLElement {

    /** מציאת אלמנט לפי id. אין צורך ב-# לפני המזהה */
    $<T extends HTMLElement>(selector: string): T;

    /** מציאת כל האלמנטים לפי סלקטור */
    $$(selector: string): NodeListOf<HTMLElement>;

    /** מציאת האלמנט הראשון לפי סלקטור */
    $1<T extends HTMLElement>(selector: string): T;

    /** הוספת קלאס */
    addClass(className: string): this;

    /** הסרת קלאס */
    removeClass(className: string): this;

    /** מתג הוספת / הסרת קלאס */
    toggleClass(className: string): this;

    /** קבלת / הוספת תכונות לאלמנט. אם התקבל ערך לעדכון - מעדכן באלמנט ומחזיר את האלמנט. אחרת, מחזיר את ערך התכונה הקיימת */
    attr(name: string, value?: string): string | this | null;

    into(parent: string | HTMLElement): this;
}

interface NodeList {

    /**הוספת קלאס על כל רשימת האלמנטים */
    addClass(className: string): this;

    /**הסרת קלאס מכל רשימת האלמנטים */
    removeClass(className: string): this;

    /**מתג הוספת / הסרת קלאס על כל רשימת האלמנטים */
    toggleClass(className: string): this;

    /** הוספת מאזין לכל אלמנט ברשימה בעת לחיצה */
    whenClick(callback: (e: Event) => void): this;

    /** הוספת מאזין כללי לכל אלמנט ברשימה */
    when(eventName: string, callback: (e: Event) => void): this;

    into(parent: string | HTMLElement): this;
}

// 3. הרחבת אירועים (Event / EventTarget)
interface EventTarget {

    /** הוספת מאזין בעת לחיצה */
    whenClick(callback: (e: Event) => void): this;

    /** הוספת מאזין כללי */
    when(eventName: string, callback: (e: Event) => void): this;
}

interface Event {
    /** מחזיר את אלמנט האב הקרוב ביותר לטארגט האירוע לפי סלקטור (e.target.closest(selector)) */
    upTo<T extends HTMLElement>(selector: string): T;
}

interface HTMLInputElement {
    /** שולח אירוע אינפוט מהאלמנט ללא אירוע אמיתי. מקבל את הערך לשליחה כפרמטר */
    sendInput(value: string): void;
}

/** מציאת אלמנט לפי id. אין צורך ב-# לפני המזהה */
declare function $<T extends HTMLElement>(selector: string): T;

/** מציאת כל האלמנטים לפי סלקטור */
declare function $$(selector: string): NodeListOf<HTMLElement>;

/** מציאת האלמנט הראשון לפי סלקטור */
declare function $1<T extends HTMLElement>(selector: string): T;