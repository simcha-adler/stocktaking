# סופר מלאי — מפת המערכת לסוכנים

מסמך זה מתאר את **המצב הקיים בפועל** של הקוד (נכון ל-12/2026, כולל שינויים שטרם נעשה להם commit).
הוא נועד לכך שסוכן יבין את האפליקציה מקריאה של קובץ זה בלבד. התכנון לעתיד נמצא ב-`PLAN.md`.

---

## 1. מה האפליקציה עושה

כלי **ספירת מלאי** לעסק קטן (חנות / מחסן), שרץ בדפדפן כ-PWA ועובד מקומית בלבד, בלי שרת ובלי ענן.

זרימת העבודה העסקית:
1. בעל העסק מייצא מקופת המכירות שלו רשימת מוצרים לקובץ CSV.
2. טוען את הקובץ לאפליקציה ומשייך עמודות (מק"ט, ברקוד, שם) באשף מיפוי. זה ה**קטלוג**.
3. נכנס למסך ספירה וסורק ברקודים (סורק USB שמתנהג כמקלדת ושולח Enter בסוף), או מקליד ברקוד / שם.
4. לכל פריט מזינים כמות שמתווספת לכמות שכבר נספרה. אפשר גם "עדכון ידני" שדורס את הכמות הקיימת.
5. ברקוד שלא קיים בקטלוג פותח טופס יצירת מוצר חדש.
6. כל פעולה נכתבת (אם הוגדר) לקובץ גיבוי CSV חי על המחשב.
7. בסוף מייצאים את הפריטים שנספרו ל-CSV או ל-XLSX, ומייבאים חזרה למערכת הקופה.

הבידול השיווקי שנבחר עד כה: עובד אופליין, בלי מנוי, בלי ענן, משלים כל מערכת קופה קיימת ולא מחליף אותה.

---

## 2. הרצה וסביבה

- **Vite** (שלב תשתית 1): `npm run dev` / `npm run build` / `npm run preview` מתוך שורש הפרויקט.
- **הרצה ישנה (טרם עודכן):** `G:\dev\הפעל סופר מלאי.bat` — `python -m http.server` מ-`G:\dev` ועדיין מפנה ל-`newIndex.html` שלא קיים. לפיתוח — להשתמש ב-Vite.
- **שם תיקיית הריפו בעברית** בנתיב המקומי — סיכון ב-URL ו-PWA; ריפו ASCII ועדכון ה-bat מתוכננים ב-`PLAN.md` §2.3.
- דפדפן יעד בפועל: Chrome / Edge בדסקטופ. גיבוי חי (File System Access API) עובד רק שם.
- בדיקת טיפוסים: `jsconfig.json` עם `checkJs`, `noImplicitAny` ו-`strictNullChecks`. הטיפוסים ב-JSDoc וב-`doc/*.d.ts`. חבילת `typescript` רק מריצה את הבדיקה; הקבצים נשארים `.js`.
- `doc/short.d.ts` מתאר את `short.js` כמו שהוא. `$` מוצהר כמחזיר אלמנט, בלי `null`, כדי לא להציף את הקריאות הקיימות.
- בדיקות: `npm test` (Vitest, `tests/unit/`). `npm run check` מריץ ESLint, אחר כך את בדיקת הטיפוסים, אחר כך את כל הטסטים, ועוצרת בכשלון הראשון.
- לפני שסוכן מסיים שינוי קוד הוא קורא את `.cursor/skills/change-gate/SKILL.md`. כללי הכתיבה עצמם יושבים בכלל `.cursor/rules/change-gate.mdc`, שנטען תמיד, והסקיל לא נפתח לפני הכתיבה.

### תלויות — בתוך הפרויקט (npm / vendor)

| ספרייה | איך נטען | מה היא |
|---|---|---|
| `short.js` | `<script src="/vendor/short.js">` ב-`index.html` + עותק ב-`public/vendor/` | עזרי DOM: `$`, `$$`, הרחבות prototype (`whenClick`, `when`, מחלקות CSS וכו') |
| `@simcha-adler/feedback-ui` | `import` מ-npm + `style.css` ב-`src/app.js` | דיאלוגים וטוסטים (v1.3.0) |
| `frame.css` | `import '../vendor/frame.css'` ב-`src/app.js` | עיצוב בסיס (עותק מקובע ב-`vendor/`) |
| `xlsx` | `import` ב-`src/services/excel.js` | ייצוא XLSX |

תיקיית **`js/`** בשורש — עותק ישן לפני המעבר ל-`src/`; **לא בשימוש** בהרצת Vite.

ה-API של Feedback בפועל (גרסה 1.3.0): `alert`, `confirm({confirmBtn, cancelBtn})`, `prompt`, `menu({buttons, cancelBtn})`, `form({fields})`, `selector`, `closeAll`, `toast.success|info|error|warning`.
- `confirm` מקבל `confirmBtn` ו-`cancelBtn`. אין לו `buttons`. ביטול, X ו-Esc מחזירים `false`.
- `menu` מחזיר `null` בביטול (לא `'cancel'`).
- `form` מחזיר אובייקט שטוח `{ [field.name]: value }`, או `null` בביטול.
- `doc/FeedbackDoc.d.ts` הוא תיעוד ישן של הספרייה ואינו מעודכן.

---

## 3. מבנה התיקיות

```
סופר מלאי/
├── index.html              ← מסך בית + ספירה + מודאל מיפוי ייבוא (`csvMappingModal`)
├── package.json, vite.config.js, jsconfig.json
├── public/
│   ├── manifest.json
│   ├── sw.js                 ← Service Worker (ההרשמה כבויה, ראו סעיף 8)
│   ├── icons/                ← אייקוני PWA 192/512
│   └── vendor/short.js       ← עותק לשורש הסטטי
├── vendor/frame.css
├── src/
│   ├── app.js                ← נקודת כניסה
│   ├── state.js              ← סטטוס המערכת. setState מעדכן לוגיקה ו-UI
│   ├── UI.js
│   ├── styles/app.css
│   ├── מבנה.txt
│   ├── core/
│   ├── services/
│   └── ui/
├── doc/                      ← טיפוסי JSDoc
├── js/                       ← עותק ישן — לא בשימוש
├── היסטוריית קבצים/          ← ב-.gitignore
└── משימות.txt
```

---

## 4. ארכיטקטורה מיועדת (לפי `src/מבנה.txt`)

- **app.js** — מפעיל את המערכת, אחראי לסדר הטעינה ולאתחול המודולים.
- **UI.js** — מחזיק הפניות לכל האלמנטים: מפעילים (כפתורים) ומופעלים (אזורים שהתוכן שלהם משתנה).
- **core/** — לוגיקה ואחסון: קטלוג, מלאי, הגדרות, לוג.
- **core/actions.js** — "לב התוכנה": מתזמר את הפעולות העסקיות, מוודא תקינות, ומשתמש בכל שאר הליבה והשירותים. אינו אחראי לתצוגה.
- **services/** — שירותים חיצוניים, שימושיים גם לתוכנות אחרות.
- **ui/** — מאזינים לאירועים, שולחים קלט ל-actions, ומעדכנים תצוגה לפי התוצאה.

זרימה טיפוסית: כפתור נלחץ → מודול ui קורא את השדות ושולח ל-actions → actions מאמת, מעדכן ליבה, פותח דיאלוג אם צריך → מחזיר תוצאה → מודול ui מעדכן תצוגה.

**הסטייה בפועל מהמבנה:** חלק ממודולי core מייבאים UI ונוגעים ב-DOM ישירות (`settings.js`, `statistics.js`), ו-`actions.js` מייבא את `ui/modalsManager.js`. יש import מעגלי: `modalsManager → counter → actions → modalsManager`. זה עובד כי השימוש הוא בזמן ריצה, לא בזמן טעינה.

---

## 5. מודל הנתונים

### `item` (מוגדר ב-`doc/global.d.ts`)
```ts
type item = { sku?: string|number, name?: string, barcode?: string, barcode2?: string, qty?: number }
```
- `sku` (מק"ט) הוא **המזהה הייחודי**. אם אין, נוצר מזהה שמתחיל ב-`$$__sf--`. בייצוא לקופה העמודה שלו ריקה.
- `barcode` ו-`barcode2` אינם ייחודיים. ברקוד אחד יכול להצביע על כמה מוצרים.
- `qty` היא **הכמות שנספרה**, והיא נשמרת על אובייקט המוצר עצמו שבקטלוג.

### תפקידי נתונים (לא "ארבעה מקומות")

המערכת מחזיקה **תפקידים** שונים; חלקם בזיכרון, חלקם ב-IndexedDB, חלקם רק בממשק. זה לא ארבעה מקורות אמת מתחרים:

| תפקיד | איפה | למה |
|---|---|---|
| **קטלוג הספירה** (מוצרים + `qty` + אינדקס ברקודים) | `catalog` (+ `barcodeIndex`) | מקור האמת **בזמן שהאפליקציה רצה** |
| **אינדקס "נספר"** | `inventory` — `Map<sku, item>` עם **הפניה** לאובייקט בקטלוג | לדעת במהירות מי כבר נספר (כמו שדה בוליאני על טבלה, אבל `Map` נפרד כדי לא לסרוק את כל הקטלוג). הכמות עצמה על האובייקט בקטלוג |
| **תצוגה וביטול** | `actionLog` — יומן `{sku, type, delta, prevQty, newQty, wasCounted, ts}` | טבלת פעולות אחרונות וביטול הפעולה האחרונה. נשמר ב-IndexedDB (`undo`). אורכו `maxTableSize` |
| **התמדה לרענון** | IndexedDB `catalog` + `counts` | שחזור לזיכרון אחרי סגירת/רענון הדף |
| **תיעוד ושחזור אסון** | קובץ הגיבוי החי (CSV) | append-only; **לא** קובע מצב בזמן ריצה רגיל |

**סדר מקור האמת (התנהגות מתוכננת):**
1. **בזמן ריצה** — הזיכרון (`catalog` + `inventory` + `actionLog`) קובע. כל ספירה מעדכנת קודם את הזיכרון, ואז נכתבת בטרנזקציה אחת ל-`catalog`, ל-`counts` ול-`undo`, ואחר כך ללוג (אם מחובר).
2. **רענון דף** — טעינה מ-IndexedDB לזיכרון (`Catalog.loadFromDB` → `inventory.loadFromDB`).
3. **מחיקת מטמון / תקלה ב-IndexedDB** — שחזור מהלוג (`restoreFromBackup`), לא "התאמה" ביניים בין לוג ל-IDB בזמן עבודה שוטפת.

הבעיה במימוש הנוכחי היא לא הרעיון של תפקידים נפרדים, אלא **פעולות שלא מסנכרנות את כל התפקידים יחד** (למשל ייבוא קטלוג עם `saveCatalogBulk` בלי לנקות/לעדכן `counts` — באג 8 בסעיף 9). ראו גם `PLAN.md` לאיחוד אפשרי במודל העתידי.

### מבני זיכרון (runtime)
| מבנה | קובץ | מבנה נתונים | תפקיד |
|---|---|---|---|
| `catalog` | `core/catalog.js` | `Map<sku, item>` | קטלוג הספירה — מקור האמת בזמן ריצה |
| `barcodeIndex` | `core/catalog.js` | `Map<barcode, item[]>` | חיפוש לפי ברקוד (כולל barcode2) |
| `inventory` | `core/inventory.js` | `Map<sku, item>` | אינדקס פריטים שנספרו (הפניה לאותו אובייקט בקטלוג) |
| `actionLog` | `core/actionLog.js` + כללים ב-`undoLog.js` | מערך `UndoEntry` | פעולות אחרונות לתצוגה ולביטול. נטען מ-`undo` בעלייה |
| `settings` | `core/settings.js` | אובייקט | ב-`localStorage` תחת `inventory_settings` |
| סטטיסטיקה | `core/statistics.js` | מונים | מספר פריטים שנספרו, סך כמות, אחוז התקדמות (נספרו / גודל קטלוג) |

### IndexedDB — `InventoryAppDB`, גרסה 3 (`core/indexedDB.js`)
| store | key | value | תוכן |
|---|---|---|---|
| `catalog` | `sku` (keyPath) | אובייקט `item` מלא, **כולל qty** | מראה של הקטלוג בזיכרון לשחזור אחרי רענון |
| `counts` | sku (key חיצוני) | `null` (ערך ריק מכוון) | **רק רשימת מזהים** שנספרו — מימוש תקף של "מקבץ מפתחות": `put(null, sku)` + `getAllKeys()` ב-`getInventory`. הכמות נשמרת ב-`catalog`, לא כאן |
| `system` | `'backup_file_handle'` | `FileSystemFileHandle` | הקובץ של הגיבוי החי |
| `system` | `'catalogFromFile'` | `true` | נטען קובץ קטלוג. נמחק רק כשהקטלוג נמחק עם הספירה |
| `system` | `'unknownProductAlert'` | `boolean` | בחירה מפורשת של «התראה על מוצר לא קיים». חסר = ברירת מחדל לפי `catalogFromFile`. נמחק באיפוס ספירה |
| `undo` | `'entries'` | מערך `UndoEntry` | יומן הפעולות האחרונות. נושר מעבר ל-`maxTableSize`. לא יומן ביקורת |

ה-IndexedDB הוא **מראה להתמדה בין רענונים**, לא מקור החלטות בזמן שהמשתמש סופר.

### קובץ גיבוי חי (CSV על הדיסק) — `core/logger.js`
- נוצר דרך `showSaveFilePicker`. ה-handle נשמר ב-IndexedDB.
- כותרת: `תאריך,שעה,פעולה,מקט,כמות,ברקוד,שם_מוצר`
- שורת `BEGIN_COUNT` מיד אחרי הכותרת. בעמודת המק"ט נכתב `countId`, ובעמודת הכמות `startedAt`. בחיבור מחדש, חוסר שורה או מזהה שונה מזה שב-`system` מנתקים את ה-handle בלי למחוק את הקובץ.
- כל פעולה מוסיפה שורה, בלי רווח אחרי הפסיק. סוגי הפעולות: `ADD_QTY`, `SET_QTY`, `NEW_ITEM`, `UNDO`.
- תור כתיבה אחד. כישלון נשאר על המסך עד בחירה ב-`Feedback.menu`: נסה שנית, או דלג.
- מצב הקובץ יושב ב-`state.backup`: `none` (אין קובץ), `pending` (יש handle ואין הרשאה), `live` (כותבים), `failed` (הכתיבה האחרונה נכשלה, או שספירה נרשמה בזמן `pending`). `setState({ backup })` מעדכן את כפתור מסך הבית.
- יומן append-only: **תיעוד חיצוני + שחזור** אחרי אובדן IndexedDB. **לא** משמש לבניית מצב חי בזמן ספירה שוטפת.
- `addRow` כותב כשיש חיבור בזיכרון והסטטוס `live` או `failed` (אחרי דילוג על שורה, השורות הבאות ממשיכות). ב-`none` לא נכתב. ב-`pending` לא נכתב, והסטטוס עובר ל-`failed`.

### אין מושג של "ספירה" (session)
אין ישות של "ספירה" עם תאריך התחלה וסיום. הכמויות מצטברות על הקטלוג ללא הגבלת זמן. "התחל ספירה חדשה" רק מחליף מסך ולא מאפס דבר. אין דרך לאפס ספירה מתוך הממשק.

### כיוון מחייב לתיקון (הוחלט 12/2026, פירוט ב-`PLAN.md` §3)
זה **לא** המצב בקוד היום, אלא ההחלטות שכל שינוי בליבה צריך לכבד. אין לבנות מודל אירועים, Session או מזהה פנימי.
- **כלי נקודתי, לא מערכת ניהול.** יש ספירה פעילה אחת. `qty` נשארת על אובייקט המוצר.
- **המזהה הוא ה-`sku` של המשתמש** (בקופה הוא ייחודי). כשאין מק"ט נוצר מזהה עם קידומת `$$__sf--`. אין שדה נפרד. בייצוא המק"ט הזה יוצא ריק.
- **`countId` ו-`startedAt`** ב-`system`: נוצרים בעלייה אם חסרים, ומוחלפים ב"התחל ספירה חדשה" וב"סגירת ספירה ואיפוס".
- **"ספירה חדשה"** פותחת ספירה. אם אין כמויות ואין יומן ביטול (קטלוג ריק מכמויות לא נחשב), נוצרים `countId` ו-`startedAt` ונכנסים למסך הספירה. אם יש נתוני ספירה, קודם אישור "הכל יימחק", בחירה אם להשאיר קטלוג בלי כמויות, ואם להוריד CSV או Excel. ביטול עוצר לפני מחיקה. אחר כך מחיקה, מזהה חדש, ניתוק מהקובץ החי, הצעה לחבר קובץ חדש, וכניסה למסך. הכפתור הראשי מציג "ספירה חדשה" כשאין נתוני ספירה, ו"התחל ספירה" כשיש — ואז הוא רק נכנס למסך. הקובץ הישן נשאר על הדיסק.
- **"סגירת ספירה ואיפוס"** (תפריט ומסך הספירה): אותו אישור ראשון. שאלה אחת — להשאיר את הקטלוג, עם התראה שמחיקת נתוני האתר תמחק גם אותו. CSV של מה שנספר יורד לבד. אותה מחיקה וניתוק, בלי להציע קובץ חדש. "סיימתי להיום" רק יוצא מהמסך.
- **טעינת קטלוג מוסיפה — בוצע.** לא מחליפה ולא מוחקת. כפילויות sku (מול הקטלוג או בתוך הקובץ) נשאלות בדיאלוג סיכום אחד: דלג על הכול / עדכן את הכול / תור דיאלוגים אחד-אחד. בעדכון, שם וברקודים מהקובץ והכמות שנספרה נשמרת. ביטול הדיאלוג מבטל את כל הטעינה. שורת כותרת מזוהה ולא נטענת. מחיקה מלאה של הקטלוג קורית רק ב"התחל ספירה חדשה" או ב"סגירת ספירה ואיפוס", אם המשתמש בחר לא להשאיר אותו.
- **יומן הפעולות האחרונות במקום `recentScans` — בוצע.** `{sku, type: ADD|SET, delta, prevQty, newQty, wasCounted, ts}` ב-`actionLog`, נשמר ב-store `undo`, באורך `maxTableSize`. משרת תצוגה וביטול, ונפרד מקובץ הגיבוי. ביטול הוא של הפעולה האחרונה (כפתור, או Ctrl+Z כשהפוקוס לא בשדה), אחרי וידוא שהמוצר קיים ושהכמות הנוכחית שווה ל-`newQty`; רשומה לא רלוונטית מדולגת (בלי שינוי ובלי שורה בקובץ) והביטול עובר לרשומה שלפניה. ביטול תקין מוסיף שורת `UNDO` לקובץ הגיבוי. יצירת מוצר לא נכנסת ליומן, אבל נרשמת בקובץ. מחיקת מוצר עדיין לא קיימת בממשק.
- **קובץ הגיבוי החי: CSV, append-only, מתעד כל פעולה** (כולל יצירה ומחיקת מוצר, בעתיד `DELETE_ITEM` ו-`UNDO`), ולעולם לא נמחקות או נערכות בו שורות. הוא נפרד מיומן הפעולות האחרונות.
- **אין יומן אירועים ב-IndexedDB.** ביקורת ושחזור אסון הם תפקיד קובץ הגיבוי החי בלבד (בדפדפן תומך).
- פעולת ספירה (מוצר + `counts` + יומן ביטול) נכתבת בטרנזקציית IndexedDB אחת. **בוצע** ב-`DBManager.saveCountAction`. ביטול ב-`saveUndo`.

---

## 6. מפת מודולים

### `src/app.js` — אתחול
בעת `DOMContentLoaded`: `createUI()` → רישום `beforeinstallprompt` → `init()` לכל מודול ב-`Modals` → `DBManager.init()` → `countSession.ensureMeta()` → `logger.syncBackupStatus()` → `Catalog.loadFromDB()` → `inventory.loadFromDB()` → `Modals.homeScreen.refresh()` → `Settings.init()` → `actionLog.loadFromDB()` → `statistic.init()`.
הרשמת ה-Service Worker מנוטרלת בתנאי `&& false`.

### `src/UI.js`
`createUI()` בונה את האובייקט `UI` עם הפניות לפי id, מחולק לאזורים: `HOME`, `COUNTER`, `WIZARD_IMPORT`, `ADD_ITEM`, `SETTINGS`, `DASHBOARD`. הפונקציה רצה פעם אחת בטעינת המודול ופעם נוספת ב-app.js.
מודולים שומרים לעצמם `const UI = primaryUI.X` בזמן הטעינה.
חלק מה-id-ים לא קיימים ב-HTML כלשהו, ולכן ההפניה היא `null` (ראו סעיף 9).

`src/state.js` — `getState(key)`, `setState(patch)`. המפתח הראשון: `backup`. ה-setter קורא לפונקציה של המפתח, ושם מתעדכן גם הכפתור במסך הבית.

### core
| קובץ | אחריות | API |
|---|---|---|
| `actions.js` | תזמור פעולות | `getItem(barcode)`, `getItemByName(name)`, `counterUpdated({item, qty, overwrite})`, `undoLast()`, `createItem(barcode)` |
| `catalog.js` | קטלוג + אינדקס ברקודים + ייחודיות מזהים | `load(items)` מוסיף וממזג (הכללים ב-`catalogMerge.js`), `loadFromDB()`, `get(sku)`, `getByBarcode(barcode)`, `set(item, toIndexed)` ליצירה בודדת, `searchByName(q)` (לפחות 3 תווים, חיפוש חלקי), `getAll()`, `isEmpty()`, `length()` |
| `inventory.js` | רשימת הנספרים | `loadFromDB()`, `addItem(item)`, `clear()`, `getAll()`, `length()` |
| `indexedDB.js` | עטיפת IndexedDB | `init`, `saveItemToCatalog`, `saveItemToCounts`, `saveCatalogItems` (בלי מחיקה), `saveCountAction` / `saveUndo` (טרנזקציה אחת), `saveCatalogBulk` (מוחק וכותב מחדש — שחזור בלבד), `getCatalog`, `getInventory`, `getUndoLog`, `saveHandle`, `getHandle`, `forgetHandle` |
| `logger.js` | גיבוי חי לקובץ | `setupLiveBackup()`, `reconnectBackup()`, `syncBackupStatus()`, `detach()`, `addRow({action, sku, qty, itemName, barcode})` |
| `settings.js` | הגדרות | `init`, `get`, `set`, `open` (פותח `Feedback.form`), `reloadDefault`, `fill` |
| `statistics.js` | מונים בדשבורד | `init`, `whenCount(delta)`, `catalogUpdated()` |
| `actionLog.js` | יומן הפעולות האחרונות | `push(entry)`, `replace(log)`, `get()`, `loadFromDB()` |

`catalog._IdsManager`: כשנכנס פריט עם sku שכבר קיים, נפתח `Feedback.menu` לכל התנגשות ומציע להקליד מזהה אחר, ליצור מזהה אוטומטי, או לבטל.

### services
| קובץ | אחריות |
|---|---|
| `csv.js` | `readFile` (מנסה UTF-8, ואם יש `\uFFFD` עובר ל-windows-1255), `process` (פירוק לטבלה דו-ממדית + בדיקה שבכל השורות אותו מספר עמודות), `toExport` (CSV עם BOM) |
| `excel.js` | `exportToExcel(items)` באמצעות מודול `xlsx` |
| `sounds.js` | `Sounder.success/error/warning`, צלילים שמסונתזים ב-WebAudio |
| `install.js` | כפתור התקנת PWA (`beforeinstallprompt`) |
| `restore.js` | `restoreFromBackup(file)`: משחזר מיומן הגיבוי. **לא מחובר לשום כפתור** |
| `servicesManager.js` | אגרגטור `services = { excel, csv, Sounder }` |

### ui
| קובץ | אחריות |
|---|---|
| `modalsManager.js` | אוסף מודולי ה-ui ב-`Modals`: `import`, `duplicate`, `homeScreen`, `counterScreen` |
| `home.js` | מסך הבית: מעבר לספירה, חיבור גיבוי, טעינת CSV, ייצוא (בחירה ב-`Feedback.menu`), תפריט המבורגר, הגדרות. `refresh` מעדכן את סטטוס הקטלוג ואת תווית הכפתור הראשי. כפתור הגיבוי מתעדכן מ-`state.js` |
| `counter.js` | מסך הספירה: מאזינים לשדות, `addInventory(overwrite)`, `renderTable()`. מחזיק את ה-sku הנבחר במשתנה מודול `sku` |
| `wizardImport.js` | אשף ייבוא הקטלוג: קריאה → עיבוד → תצוגה מקדימה של 3 שורות → בחירת עמודות → `convertToObject` → `Catalog.load` |
| `duplicateBarcode.js` | בחירה בין כמה מוצרים שחולקים ברקוד. **שבור** (ראו סעיף 9) |

---

## 7. זרימות מידע

### אתחול
DOM → UI → init לכל מודול ui → IndexedDB → טעינת הקטלוג מ-`catalog` store דרך `Catalog.set` (כל פריט עובר את `_IdsManager` ואת האינדוקס) → טעינת המלאי: לכל sku ב-`counts`, `inventory.addItem` רק אם המוצר קיים → רענון מסך הבית → הגדרות → טעינת יומן הביטול → סטטיסטיקה (סך `qty` של כל הנספרים).

### ייבוא קטלוג
`csvInput change` → `importModal.loadCatalog(file)` → `csv.readFile` → `csv.process` → `renderMappingUI` (בחירת עמודה לכל שדה; ‎-1 = דלג, והשדה נשאר `undefined`) → `waitForUserSelection` → `convertToObject` → `Catalog.load`: זיהוי שורת כותרת, סיווג חדש/כפול (`catalogMerge.js`), דיאלוג אחד אם יש כפילויות, כתיבה רק של החדשים והמעודכנים ב-`saveCatalogItems` בלי לגעת ב-`counts` → `statistic.catalogUpdated` → `homeScreen.refresh`.

### סריקה והוספה (מצב רגיל)
1. Enter בשדה הברקוד → `actions.getItem(barcode)`:
   - ברקוד לא קיים → אם «התראה על מוצר לא קיים» דלוקה: צליל אזהרה וטופס (מק"ט, ברקוד, שם). מק"ט שהושאר ריק מקבל מזהה פנימי. אם ההתראה כבויה: המוצר נוצר מיד עם מזהה פנימי והברקוד שנסרק, בלי טופס. אחר כך `Catalog.set` ולוג `NEW_ITEM`. ברירת המחדל דלוקה אחרי טעינת קובץ, וכבויה בלי קובץ. הבחירה נשמרת עם הספירה ונמחקת באיפוס.
   - ברקוד ששייך לכמה מוצרים → `Modals.duplicate.go(items)` (שבור כרגע).
   - פריט אחד → מוחזר.
2. `itemUpdated(item)` → מילוי שם וברקוד, שמירת `sku` במשתנה המודול, פוקוס לשדה הכמות.
3. Enter בכמות או לחיצה על "הוסף" → `addInventory()`:
   - בלי `sku` נבחר → פוקוס חוזר לברקוד (גם אם הוקלד ברקוד בלי Enter).
   - כמות ≤ 0 → אישור.
   - `actions.counterUpdated` → עדכון `item.qty` בזיכרון → רשומה ב-`actionLog` → `inventory.addItem` → `saveCountAction` (catalog + counts + undo בטרנזקציה אחת; בכישלון הזיכרון חוזר אחורה) → לוג `ADD_QTY` → `statistic.whenCount` → צליל הצלחה.
4. `renderTable(sku)` מציג את הפריטים האחרונים, והפריט הנוכחי מודגש.

### מצב תיקוף רציף (`continuousMode`)
אם `Settings.get('continuousMode') === true`, סריקת ברקוד מוסיפה 1 מיד, בלי לעבור דרך שדה הכמות (`add1ToInventory`). מפתח ההגדרה ב-`localStorage`: `continuousMode`. שמירת הגדרות מהממשק — ראו סעיף 9.

### עדכון ידני (דריסה)
כפתור "עדכון ידני" → `addInventory(true)` → אישור "דרוס" → `counterUpdated({overwrite:true})` → `item.qty = qty` → לוג `SET_QTY`.

### חיפוש לפי שם
Enter בשדה השם → `Catalog.searchByName` (מינימום 3 תווים) → אם נמצא פריט אחד בדיוק, הוא נבחר. כמה פריטים → מודאל הכפילות (שבור). אף פריט → לא קורה כלום. השלמה אוטומטית לא ממומשת.

### ייצוא
כפתור ייצוא → `Feedback.menu` (csv / excel) → `inventory.getAll()` (**רק מה שנספר**) → CSV (`מקט,ברקוד,ברקוד 2,שם מוצר,כמות`) או XLSX. מק"ט שמתחיל ב-`$$__sf--` יוצא כעמודה ריקה. הברקוד נשאר.

### גיבוי חי
"חבר גיבוי חי" → `logger.setupLiveBackup`. אם הסטטוס `live` אין עבודה. אם יש handle שמור: `reconnectBackup` מבקש הרשאה, קורא `BEGIN_COUNT`, ומחבר רק אם המזהה תואם ל-`countId` הנוכחי. אחרת: `showSaveFilePicker`, כתיבת כותרת ו-`BEGIN_COUNT` בבת אחת, ושמירת ה-handle. בכל כניסה למסך ספירה נקרא `reconnectBackup`. בעלייה `syncBackupStatus` בודק הרשאה בלי לבקש אותה.
`addRow` נכנס לתור. הכתיבה הבאה מתחילה רק אחרי שהקודמת נסגרה, כולל דיאלוג הכישלון. כל כתיבה עדיין מעתיקה את הקובץ ל-swap.

### שחזור (לא מחובר לממשק)
`restoreFromBackup(file)`: קריאת יומן → `inventory.clear()` → הרצה כרונולוגית של NEW_ITEM / ADD_QTY / SET_QTY → `saveCatalogBulk` → `saveItemToCounts` לכל נספר.

---

## 8. PWA ואופליין

- `public/manifest.json`: RTL, עברית, standalone; אייקונים תחת `public/icons/`.
- `public/sw.js`: cache-first, `CACHE_NAME = 'sofer-melay-v1'`; מטמון בסיסי (`index.html`, manifest, אייקונים).
  - ההרשמה ב-`src/app.js` כבויה (`&& false`). ב-Vite הנתיב הצפוי `/sw.js` (מתוך `public/`).
  - אחרי `npm run build` המטמון **לא** כולל את bundle ה-Vite — נדרש SW שנוצר ב-build (`PLAN.md` שלב 5).

---

## 9. מצב נוכחי: מה שבור (חשוב לקרוא לפני כל שינוי)

### תוקן במעבר ל-Vite (לא עדכני)
- Feedback, מבנה `src/`, HTML יחיד (`index.html`), ו-imports ב-`modalsManager` — עולים ב-`npm run dev`.

### באגים לוגיים
4. **מודאל ברקוד כפול שבור:** `duplicateBarcode.js` קורא ל-`primaryUI.DUPLICATEֹֹ_BARCODES`. בשם המפתח יש תווי ניקוד נסתרים, והאזור הזה לא מוגדר ב-UI.js. בנוסף `Modals.duplicate` נמצא בהערה, ולכן `actions.getSpecItem` נופל בכל ברקוד משותף.
5. **ברקוד חדש לא עובר לטופס היצירה:** `getSpecItem` קורא ל-`createItem()` בלי הברקוד שנסרק.
6. **`createItem`:** ניקוי הרווחים (`forEach(val => val = ...)`) לא משפיע על הנתונים. הטוסט משתמש במשתנה `name` שלא מוגדר (בפועל `window.name`, ריק). אם המשתמש מבטל את `_IdsManager`, הפריט עדיין מוחזר ונרשם בלוג.
7. **ייבוא קטלוג מייבא את שורת הכותרת כמוצר.** תוקן: שורה ראשונה שמזוהה ככותרת לא נטענת.
8. **ייבוא קטלוג כשכבר קיים קטלוג:** תוקן בנתיב הייבוא. נכתבים רק פריטים חדשים או מעודכנים, `counts` לא נמחק, וכפילות נשאלת בדיאלוג אחד. `saveCatalogBulk` נשאר רק בשחזור. `inventory.addItem` מתעלם ממוצר חסר שנשאר ב-`counts` מנתונים ישנים.
9. **אשף הייבוא ב-`index.html`:** המודאל מוצג באמצעות `remove('hidden')`, אבל ב-`style.css` הוא מופיע רק עם `.active`. גם המאזינים הקבועים ב-`loadListeners` משתמשים ב-`active`. שני HTML-ים, שתי מוסכמות.
10. **הגדרות לא נשמרות:** `Settings.open` קורא `res[key].name`, אבל `Feedback.form` מחזיר `{key: value}`. בפועל אף הגדרה לא משתנה, ולכן גם מצב התיקוף הרציף לא ניתן להפעלה. מודאל ההגדרות הסטטי ב-HTML כבר לא בשימוש. `warnOnDoubleScan` לא משמש בשום מקום.
11. **כפתור הגיבוי.** תוקן: הוא משקף את `state.backup` (`none` / `pending` / `live` / `failed`) ונשאר על המסך.
12. **Enter בשדה ברקוד בלי Enter / לחיצה על "הוסף" אחרי הקלדת ברקוד:** הפריט לא מאותר, והפוקוס חוזר לשדה הברקוד.
13. **חיפוש בשם עם 0 תוצאות** מחזיר `undefined` בשקט, בלי הודעה.
14. **כמות 0 בדריסה** מבקשת אישור "כמות שלילית", למרות ש-0 היא כמות לגיטימית.
15. **אחוז התקדמות** מציג `NaN%` כשהקטלוג ריק (חילוק ב-0).
16. **שחזור מיומן הגיבוי.** פורמט השורה נכתב בלי רווח לפני המירכאות, וה-parser עושה `trim` לפני הסרתן. `restore` עצמו עדיין לא מאפס את `qty` לפני הרצת היומן, לא ממתין ל-`Catalog.set`, ומתעלם מ-`barcode2` ומ-`UNDO`.
17. **כתיבה לקובץ הגיבוי.** התור תוקן. כל כתיבה עדיין מעתיקה את כל הקובץ לקובץ swap, ולכן היא מאטה ככל שהקובץ גדל.
18. **`reconnectBackup`.** תוקן: החיבור משתמש ב-handle שבמודול וב-IndexedDB.
19. **XSS / שבירת תצוגה:** `renderTable` ותצוגת האשף מכניסים שמות מוצרים ותוכן CSV דרך `innerHTML`.
20. **טבלת האחרונים** נשמרת ב-`undo` ונטענת ברענון. ביטול: כפתור "בטל פעולה אחרונה", או Ctrl+Z כשהפוקוס לא בשדה קלט.
21. **AudioContext** נוצר בטעינת המודול ולא מבוצע לו `resume()` אחרי מגע משתמש. בחלק מהדפדפנים הצלילים הראשונים לא יישמעו.
22. **ייצוא CSV:** סוג ה-MIME `'csv;charset=utf-8'` לא תקין, ו-`revokeObjectURL` נקרא מיד אחרי `click`.

### חסר / לא ממומש
- מצלמה לסריקה: אין קוד בכלל.
- השלמה אוטומטית לשם מוצר.
- כפתורי התפריט "טען קטלוג מחדש" ו"החלף קובץ גיבוי" בלי מאזינים.
- שחזור מגיבוי: אין כפתור.
- איפוס ספירה: "התחל ספירה חדשה" ו"סגירת ספירה ואיפוס" ב-`src/ui/sessionActions.js`.
- התראת סריקה כפולה.
- מודאלים סטטיים ישנים הוסרו; נשאר `csvMappingModal` לייבוא. שאר הדיאלוגים — Feedback.
- מצב "ללא קטלוג": בלי קובץ קטלוג ברירת המחדל היא בלי התראה, וברקוד לא מוכר נכנס עם מק"ט פנימי. הטקסט במסך הבית עדיין אומר "קטלוג לא טעון" רק כשהמפה ריקה.
- כמויות עשרוניות (משקל): `parseInt` חותך.

---

## 10. מוסכמות קוד

- **שפה:** הערות, הודעות למשתמש וקומיטים בעברית. שמות מזהים באנגלית.
- **מודולים:** כל מודול מייצא אובייקט אחד עם API (`export const Catalog = {...}`). מצב פרטי במשתנים ברמת המודול, או בשדות `#private` במחלקה.
- **טיפוסים:** JSDoc (`/**@type {item} */`), עם `checkJs`, `noImplicitAny` ו-`strictNullChecks`.
- **DOM:** דרך `$('id')` ו-`el.whenClick(...)` / `el.when('event', ...)` מ-short.js. גישה לאלמנטים רק דרך `UI.js`.
- **דיאלוגים:** רק דרך `Feedback` (Promise-based, באמצעות `await`). לא להוסיף מודאלים סטטיים חדשים ל-HTML.
- **צלילים:** `Sounder.success()` לפעולה תקינה, `.warning()` לדרישת תשומת לב, `.error()` לכישלון.
- **הצגה/הסתרה:** `.active` למסכים, `.hidden` ב-frame.css למודאל מיפוי ועוד.
- `.gitignore` לא מסתיר עוד `*.md` (שינוי §2.3 ב-`PLAN.md`).

---

## 11. איפה לחפש מה

| שאלה | קובץ |
|---|---|
| מה קורה בסריקה | `src/ui/counter.js` → `src/core/actions.js` |
| איך מוצר נכנס לקטלוג / ייחודיות sku | `src/core/catalog.js` (`set`, `_IdsManager`) |
| מה נשמר ברענון | `src/core/indexedDB.js` |
| גיבוי לקובץ | `src/core/logger.js` |
| סטטוס גיבוי ושאר מצבי המערכת | `src/state.js` |
| ייבוא CSV | `src/ui/wizardImport.js` + `src/services/csv.js` |
| הגדרות | `src/core/settings.js` (`defaultSettings`, `designSettings`, מפתח `continuousMode`). «התראה על מוצר לא קיים» לא כאן ב-`localStorage` אלא ב-`countPrefs.js` |
| אחרונים בטבלה וביטול | `src/core/actionLog.js`, `src/core/undoLog.js`, `src/ui/counter.js` |
| מבנה אובייקט UI וטיפוס item | `doc/global.d.ts` |
| רשימת משימות של המפתח | `משימות.txt` |
| רעיונות מוצר / מתחרים / רישוי | `ai/שיפורים והערות.md`, `ai/תשתית מסחרית.md` |
