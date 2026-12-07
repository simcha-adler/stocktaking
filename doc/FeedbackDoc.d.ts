
type themeString = 'primary' | 'secondary' | 'danger' | 'warning' | 'success' | 'error' | 'info' | 'outline' | '';

type feedbackOption = {
    /** הטקסט שיוצג על הכפתור */
    text: string
    /** הערך שיוחזר בלחיצה על הכפתור */
    value: any
    /** עיצוב הכפתור */
    theme?: themeString
}

type feedbackBtn = { text: string, theme: themeString } | string

type feedbackAlert = {
    /** תוכן ההתראה */
    message?: string
    /** כותרת */
    title?: string
    /** טקסט בכפתור האישור */
    btn?: feedbackBtn
}

type feedbackDialog = {
    /** תוכן ההודעה */
    message?: string
    /** כותרת */
    title?: string
    /** תוכן להזרקה באזור המרכזי של הדיאלוג (משתנה בין סוגי הדיאלוגים) */
    dynamicHtml?: string
    /** פונקציה עם פעולות לביצוע בזמן טעינה. מיועד בעיקר להפעלת מאזינים ייחודיים לסוג ההודעה */
    onRender?: Function
    /** צורת פריסת הכפתורים. אם יש כפתור ביטול בלבד, הוא יהיה בצד שמאל */
    layout?: 'center' | 'left'
}

type feedbackConfirm = {
    /** תוכן ההודעה */
    message?: string
    /** כותרת */
    title?: string
    /** פרטי כפתור האישור */
    confirmBtn?: feedbackBtn,
    /** פרטי כפתור הביטול */
    cancelBtn?: feedbackBtn,
}

type feedbackMenu = {
    /** תוכן ההודעה */
    message?: string
    /** כותרת */
    title?: string
    /** מערך אובייקטי האפשרויות */
    buttons: feedbackOption[]
    /** פרטי כפתור הביטול */
    cancelBtn?: feedbackBtn,
}

type feedbackPrompt = {
    /** תוכן ההודעה */
    message?: string
    /** כותרת */
    title?: string
    /** קלט התחלתי */
    defaultText?: string
    /** טקסט רקע */
    placeholder?: string
    /** פרטי כפתור אישור */
    confirmBtn?: feedbackBtn
    /** פרטי כפתור ביטול */
    cancelBtn?: feedbackBtn
}

type feedbackSelector = {
    /** מערך פריטים לבחירה */
    items: { text: string, value: any }[]
    /** כותרת */
    title?: string
    /** הודעה / הסבר */
    message?: string
    /** פרטי כפתור ביטול */
    cancelBtn?: feedbackBtn
    /** האם להציג תיבת חיפוש */
    searchable?: boolean
    /** טקסט רקע לתיבת החיפוש */
    searchPlaceholder?: string
}

type feedbackForm = {
    /** כותרת */
    title?: string
    /** הודעה / הסבר */
    message?: string
    /** מערך הגדרות השדות */
    fields: feedbackField[]
    /** פרטי כפתור אישור */
    confirmBtn?: feedbackBtn
    /** פרטי כפתור ביטול */
    cancelBtn?: feedbackBtn
}

type feedbackField = {
    /** מפתח השדה (יוחזר באובייקט התוצאה) */
    name: string
    /** תווית התצוגה למשתמש */
    label: string
    /** סוג הקלט (text, number, email, date וכו'. קלט טקסט כברירת מחדל.) */
    type?: string
    /** האם השדה חובה */
    required?: boolean
    default?: any
    placeholder?: string
    min?: string | number
    max?: string | number
}

type FeedbackObject = {
    /** התראה פשוטה */
    simpleAlert: (message: string) => Promise<void>
    /** התראה מעוצבת אישית עם שליטה גבוהה על הנראות */
    alert: (data: feedbackAlert) => Promise<void>
    /** קונפירם פשוט */
    simpleConfirm: (message: string) => Promise<boolean | null>
    /** קונפירם מעוצב אישית, עם שליטה גבוהה על הנראות */
    confirm: (data: feedbackConfirm) => Promise<any | null>
    simplePrompt: (message: string) => Promise<string | null>
    /** התראה מעוצבת אישית עם שליטה גבוהה על הנראות */
    prompt: (data: feedbackPrompt) => Promise<string | null>
    /** בחירת פעולה מבין מספר אפשרויות. מחזיר את הערך (value) של הכפתור שנלחץ */
    menu: (data: feedbackMenu) => Promise<any | null>
    /** פתיחת טופס עם הגדרות השדות והחזרת אובייקט מלא בעת שליחת הטופס */
    form: (data: feedbackForm) => Promise<{ [key: string]: any } | null>
    /** בחירת פריט מבין אפשרויות רבות */
    selector: (data: feedbackSelector) => Promise<any | null>
    /** הודעות קופצות בסגנונות שונים לפי הצורך */
    toast: {
        /**
         *  הודעת אישור - ירוק
         * @param text - תוכן ההודעה
         * @param duration - השהיה עד להתפוגגות במילי שניות
        */
        success: (text: string, duration?: number) => void

        /**
         * מידע - תכלת
         * @param text - תוכן ההודעה
         * @param duration - השהיה עד להתפוגגות במילי שניות
        */
        info: (text: string, duration?: number) => void

        /**
         * הודעת שגיאה - אדום
         * @param text - תוכן ההודעה
         * @param duration - השהיה עד להתפוגגות במילי שניות
        */
        error: (text: string, duration?: number) => void

        /**
         * הודעת אזהרה - כתום
         * @param text - תוכן ההודעה
         * @param duration - השהיה עד להתפוגגות במילי שניות
        */
        warning: (text: string, duration?: number) => void
    }
}

type toast = {
    getContainer: () => HTMLElement
    show: (
        text: string,
        type: themeString,
        icon: string,
        duration: number
    ) => void
    success: (text: string, duration?: number) => void
    info: (text: string, duration?: number) => void
    error: (text: string, duration?: number) => void
    warning: (text: string, duration?: number) => void
}

type dialogManager = {
    convertBtn: (btn: feedbackBtn) => { text: string, theme: themeString }
    createDialog: (data: feedbackDialog) => Promise<any | void | null>
    alert: (data: feedbackAlert) => Promise<void>
    confirm: (data: feedbackConfirm) => Promise<boolean | null>
    prompt: (data: feedbackPrompt) => Promise<string | null>
    menu: (data: feedbackMenu) => Promise<any | null>
    form: (data: feedbackForm) => Promise<{ [key: string]: any } | null>
    selector: (data: feedbackSelector) => Promise<any | null>
}

// export declare const Feedback: FeedbackObject;