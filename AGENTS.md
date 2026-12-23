# סופר מלאי — מפת המערכת לסוכנים

מסמך זה מתאר את **המצב הקיים בפועל** של הקוד (נכון ל-22/12/2026, כולל שינויים שטרם נעשה להם commit).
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
- בדיקות לוגיקה: `npm test` (Vitest, `tests/unit/`). `npm run check` מריץ ESLint, אחר כך את בדיקת הטיפוסים, אחר כך את הטסטים האלה, ועוצרת בכשלון הראשון.
- בדיקות מסך: `npm run e2e` (Playwright, `tests/e2e/`). רץ על Chrome שמותקן במחשב (`channel: 'chrome'`), בלי להוריד דפדפן. לא חלק מ-`npm run check`. מתי להריץ ומתי להעביר טסט מ-`probe.spec.js` ל-`stable.spec.js` כתוב ב-`.cursor/rules/e2e.mdc`. מפת המסכים לכתיבת טסט היא `tests/e2e/README.md`, וקוראים אותה רק לפני טסט מסך או כשצריך להבין את הממשק.
- לפני שסוכן מסיים שינוי קוד הוא קורא את `.cursor/skills/change-gate/SKILL.md`. כללי הכתיבה עצמם יושבים בכלל `.cursor/rules/change-gate.mdc`, שנטען תמיד, והסקיל לא נפתח לפני הכתיבה.

### תלויות — בתוך הפרויקט (npm / vendor)

