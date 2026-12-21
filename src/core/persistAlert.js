import { Feedback } from '@simcha-adler/feedback-ui';

/** כישלון שמירה סופי. הפעולה שלא נשמרה כבר בוטלה. */
export const SAVE_FAILED =
    'שמירת המידע נכשלה. המידע הקודם נשמר במלואו. מומלץ לרענן את הדף.';

/** המאגר לא נפתח בעלייה. אין עדיין פעולה שבוטלה. */
export const DB_OPEN_FAILED =
    'לא ניתן לפתוח את מאגר הנתונים של האפליקציה. בלי המאגר אי אפשר לשמור את הספירה. מומלץ לרענן את הדף.';

export function alertSaveFailed() {
    return Feedback.alert({ message: SAVE_FAILED });
}

export function alertDbOpenFailed() {
    return Feedback.alert({ message: DB_OPEN_FAILED });
}