| ספרייה | איך נטען | מה היא |
|---|---|---|
| `short.js` | `<script src="/vendor/short.js">` ב-`index.html` + עותק ב-`public/vendor/` | עזרי DOM: `$`, `$$`, הרחבות prototype (`whenClick`, `when`, מחלקות CSS וכו') |
| `@simcha-adler/feedback-ui` | `import` מ-npm + `style.css` ב-`src/app.js` | דיאלוגים וטוסטים (v1.6.0) |
| `frame.css` | `import '../vendor/frame.css'` ב-`src/app.js` | עיצוב בסיס (עותק מקובע ב-`vendor/`) |
| `xlsx` | `import` ב-`src/services/excel.js` | ייצוא XLSX |
| `papaparse` | `import` ב-`src/services/csv.js` | פירוק וייצוא CSV |

תיקיית **`js/`** בשורש — עותק ישן לפני המעבר ל-`src/`; **לא בשימוש** בהרצת Vite.

ה-API של Feedback בפועל (גרסה 1.6.0): `alert`, `confirm({confirmBtn, cancelBtn})`, `prompt`, `menu({buttons, cancelBtn})`, `form({fields})`, `selector`, `closeAll`, `toast.success|info|error|warning`.
- `confirm` מקבל `confirmBtn` ו-`cancelBtn`. אין לו `buttons`. ביטול, X ו-Esc מחזירים `false`.
- `menu` מחזיר `null` בביטול (לא `'cancel'`).
- `form` מחזיר אובייקט שטוח `{ [field.name]: value }`, או `null` בביטול. Enter בשדה טקסט או במתג עובר לשדה הבא, ובשדה האחרון שולח. שדה `checkbox` מוצג כמתג; הערך נשאר `true` / `false`.
- `doc/FeedbackDoc.d.ts` הוא תיעוד ישן של הספרייה ואינו מעודכן.

---

## 3. מבנה התיקיות

```
סופר מלאי/
├── index.html              ← כותרת משותפת + תפריט + מסך בית + ספירה + מודאל מיפוי ייבוא (`csvMappingModal`)
├── package.json, vite.config.js, playwright.config.js, jsconfig.json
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
├── tests/
│   ├── unit/                 ← Vitest. לוגיקה טהורה
│   └── e2e/                  ← Playwright. stable.spec.js קבוע, probe.spec.js מתרוקן, README.md מפת מסכים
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

**הסטייה בפועל מהמבנה:** `statistics.js` כותב למספרי הדשבורד ב-DOM. `settings.js` פותח `Feedback`, ו-`apply()` שם או מסיר `tooltips-off` על `html`. `actions.js` מייבא את `ui/modalsManager.js` ופותח דיאלוג כשצריך. יש import מעגלי: `modalsManager` ↔ `counter` ↔ `actions`. הקריאות עצמן רצות אחרי האתחול.

---

## 5. מודל הנתונים

### `item` (מוגדר ב-`doc/global.d.ts`)
```ts
type item = { sku?: string|number, name?: string, barcode?: string, barcode2?: string, qty?: number }
```
- `sku` (מק"ט) הוא **המזהה הייחודי**. אם אין, נוצר מזהה שמתחיל ב-`$$__sf--`. בייצוא לקופה העמודה שלו ריקה.
- `barcode` ו-`barcode2` אינם ייחודיים. ברקוד אחד יכול להצביע על כמה מוצרים.
- במסך הספירה יש **שדה ברקוד אחד**. השליפה עוברת ב-`barcodeIndex`, שמאנדקס גם את `barcode` וגם את `barcode2`. אין הבדל לוגי בזיהוי בין שני הברקודים. `barcode2` הוא עמודה בקטלוג ובייבוא, לא שדה סריקה שני.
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
2. **רענון דף** — טעינה מ-IndexedDB לזיכרון (`Catalog.loadFromDB` → `countPrefs.load` → `inventory.loadFromDB`), ואחר כך `logger.syncBackupStatus`.
3. **מחיקת מטמון / תקלה ב-IndexedDB** — שחזור מהלוג (`restoreFromBackup`), לא "התאמה" ביניים בין לוג ל-IDB בזמן עבודה שוטפת.

ייבוא קטלוג כותב רק פריטים חדשים או מעודכנים, יחד עם סימון הקובץ (`saveCatalogImport`), ולא נוגע ב-`counts`. ספירה וביטול נכתבים בטרנזקציה אחת. שחזור כותב את המוצרים, את רשימת הנספרים ואת מזהה הספירה ב-`saveRestore`.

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
| `system` | `'countId'` | `string` | מזהה הספירה הפעילה. נוצר ב-`ensureMeta` אם חסר, ומוחלף באיפוס |
| `system` | `'startedAt'` | `number` | תחילת הספירה (timestamp). נכתב יחד עם `countId` |
| `system` | `'backup_file_handle'` | `FileSystemFileHandle` | הקובץ של הגיבוי החי. נשאר גם כשהגיבוי כבוי, ונמחק באיפוס ספירה |
| `system` | `'backupActive'` | `boolean` | `false` כשהמשתמש ויתר על הגיבוי. חסר או `true` עם handle = הגיבוי מצופה. נמחק עם ה-handle |
| `system` | `'backupDirty'` | `boolean` | יש שורה שנוספה ועוד לא נכתבה לקובץ, או כתיבה שלא הושלמה. נמחק עם ה-handle |
| `system` | `'catalogFromFile'` | `true` | נטען קובץ קטלוג. נמחק כשהקטלוג נמחק עם הספירה, וגם ב«מחק קטלוג» |
| `system` | `'unknownProductAlert'` | `boolean` | בחירה מפורשת של «התראה על מוצר לא קיים». חסר = ברירת מחדל לפי `catalogFromFile`. נמחק באיפוס ספירה |
| `undo` | `'entries'` | מערך `UndoEntry` | יומן הפעולות האחרונות. נושר מעבר ל-`maxTableSize`. לא יומן ביקורת |

ה-IndexedDB הוא **מראה להתמדה בין רענונים**, לא מקור החלטות בזמן שהמשתמש סופר.

### קובץ גיבוי חי (CSV על הדיסק) — `core/logger.js`
- נוצר דרך `showSaveFilePicker`. ה-handle נשמר ב-IndexedDB.
- כותרת: `תאריך,שעה,פעולה,מקט,כמות,ברקוד,ברקוד2,שם_מוצר,נספר`
- שורת `BEGIN_COUNT` מיד אחרי הכותרת. בעמודת המק"ט נכתב `countId`, ובעמודת הכמות `startedAt`. אם כבר יש נספרים, אחריה נכתבת שורת `SET_QTY` לכל נספר. בחיבור מחדש, מזהה שונה לא מנתק מיד: המשתמש מאשר להמשיך ואז מזהה הספירה מותאם לקובץ, או בוחר קובץ חדש, או נשאר בלי גיבוי.
- כל פעולה מוסיפה שורה, בלי רווח אחרי הפסיק. סוגי הפעולות: `ADD_QTY`, `SET_QTY`, `NEW_ITEM`, `UNDO`, `REDO`. `נספר` הוא `1` או `0` אחרי הפעולה.
- השורות נאספות בזיכרון ונכתבות יחד אחרי 1.5 שניות או אחרי 15 שורות. יציאה מהדף, ניתוק והחלפת קובץ כותבים מיד. Chrome כותב לקובץ swap ומחליף את הקובץ בסגירה; עם `keepExistingData` הוא מעתיק קודם את הקובץ הקיים. כישלון כתיבה מעביר ל-`blocked` ופותח מיד את דיאלוג התיקון. השורות שלא נכתבו נשארות בזיכרון עד חיבור או ויתור.
- מצב הקובץ יושב ב-`state.backup`: `off` (המשתמש יודע שאין גיבוי פעיל), `blocked` (הגיבוי מצופה והכתיבה לא זמינה), `live` (כותבים). `setState({ backup })` מעדכן את כפתור מסך הבית.
- `backupActive` נשמר ב-IndexedDB. סירוב להרשאה, ביטול דיאלוג התיקון, ו«להמשיך בלי גיבוי» מכבים אותו ומשאירים את ה-handle. אחרי רענון, handle עם דגל כבוי נשאר `off`.
- `backupDirty` נדלק כששורה נכנסת לתור, וכבה אחרי כתיבה שהצליחה. אחרי רענון, דגל דלוק אומר שיש חשש לחור בקובץ.
- לפני ספירה, ביטול, ביצוע מחדש ויצירת מוצר, `ensureReady` עוצר אם המצב `blocked`. יש handle: תפריט «לחבר שוב» / «קובץ חדש» / «להמשיך בלי גיבוי». אין handle: אישור לקובץ חדש. ביטול ממשיך בלי גיבוי. הפעולה עצמה לא מתבטלת בגלל הגיבוי.
- חיבור מחדש לאותו קובץ: אם השורות הממתינות עדיין בזיכרון, הן נוספות כרגיל. אם הזיכרון ריק ויש חשש לפער (`off` קודם, או `backupDirty`), נוספות בסוף הקובץ שורות `SET_QTY` של מה שנספר. הקובץ לא נדרס. קובץ חדש נכתב מהכותרת עם סנאפשוט.
- יומן append-only: **תיעוד חיצוני + שחזור** אחרי אובדן IndexedDB. **לא** משמש לבניית מצב חי בזמן ספירה שוטפת. `SET_QTY` בשחזור קובע כמות, ולכן סנאפשוט בסוף הקובץ מתקן פער.
- `addRow` כותב רק ב-`live`. ב-`off` לא נכתב. ב-`blocked` הפעולה לא מגיעה לכתיבה לפני הדיאלוג.

### ספירה פעילה אחת
אין רשימת ספירות ואין ישות Session. יש `countId` ו-`startedAt` ב-`system`. פתיחה, «ספירה חדשה» ו«סגירת ספירה ואיפוס» יושבים ב-`sessionActions.js` וב-`countSession.js`.

### כללי הספירה (הוחלט 12/2026, פירוט ב-`PLAN.md` §3)
ההחלטות האלה יושבות בקוד. אין מודל אירועים, אין Session, ואין מזהה פנימי נפרד מה-`sku`.
- **כלי נקודתי, לא מערכת ניהול.** יש ספירה פעילה אחת. `qty` נשארת על אובייקט המוצר.
- **המזהה הוא ה-`sku` של המשתמש** (בקופה הוא ייחודי). כשאין מק"ט נוצר מזהה עם קידומת `$$__sf--`. אין שדה נפרד. בייצוא המק"ט הזה יוצא ריק.
- **`countId` ו-`startedAt`** ב-`system`: נוצרים בעלייה אם חסרים, ומוחלפים ב"התחל ספירה חדשה" וב"סגירת ספירה ואיפוס".
- **"ספירה חדשה"** פותחת ספירה. אם אין כמויות ואין יומן ביטול (קטלוג ריק מכמויות לא נחשב), נוצרים `countId` ו-`startedAt` ונכנסים למסך הספירה. אם יש נתוני ספירה, קודם אישור שהכמויות יימחקו ושבשלב הבא בוחרים קטלוג וקובץ, אחר כך בחירה אם להשאיר קטלוג בלי כמויות, ואם להוריד CSV או Excel. אם בוחרים קובץ ואין מוצרים שנספרו, אלרט «אין מוצרים שנספרו» ואין הורדה. ביטול עוצר לפני מחיקה. אחר כך מחיקה, מזהה חדש, ניתוק מהקובץ החי, הצעה לחבר קובץ חדש, וכניסה למסך. הכפתור הראשי מציג "ספירה חדשה" כשאין נתוני ספירה, ו"המשך בספירה" כשיש — ואז הוא רק נכנס למסך. הקובץ הישן נשאר על הדיסק.
- **"סגירת ספירה ואיפוס"** (רק מהתפריט במסך הבית): אישור שהכמויות יימחקו, שבשלב הבא בוחרים קטלוג, ושאחר כך יורד קובץ אם נספרו מוצרים. שאלה אחת — להשאיר את הקטלוג, עם התראה שמחיקת נתוני האתר תמחק גם אותו. אם נספרו מוצרים, CSV יורד לבד. אם לא, אלרט «קובץ הספירה שנסגרה לא ירד כי לא נספרו מוצרים», והסגירה ממשיכה. אותה מחיקה וניתוק, בלי להציע קובץ חדש. כפתור החזרה בכותרת הספירה רק יוצא מהמסך, בלי מחיקה.
- **טעינת קטלוג מוסיפה.** לא מחליפה ולא מוחקת. כפילויות sku (מול הקטלוג או בתוך הקובץ) נשאלות בדיאלוג סיכום אחד: דלג על הכול / עדכן את הכול / תור דיאלוגים אחד-אחד. בעדכון, שם וברקודים מהקובץ והכמות שנספרה נשמרת. ביטול דיאלוג הסיכום מבטל את כל הטעינה. ב«בחר אחד אחד», ביטול של מק"ט אחד מדלג עליו והשאר נטען. באשף יש צ'קבוקס "השורה הראשונה היא כותרת" (מסומן כברירת מחדל); אין זיהוי אוטומטי. שורה בלי ערך באף שדה שמופה לא נטענת. מחיקה מלאה של הקטלוג קורית ב"התחל ספירה חדשה" או ב"סגירת ספירה ואיפוס", אם המשתמש בחר לא להשאיר אותו. «מחק קטלוג» בתפריט מוחק רק מוצרים שלא נספרו. מוצר שנספר נשאר עם הכמות, השם והברקוד. רשומות ביטול של מוצר שנמחק יורדות מהיומן. סימון «נטען קובץ» יורד. בחירה ידנית של ההתראה נשארת עד איפוס הספירה.
- **יומן הפעולות האחרונות.** `{sku, type: ADD|SET, delta, prevQty, newQty, wasCounted, ts}` ב-`actionLog`, נשמר ב-store `undo`, באורך `maxTableSize`. משרת תצוגה וביטול, ונפרד מקובץ הגיבוי. ביטול הוא של הפעולה האחרונה (סמל בכותרת הספירה, או Ctrl+Z כשמסך הספירה פעיל והפוקוס לא בשדה קלט), אחרי וידוא שהמוצר קיים ושהכמות הנוכחית שווה ל-`newQty`; רשומה לא רלוונטית מדולגת (בלי שינוי ובלי שורה בקובץ) והביטול עובר לרשומה שלפניה. ביטול תקין מוסיף שורת `UNDO` לקובץ הגיבוי. «בצע שוב» (כפתור, או Ctrl+Y) מחזיר את הפעולה שבוטלה אם הכמות עדיין שווה לכמות שלפני הביטול, וכותב שורת `REDO`. ספירה חדשה מוחקת את מחסנית הרידו. הרידו לא נשמר ברענון. יצירת מוצר לא נכנסת ליומן, אבל נרשמת בקובץ. מחיקת מוצר עדיין לא קיימת בממשק.
- **קובץ הגיבוי החי: CSV, append-only.** סוגי פעולה בקוד: `ADD_QTY`, `SET_QTY`, `NEW_ITEM`, `UNDO`. מחיקת מוצר (`DELETE_ITEM`) עדיין לא נכתבת, כי אין מחיקת מוצר בממשק. שורות קיימות לא נמחקות ולא נערכות. הקובץ נפרד מיומן הפעולות האחרונות.
- **אין יומן אירועים ב-IndexedDB.** ביקורת ושחזור אסון הם תפקיד קובץ הגיבוי החי בלבד (בדפדפן תומך).
- פעולת ספירה (מוצר + `counts` + יומן ביטול) נכתבת בטרנזקציית IndexedDB אחת. **בוצע** ב-`DBManager.saveCountAction`. ביטול ב-`saveUndo`.

---

## 6. מפת מודולים

### `src/app.js` — אתחול
בעת `DOMContentLoaded`: מאזיני `click` ו-`keydown` ב-capture שקוראים ל-`Sounder.unlock` → `createUI()` → רישום `beforeinstallprompt` → `init()` לכל מודול ב-`Modals` → `DBManager.init()` → `countSession.ensureMeta()` → `Catalog.loadFromDB()` → `countPrefs.load(Catalog.length())` → `inventory.loadFromDB()` → `logger.syncBackupStatus()` → `Modals.homeScreen.refresh()` → `Settings.init()` → `actionLog.loadFromDB()` → `statistic.init()`. אם המאגר לא נפתח, אלרט שהמאגר לא נפתח והאתחול נעצר. אם נפתח ושמירה בעלייה נכשלה, אלרט שהשמירה נכשלה.
הרשמת ה-Service Worker מנוטרלת בתנאי `&& false`.

### `src/UI.js`
`createUI()` בונה את האובייקט `UI` עם הפניות לפי id, מחולק לאזורים: `HOME`, `COUNTER`, `WIZARD_IMPORT`, `DASHBOARD`, ובנוסף `homeScreen`, `scanScreen`, `catalogLoading`, `homeHeader`, `countHeader`, `announcer`, `csvMappingModal`. הפונקציה רצה פעם אחת בטעינת המודול ופעם נוספת ב-app.js.
מודולים שומרים לעצמם `const UI = primaryUI.X` בזמן הטעינה.
`COUNTER.saveToFile` מצביע על `$('saveToFile')`. אין אלמנט כזה ב-`index.html`, ואין מאזין שמשתמש בהפניה. `catalogStatus` ו-`startScanLabel` נקראים עם `$()` מתוך `home.js`, לא דרך אובייקט ה-UI.

`src/state.js` — `getState(key)`, `setState(patch)`. המפתח הראשון: `backup`. ה-setter קורא לפונקציה של המפתח, ושם מתעדכן גם הכפתור במסך הבית.

### core
| קובץ | אחריות | API |
|---|---|---|
| `actions.js` | תזמור פעולות | `getItem(barcode)`, `getItemByName(name)`, `counterUpdated({item, qty, overwrite})`, `undoLast()`, `createItem(barcode)` |
| `catalog.js` | קטלוג + אינדקס ברקודים + ייחודיות מזהים | `load(items)` מוסיף וממזג (הכללים ב-`catalogMerge.js`), `loadFromDB()`, `clear()`, `deleteUncounted()`, `get(sku)`, `getByBarcode(barcode)` (מחזיר `undefined` אם אין), `set(item, toIndexed)` ליצירה בודדת, `searchByName(q)` (קורא ל-`matchItemsByName`), `getAll()`, `isEmpty()`, `length()` |
| `catalogDelete.js` | מי נשאר במחיקת קטלוג, וטקסט הסטטוס בבית | `splitCatalogDelete`, `catalogStatusText`, `catalogStatusMark` |
| `persistAlert.js` | אלרט אחיד לכישלון שמירה, ואלרט נפרד לפתיחת המאגר | `alertSaveFailed`, `alertDbOpenFailed` |
| `catalogMerge.js` | סיווג ייבוא, בלי דיאלוג | `classifyImport`, `resolveDuplicate`, `describeDuplicateChoice`, `hasIdentifier`, `skuKey` |
| `nameSearch.js` | חיפוש שם בלי דיאלוג | `normalizeName`, `matchItemsByName(items, query)`: שאילתה לא ריקה אחרי נרמול, האותיות ברצף. סדר: התאמה מלאה, תחילית, השאר. ריק — מערך ריק |
| `inventory.js` | רשימת הנספרים | `loadFromDB()`, `addItem(item)`, `has(sku)`, `remove(sku)`, `clear()`, `getAll()`, `length()` |
| `indexedDB.js` | עטיפת IndexedDB | `init` (ניסיון חוזר אחד), `isOpen`, `saveItemToCatalog`, `saveItemToCounts`, `saveCatalogItems` (בלי מחיקה), `saveCatalogImport` (מוצרים וסימון קובץ יחד), `commitCatalogDelete`, `saveCountAction` / `saveUndo` / `saveUndoLog` / `saveRestore` (טרנזקציה), `saveCatalogBulk` (מוחק וכותב מחדש), `getCatalog`, `getInventory`, `getUndoLog`, `getSystem`, `putSystem`, `saveCountMeta`, `commitSessionReset`, `saveHandle`, `getHandle`, `forgetHandle` |
| `logger.js` | גיבוי חי לקובץ | `setupLiveBackup()`, `reconnectBackup()`, `syncBackupStatus()`, `replaceBackup()`, `adoptBackupFile()`, `detach()`, `ensureReady()`, `addRow({action, sku, qty, itemName, barcode, barcode2, counted})` |
| `backupGap.js` | מצב גיבוי, סנאפשוט אחרי פער, ועצירה לפני פעולה | `backupStatusFromStore`, `needsSnapshot`, `shouldBlockAction` |
| `settings.js` | הגדרות ב-`localStorage` | `init`, `get`, `set`, `open` (פותח `Feedback.form`), `reloadDefault`. המפתחות: `continuousMode`, `maxTableSize`, `showTooltips`. מפתח לא מוכר נזרק בטעינה. «התראה על מוצר לא קיים» נשמרת דרך `countPrefs`, לא כאן. `showTooltips` כבוי מוסיף `tooltips-off` על `html` |
| `countPrefs.js` | דגל קובץ קטלוג + התראה על מוצר לא קיים | `alertOn()`, `load(catalogSize)`, `noteCatalogImported()`, `noteCatalogDeleted()`, `setAlert(value)`, `noteSessionReset({keepCatalog})` |
| `countSession.js` | ספירה פעילה: מזהה, פתיחה, מחיקה | `hasData()`, `hasCountData()`, `begin()`, `ensureMeta()`, `apply({keepCatalog})` |
| `countMeta.js` | כללי «יש נתונים» ומזהה חדש | `hasSessionData`, `hasCountData`, `createCountMeta` |
| `countMath.js` | חישוב כמות | `applyQty(prevQty, qty, overwrite)`, `packTotal(unitsPerPack, packs, loose)` |
| `undoLog.js` | כללי אורך היומן והביטול | `pushEntry`, `planUndo`, `undoEffect` |
| `skuId.js` | מק"ט פנימי, ייצוא, תווית, ברירת מחדל להתראה | `INTERNAL_SKU_PREFIX`, `createInternalSku`, `isInternalSku`, `skuForExport`, `productLabel`, `productChoiceLabel`, `barcodeForDisplay`, `unknownAlertOn` |
| `statistics.js` | מונים בדשבורד | `init`, `whenCount(delta)`, `catalogUpdated()` |
| `actionLog.js` | יומן הפעולות האחרונות | `push(entry)`, `replace(log)`, `dropSkus(skus)`, `get()`, `loadFromDB()` |

`Catalog.set` מעביר כל פריט ב-`_IdsManager`: sku שכבר בקטלוג פותח `Feedback.menu` (מזהה אחר, מזהה אוטומטי, או ביטול). ביטול מחזיר בלי לשמור ובלי שורת לוג. ייבוא קובץ לא עובר שם; הכפילויות שלו נשאלות ב-`Catalog.load`.

### services
| קובץ | אחריות |
|---|---|
| `csv.js` | `readFile` (מנסה UTF-8, ואם יש `\uFFFD` עובר ל-windows-1255), `process` (PapaParse: מפריד `,` או `;`, מירכאות כולל ירידת שורה, בדיקת מספר שדות לפי שורה לוגית), `toExport` (Papa.unparse, BOM, מק"ט פנימי ריק) |
| `excel.js` | `exportToExcel(items)` באמצעות מודול `xlsx` |
| `sounds.js` | `Sounder.success/error/warning`, צלילים שמסונתזים ב-WebAudio. `unlock` קורא ל-`resume` |
| `install.js` | כפתור התקנת PWA (`beforeinstallprompt`) |
| `restore.js` | `restoreFromBackup(file)`: משחזר ספירה מיומן הגיבוי. הכפתור בתפריט |
| `servicesManager.js` | אגרגטור `services = { excel, csv, Sounder }` |

### ui
| קובץ | אחריות |
|---|---|
| `modalsManager.js` | אוסף מודולי ה-ui ב-`Modals`: `import`, `duplicate`, `homeScreen`, `counterScreen` |
| `home.js` | מסך הבית: מעבר לספירה, חיבור גיבוי, טעינת CSV, ייצוא (בחירה ב-`Feedback.menu`), תפריט המבורגר, הגדרות, הוספת קטלוג ומחיקת קטלוג. `refresh` מעדכן את סטטוס הקטלוג לפי הגודל ולפי ההתראה, ואת תווית הכפתור הראשי. כפתור הגיבוי מתעדכן מ-`state.js`. התפריט נפתח רק מהבית: המבורגר בשמאל הכותרת, סגירה בהמבורגר, בלחיצה מחוץ לתפריט, ב-× וב-Escape. לחיצה בתוך התפריט שלא על כפתור פעולה משאירה אותו פתוח. לחיצה על פריט פעולה סוגרת אותו. `showHomeHeader` / `showCountHeader` מחליפים את תוכן הכותרת המשותפת |
| `counter.js` | מסך הספירה: מאזינים לשדות, `addInventory(overwrite)`, `renderTable(highlightTs)`, השלמה לשם מ-3 תווים. מחזיק את ה-sku הנבחר במשתנה מודול `sku`. `fillSelectedProduct` ממלא ברקוד ושם בכל בחירת מוצר. אנדו ורידו בכותרת, מימין. כפתור החזרה משמאל |
| `sessionActions.js` | פתיחת מסך, ספירה חדשה, סגירה ואיפוס, מחיקת קטלוג (`openCountScreen`, `startNewCount`, `closeAndReset`, `deleteCatalogFromMenu`). `downloadCsv` גם מייצוא מסך הבית. פתיחת הספירה והחזרה הביתה מחליפות כותרת |
| `wizardImport.js` | אשף ייבוא הקטלוג: קריאה → עיבוד → תצוגה מקדימה של 3 שורות → בחירת עמודות → `convertToObject` → `Catalog.load` |
| `duplicateBarcode.js` | בחירה בין כמה מוצרים, מברקוד או משם, דרך `Feedback.menu`. הכותרת לפי סוג החיפוש. כל כפתור: שם, ברקוד, ומק"ט של הקופה. מק"ט פנימי לא מוצג. ביטול מחזיר `undefined` |
| `announce.js` | כותב משפט לקריין המוסתר `#announcer` בסוף הדף. רמזי השגיאה של הספירה עוברים לשם. טוסטים של Feedback מוקראים על ידי הספרייה |

---

## 7. זרימות מידע

### אתחול
DOM → UI → init לכל מודול ui → IndexedDB → `countSession.ensureMeta` → טעינת הקטלוג מ-`catalog` store דרך `Catalog.set` (כל פריט עובר את `_IdsManager` ואת האינדוקס) → `countPrefs.load(Catalog.length())` → טעינת המלאי: לכל sku ב-`counts`, `inventory.addItem` רק אם המוצר קיים → `logger.syncBackupStatus` → רענון מסך הבית → הגדרות → טעינת יומן הביטול → סטטיסטיקה (סך `qty` של כל הנספרים). הסנאפשוט בחיבור גיבוי צריך את המלאי הטעון, ולכן בדיקת הגיבוי רצה אחריו.

### ייבוא קטלוג
`csvInput change` → `importModal.loadCatalog(file)` → דחיית קובץ מעל 50MB → אנימציית טעינה → `csv.readFile` → `csv.process` → `renderMappingUI` (בחירת עמודה למק"ט, ברקוד, ברקוד 2 ושם; ‎-1 = דלג, והשדה נשאר `undefined`. צ'קבוקס כותרת. בלי אף שדה ממופה האישור נשאר במודאל) → `waitForUserSelection` → אם הכותרת מסומנת שורה 0 יורדת → `convertToObject` (`trim` רק על עמודות שמופו) → `Catalog.load`: סינון שורה בלי מזהה, סיווג חדש/כפול (`catalogMerge.js`), דיאלוג אחד אם יש כפילויות, כתיבה רק של החדשים והמעודכנים, יחד עם סימון הקובץ, ב-`saveCatalogImport` בלי לגעת ב-`counts`. כישלון שמירה מחזיר את הזיכרון ופותח אלרט שהשמירה נכשלה. הצלחה: `countPrefs.noteCatalogImported` → טוסט → `statistic.catalogUpdated` → `homeScreen.refresh`. ביטול דיאלוג הסיכום מחזיר `null` והאשף יוצא לפני הרענון.

### סריקה והוספה (מצב רגיל)
1. Enter בשדה הברקוד → `actions.getItem(barcode)`:
   - ברקוד לא קיים → אם «התראה על מוצר לא קיים» דלוקה: צליל אזהרה וטופס (מק"ט, ברקוד, שם). בטופס, Enter בשדה מעביר לשדה הבא, ובשדה האחרון שולח ויוצר את המוצר. מק"ט שהושאר ריק מקבל מזהה פנימי. טופס שאושר בלי מק"ט, ברקוד ושם מחזיר את הפוקוס לשדה הברקוד ומציג «אין שום מידע על הפריט». אם ההתראה כבויה: המוצר נוצר מיד עם מזהה פנימי והברקוד שנסרק, בלי טופס ובלי טוסט. אחר כך `Catalog.set` שומר ל-IndexedDB, ורק אחרי הצלחה נרשם `NEW_ITEM`. טוסט «נוסף בהצלחה» יוצא רק אחרי יצירה מהטופס. כישלון שמירה מוציא את המוצר מהזיכרון ופותח אלרט. ברירת המחדל דלוקה אחרי טעינת קובץ, וכבויה בלי קובץ. הבחירה נשמרת עם הספירה ונמחקת באיפוס.
   - ברקוד ששייך לכמה מוצרים → `Modals.duplicate.go(items, 'barcode')` (`Feedback.menu`). ביטול עוצר בלי לבחור מוצר.
   - פריט אחד → מוחזר.
2. `itemUpdated(item)` → `fillSelectedProduct` ממלא שם וברקוד (הברקוד שנסרק, ואם הבחירה משם: `barcode` ואם הוא ריק אז `barcode2`), שומר `sku` במשתנה המודול, ומעביר פוקוס לשדה הכמות.
3. Enter בכמות או לחיצה על "הוסף" → `addInventory()`:
   - כמות לא מספרית, או 0 בהוספה: הפוקוס נשאר בכמות, בלי זיהוי ובלי כתיבה.
   - אם יש מוצר בזיכרון, הפעולה רצה עליו.
   - בלי מוצר בזיכרון: טקסט בברקוד רץ את `actions.getItem` (כמו Enter, כולל יצירת מוצר אם הברקוד לא מוכר). ברקוד ריק ושם מלא רץ את `getItemByName`. שניהם ריקים — מופיע «לא הוזן מוצר» מתחת לשדות, והפוקוס חוזר לברקוד.
   - הקלדה בשדה הברקוד או בשדה השם מוחקת את השדה השני ואת המוצר בזיכרון. מילוי אחרי בחירה לא נחשב הקלדה.
   - כמות שלילית (הוספה ודריסה) → אישור «כמות שלילית». 0 בדריסה ממשיך לאישור הדריסה.
   - `actions.counterUpdated` → אם הגיבוי `blocked`, דיאלוג תיקון לפני כל שינוי → עדכון `item.qty` בזיכרון → רשומה ב-`actionLog` → `inventory.addItem` → `saveCountAction` (catalog + counts + undo בטרנזקציה אחת; בכישלון הזיכרון חוזר אחורה ואלרט שהשמירה נכשלה) → לוג `ADD_QTY` → `statistic.whenCount` → צליל הצלחה.
4. `renderTable(entry.ts)` מציג את הפעולות האחרונות (ברקוד, שם, `newQty`). השורה של הפעולה הזו מקבלת `highlight-row`. השמות נכתבים ב-`textContent`.

### מצב תיקוף רציף (`continuousMode`)
אם `Settings.get('continuousMode') === true`, סריקת ברקוד (Enter בשדה) מוסיפה 1 מיד, בלי לעבור דרך שדה הכמות (`add1ToInventory`). לחיצה על «הוסף» מוסיפה את הכמות שבשדה. המפתח נשמר עם שאר ההגדרות ב-`localStorage` (`inventory_settings`). אין התראת סריקה כפולה.

### עדכון ידני (דריסה)
כפתור "עדכון ידני" → `addInventory(true)` → אישור "דרוס" → `counterUpdated({overwrite:true})` → `item.qty = qty` → לוג `SET_QTY`. כמות 0 בדריסה לא עוברת את דיאלוג «כמות שלילית».

### חיפוש לפי שם
הקלדה בשדה השם, מ-3 תווים, פותחת רשימה מתחת לשדה (`#nameSuggest`). אם החיפוש מחזיר מערך ריק, מופיעה מתחת לשדה השורה «לא נמצא פריט כזה». פחות מ-3 תווים אין רשימה ואין שורה. הבחירה מהרשימה ממלאת את פרטי המוצר. Enter בוחר את השורה המסומנת ברשימה. אם הרשימה סגורה, Enter מריץ את `Catalog.searchByName` גם על תו אחד או שניים: תוצאה אחת נבחרת. כמה תוצאות פותחות את תפריט הבחירה עם הכותרת «כמה מוצרים מתאימים לשם». שדה ריק משאיר את הפוקוס. אפס תוצאות פותחות אלרט «לא נמצא פריט כזה», והפוקוס חוזר לשם. סמל החיפוש בשדה מריץ את אותו חיפוש על הטקסט שבשדה, גם כשהרשימה פתוחה, בלי לבחור את השורה המסומנת. החיפוש מנרמל רווחים, ניקוד, גרשיים ואותיות סופיות, דורש שהאותיות יופיעו ברצף, ומסדר: התאמה מלאה, אחר כך שם שמתחיל במחרוזת, אחר כך השאר.

### סמלים בשדות הספירה
בשמאל שדה הברקוד סמל סריקה. לחיצה פותחת מסגרת «סריקת ברקוד» בלי גישה למצלמה ובלי פענוח. בשמאל שדה הכמות סמל מחשבון. נפתח כרטיס שמתחיל ב«יחידות»: לוח ספרות, והספרה הראשונה מחליפה את המספר שהוצג. «מארזים» מחשב יחידות במארז כפול מספר המארזים ועוד יחידות בודדות. שדה ריק נחשב 0. אם יש מארזים והיחידות במארז הן 0, האישור נשאר חסום. «אישור» כותב את המספר לשדה הכמות. «ביטול» סוגר בלי לשנות. ההוספה למלאי נשארת ב«הוסף למלאי».

### ייצוא
כפתור ייצוא → `Feedback.menu` (csv / excel). ביטול מחזיר `null` ולא מוריד קובץ. אם אין פריטים שנספרו, אלרט «אין מוצרים שנספרו» ואין קובץ. אחרת הבחירה מורידה את `inventory.getAll()` (**רק מה שנספר**) כ-CSV (`מקט,ברקוד,ברקוד 2,שם מוצר,כמות`) או XLSX. ה-CSV יורד דרך `downloadCsv`: `text/csv;charset=utf-8`, וה-URL משוחרר אחרי 1.5 שניות. אותו מסלול בייצוא שמתוך ספירה חדשה וסגירת ספירה. מק"ט שמתחיל ב-`$$__sf--` יוצא כעמודה ריקה. הברקוד נשאר.

### גיבוי חי
"חבר גיבוי חי" → `logger.setupLiveBackup`. אם הדפדפן לא תומך ב-`showSaveFilePicker`, אלרט «הדפדפן הזה לא תומך בגיבוי חי.» אם הסטטוס `live` אין עבודה. אם יש handle שמור: חיבור מחדש גם אם המצב `off`, מבקש הרשאה וקורא `BEGIN_COUNT`. מזהה תואם מחבר, ואם היה פער מוסיף סנאפשוט בסוף. מזהה שונה שואל אם להמשיך ולאמץ את מזהה הקובץ. אחרת: `showSaveFilePicker`, כתיבת כותרת, `BEGIN_COUNT`, ושורות `SET_QTY` למה שכבר נספר. כניסה למסך ספירה קוראת `reconnectBackup` רק כשהמצב אינו `off`. בעלייה `syncBackupStatus` בודק הרשאה בלי לבקש אותה, אחרי טעינת המלאי.
`addRow` אוסף שורות בזיכרון ומדליק `backupDirty`. הכתיבה לדיסק רצה בתור אחד, אחרי 1.5 שניות או 15 שורות, ב-append: `createWritable({ keepExistingData: true })`, `seek` לסוף הקובץ, ואז השורות.

### שחזור
`restoreFromBackup(file)`: אם יש נתוני ספירה, אזהרה ואיפוס שמשאיר קטלוג. אחר כך כמויות מתאפסות, והשורות רצות לפי הסדר כולל `UNDO` ו-`REDO`. מוצר חסר נוצר מהשורה בלי דיאלוג. מק"ט זהה עם חפיפת ברקוד כלשהי נחשב לאותו מוצר. בלי חפיפה נפתח תפריט: שני מוצרים, דילוג, או דריסה. ביטול התפריט דורס. בסוף מזהה הספירה נלקח מהקובץ, והקובץ מחובר כגיבוי חי. יומן הביטול לא נבנה מהקובץ.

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
4. **ברקוד משותף.** תוקן: `duplicateBarcode.js` פותח `Feedback.menu`, ו-`Modals.duplicate` פעיל. ביטול לא בוחר מוצר.
5. **ברקוד חדש בטופס היצירה.** תוקן: `createItem` מקבל את הברקוד שנסרק כברירת מחדל בשדה.
6. **`createItem`.** תוקן: `trim` על השדות, הטוסט משתמש ב-`productLabel`, וביטול של `_IdsManager` מחזיר `null` בלי שורת `NEW_ITEM`.
7. **ייבוא קטלוג מייבא את שורת הכותרת כמוצר.** תוקן: באשף צ'קבוקס, ברירת מחדל לדלג על השורה הראשונה. אין ניחוש לפי מילים.
8. **ייבוא קטלוג כשכבר קיים קטלוג:** תוקן בנתיב הייבוא. נכתבים רק פריטים חדשים או מעודכנים, `counts` לא נמחק, וכפילות נשאלת בדיאלוג אחד. `inventory.addItem` מתעלם ממוצר חסר שנשאר ב-`counts` מנתונים ישנים.
9. **אשף הייבוא ב-`index.html`:** תוקן. המודאל נפתח ונסגר עם `hidden`. מאזיני `active` הוסרו.
10. **הגדרות.** תוקן: `Settings.open` שומר את הערך השטוח ש-`Feedback.form` מחזיר, כולל `continuousMode`. «התראה על מוצר לא קיים» נשמרת ב-`countPrefs` (`system.unknownProductAlert`). הצ'קבוקס «התראה בתיקוף כפול» הוסר; מפתח ישן ב-`localStorage` נזרק בטעינה.
11. **כפתור הגיבוי.** תוקן: הוא משקף את `state.backup` (`off` / `blocked` / `live`) ונשאר על המסך.
12. **«הוסף» בלי Enter בברקוד.** תוקן: אם אין מוצר בזיכרון, `itemForAdd` מזהה לפי הברקוד שבשדה, או לפי השם אם הברקוד ריק. הקלדה בשדה מבטלת את המוצר בזיכרון.
13. **חיפוש בשם עם 0 תוצאות.** תוקן: רשימה ריקה פותחת אלרט «לא נמצא פריט כזה». Enter מחפש גם מתו אחד.
14. **כמות 0.** תוקן: 0 בהוספה לא נכתב והפוקוס נשאר בכמות. 0 בדריסה ממשיך לאישור הדריסה. רק כמות שלילית מבקשת «כמות שלילית».
15. **אחוז התקדמות.** תוקן: קטלוג ריק מציג `0%`.
16. **שחזור מיומן הגיבוי.** תוקן: מאפס כמויות, מריץ גם `UNDO` ו-`REDO`, יוצר מוצר חסר בלי דיאלוג, ובודק חפיפה על כל הברקודים.
17. **כתיבה לקובץ הגיבוי.** תוקן: תור אחד, והקוד מוסיף שורות בסוף (`seek`). Chrome עדיין מעתיק את הקובץ לקובץ swap ומחליף אותו בסגירה.
18. **`reconnectBackup`.** תוקן: החיבור משתמש ב-handle שבמודול וב-IndexedDB.
19. **הצגת שם מוצר.** תוקן: `renderTable` וטבלת האשף כותבים ב-`textContent` / `innerText`. אין `innerHTML` של נתוני משתמש ב-`src/`.
20. **טבלת האחרונים** נשמרת ב-`undo` ונטענת ברענון. ביטול: סמל בכותרת הספירה, או Ctrl+Z כשהפוקוס לא בשדה קלט. ביצוע מחדש: סמל בכותרת, או Ctrl+Y.
21. **AudioContext.** תוקן: כל `click` וכל `keydown` במסמך קוראים ל-`Sounder.unlock` ב-capture, לפני ה-handler. נגיעה במסך מגיעה כ-`click`, בלי מאזין `touch` נפרד. אם ההקשר תלוי, `resume` מתחיל בתוך המחווה. הניגון ממתין לאותו `resume` אם ההקשר עדיין תלוי.
22. **ייצוא CSV ממסך הבית.** תוקן: אותו `downloadCsv` כמו בספירה חדשה ובסגירה — `text/csv;charset=utf-8`, שחרור ה-URL אחרי 1.5 שניות.

### חסר / לא ממומש
- מצלמה לסריקה: סמל בשדה הברקוד פותח מסגרת בלבד. אין פנייה למצלמה ואין פענוח.
- מודאלים סטטיים ישנים הוסרו; נשאר `csvMappingModal` לייבוא. שאר הדיאלוגים — Feedback.
- מצב "ללא קטלוג": בלי קובץ קטלוג ברירת המחדל היא בלי התראה, וברקוד לא מוכר נכנס עם מק"ט פנימי. אם ההתראה דלוקה ואין קטלוג, שורת הבית אומרת שברקוד לא מוכר יפתח טופס יצירה.
- כמויות עשרוניות (משקל): `parseInt` חותך.

---

## 10. מוסכמות קוד

- **שפה:** הערות, הודעות למשתמש וקומיטים בעברית. שמות מזהים באנגלית.
- **מודולים:** כל מודול מייצא אובייקט אחד עם API (`export const Catalog = {...}`). מצב פרטי במשתנים ברמת המודול, או בשדות `#private` במחלקה.
- **טיפוסים:** JSDoc (`/**@type {item} */`), עם `checkJs`, `noImplicitAny` ו-`strictNullChecks`.
- **DOM:** דרך `$('id')` ו-`el.whenClick(...)` / `el.when('event', ...)` מ-short.js. גישה לאלמנטים דרך `UI.js`. חריג: `home.js` קורא את `catalogStatus` ואת `startScanLabel` עם `$()` ישיר.
- **דיאלוגים:** רק דרך `Feedback` (Promise-based, באמצעות `await`). לא להוסיף מודאלים סטטיים חדשים ל-HTML.
- **צלילים:** `Sounder.success()` לפעולה תקינה, `.warning()` לדרישת תשומת לב, `.error()` לכישלון.
- **הצגה/הסתרה:** `.active` למסכים, `.hidden` ב-frame.css למודאל מיפוי ועוד.
- `.gitignore` לא מסתיר עוד `*.md` (שינוי §2.3 ב-`PLAN.md`).

---

## 11. איפה לחפש מה

| שאלה | קובץ |
|---|---|
| מה המשתמש רואה, ואיך לכתוב טסט מסך | `tests/e2e/README.md`. רק לפני טסט מסך או כשצריך את הממשק |
| מה קורה בסריקה | `src/ui/counter.js` → `src/core/actions.js` |
| איך מוצר נכנס לקטלוג / ייחודיות sku | `src/core/catalog.js` (`set`, `_IdsManager`); ייבוא ב-`catalogMerge.js` |
| פתיחה, ספירה חדשה, סגירה ואיפוס | `src/ui/sessionActions.js`, `src/core/countSession.js`, `src/core/countMeta.js` |
| התראה על מוצר לא קיים | `src/core/countPrefs.js`, `src/core/skuId.js` (`unknownAlertOn`) |
| מה נשמר ברענון | `src/core/indexedDB.js` |
| גיבוי לקובץ | `src/core/logger.js`, כללי הפער ב-`src/core/backupGap.js` |
| סטטוס גיבוי ושאר מצבי המערכת | `src/state.js` |
| ייבוא CSV | `src/ui/wizardImport.js` + `src/services/csv.js` |
| הגדרות | `src/core/settings.js` (`defaultSettings`, `designSettings`, מפתחות `continuousMode`, `maxTableSize` ו-`showTooltips`). «התראה על מוצר לא קיים» לא כאן ב-`localStorage` אלא ב-`countPrefs.js` |
| אחרונים בטבלה וביטול | `src/core/actionLog.js`, `src/core/undoLog.js`, `src/ui/counter.js` |
| מבנה אובייקט UI וטיפוס item | `doc/global.d.ts` |
| רשימת משימות של המפתח | `משימות.txt` |
| רעיונות מוצר / מתחרים / רישוי | `ai/שיפורים והערות.md`, `ai/תשתית מסחרית.md` |
