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

- **אין build, אין npm, אין bundler.** קבצי JS הם ES Modules שנטענים ישירות בדפדפן.
- ההרצה היא דרך `G:\dev\הפעל סופר מלאי.bat`: שרת `python -m http.server 8000` ש**שורש השרת שלו הוא `G:\dev`** (תיקיית האב), לא תיקיית הפרויקט.
  - ה-bat פותח את `newIndex.html`, לא את `index.html` (ראו סעיף 9).
- הכתובת היא `http://localhost:8000/סופר מלאי/index.html` (או `newIndex.html`). **שם תיקיית הפרויקט בעברית** ב-URL, ב-imports וב-`sw.js` — סיכון לקידוד, לשרתים שונים ול-PWA; טיפול מתוכנן ב-`PLAN.md` (שלב תשתית).
- דפדפן יעד בפועל: Chrome / Edge בדסקטופ. גיבוי חי (File System Access API) עובד רק שם.
- בדיקת טיפוסים: `jsconfig.json` עם `checkJs: true`. הטיפוסים מוגדרים ב-JSDoc ובקבצי `doc/*.d.ts`.
- אין בדיקות אוטומטיות.

### תלויות חיצוניות — מחוץ לתיקיית הפרויקט

הפרויקט **אינו עצמאי**: הוא טוען ספריות מתיקיות אחיות ב-`G:\dev`, באמצעות נתיבים יחסיים `../`.
שלוש מהן הן ספריות פרטיות של המפתח עצמו.

| ספרייה | נתיב שהקוד מבקש | מה היא | מצב |
|---|---|---|---|
| `short.js` | `../lib/short.js` (script רגיל, גלובלי) | עזרי DOM: `$`, `$$`, `$1`, ו**הרחבת prototype** של `HTMLElement`/`EventTarget`/`NodeList` (`whenClick`, `when`, `addClass`, `removeClass`, `toggleClass`, `attr`, `into`, `sendInput`) | קיים |
| Feedback | `../../../ספריית פידבק/Feedback.js` (מתוך `js/**`) ו-`../ספריית פידבק/Feedback.css` | ספריית דיאלוגים וטוסטים (`@simcha-adler/feedback-ui` v1.3.0) | **הנתיב לא קיים.** הקבצים נמצאים כעת ב-`ספריית פידבק/src/feedback.js` וב-`dist/feedback.js` / `dist/feedback.css` |
| frame.css | `../lib/frame.css` | ספריית CSS של המפתח (משתנים, רכיבים, utilities) | קיים. המקור המתוחזק ב-`G:\dev\lib\work\frame` |
| SheetJS | `../lib/xlsx.full.min.js` | ייצוא XLSX, חושף `window.XLSX` | קיים |

ה-API של Feedback בפועל (גרסה 1.3.0): `alert`, `confirm({confirmBtn, cancelBtn})`, `prompt`, `menu({buttons, cancelBtn})`, `form({fields})`, `selector`, `closeAll`, `toast.success|info|error|warning`.
- `confirm` **לא** מקבל `buttons`. הקוד הקיים מעביר `buttons` ל-`confirm`, והן מתעלמות ומוצגים כפתורי ברירת מחדל.
- `menu` מחזיר `null` בביטול (לא `'cancel'`).
- `form` מחזיר אובייקט שטוח `{ [field.name]: value }`, או `null` בביטול.
- `doc/FeedbackDoc.d.ts` הוא תיעוד ישן של הספרייה ואינו מעודכן.

---

## 3. מבנה התיקיות

```
סופר מלאי/
├── index.html            ← HTML ראשי "מלא" (כל המודאלים הסטטיים). משתמש ב-lib.css + style.css + frame.css
├── newIndex.html         ← HTML חלופי בעיצוב חדש על frame.css + newStyle.css. זה מה שה-bat פותח
├── index100.html, a1..a4.css   ← ניסויי עיצוב (4 ערכות נושא). לא בשימוש
├── style.css, lib.css    ← CSS ישן (lib.css = ספריית utilities ראשונה)
├── newStyle.css          ← CSS ייעודי לאפליקציה בעיצוב החדש
├── manifest.json         ← PWA manifest
├── sw.js                 ← Service Worker (ההרשמה שלו כבויה, ראו סעיף 8)
├── assest/               ← אייקונים (השם עם שגיאת כתיב במקור; הנתיבים בקוד תואמים לה)
├── doc/
│   ├── global.d.ts       ← טיפוס `item` ומבנה האובייקט `UI`
│   ├── shortDoc.d.ts     ← טיפוסים של short.js
│   └── FeedbackDoc.d.ts  ← טיפוסים ישנים של Feedback
├── js/
│   ├── app.js            ← נקודת כניסה, סדר אתחול
│   ├── UI.js             ← רישום מרכזי של הפניות לאלמנטים ב-DOM
│   ├── מבנה.txt          ← תיאור הארכיטקטורה המיועדת, בכתב ידו של המפתח
│   ├── core/             ← לוגיקה ונתונים
│   ├── services/         ← שירותים כלליים (CSV, Excel, צלילים, התקנה, שחזור)
│   └── ui/               ← חיבור בין DOM ללוגיקה, לפי מסך / מודאל
├── ai/                   ← היסטוריית שיחות עם AI (רעיונות, השוואת מתחרים, תשתית רישוי). לא מפרט מחייב
├── היסטוריית קבצים/      ← גרסאות ישנות (ב-.gitignore). לא בשימוש
└── משימות.txt            ← רשימת משימות ובאגים שהמפתח רשם
```

---

## 4. ארכיטקטורה מיועדת (לפי `js/מבנה.txt`)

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
- `sku` (מק"ט) הוא **המזהה הייחודי**. אם אין, נוצר מזהה אקראי בן 6 תווים.
- `barcode` ו-`barcode2` אינם ייחודיים. ברקוד אחד יכול להצביע על כמה מוצרים.
- `qty` היא **הכמות שנספרה**, והיא נשמרת על אובייקט המוצר עצמו שבקטלוג.

### תפקידי נתונים (לא "ארבעה מקומות")

המערכת מחזיקה **תפקידים** שונים; חלקם בזיכרון, חלקם ב-IndexedDB, חלקם רק בממשק. זה לא ארבעה מקורות אמת מתחרים:

| תפקיד | איפה | למה |
|---|---|---|
| **קטלוג הספירה** (מוצרים + `qty` + אינדקס ברקודים) | `catalog` (+ `barcodeIndex`) | מקור האמת **בזמן שהאפליקציה רצה** |
| **אינדקס "נספר"** | `inventory` — `Map<sku, item>` עם **הפניה** לאובייקט בקטלוג | לדעת במהירות מי כבר נספר (כמו שדה בוליאני על טבלה, אבל `Map` נפרד כדי לא לסרוק את כל הקטלוג). הכמות עצמה על האובייקט בקטלוג |
| **תצוגה — אחרונים** | `lasters` | טבלת אחרונים במסך; נוחות UI בלבד, מתאפס ברענון |
| **התמדה לרענון** | IndexedDB `catalog` + `counts` | שחזור לזיכרון אחרי סגירת/רענון הדף |
| **תיעוד ושחזור אסון** | קובץ הגיבוי החי (CSV) | append-only; **לא** קובע מצב בזמן ריצה רגיל |

**סדר מקור האמת (התנהגות מתוכננת):**
1. **בזמן ריצה** — הזיכרון (`catalog` + `inventory` + `lasters`) קובע. כל ספירה מעדכנת קודם את הזיכרון, ואז נשלחת כתיבה ל-IndexedDB וללוג (אם מחובר).
2. **רענון דף** — טעינה מ-IndexedDB לזיכרון (`Catalog.loadFromDB` → `inventory.loadFromDB`).
3. **מחיקת מטמון / תקלה ב-IndexedDB** — שחזור מהלוג (`restoreFromBackup`), לא "התאמה" ביניים בין לוג ל-IDB בזמן עבודה שוטפת.

הבעיה במימוש הנוכחי היא לא הרעיון של תפקידים נפרדים, אלא **פעולות שלא מסנכרנות את כל התפקידים יחד** (למשל ייבוא קטלוג עם `saveCatalogBulk` בלי לנקות/לעדכן `counts` — באג 8 בסעיף 9). ראו גם `PLAN.md` לאיחוד אפשרי במודל העתידי.

### מבני זיכרון (runtime)
| מבנה | קובץ | מבנה נתונים | תפקיד |
|---|---|---|---|
| `catalog` | `core/catalog.js` | `Map<sku, item>` | קטלוג הספירה — מקור האמת בזמן ריצה |
| `barcodeIndex` | `core/catalog.js` | `Map<barcode, item[]>` | חיפוש לפי ברקוד (כולל barcode2) |
| `inventory` | `core/inventory.js` | `Map<sku, item>` | אינדקס פריטים שנספרו (הפניה לאותו אובייקט בקטלוג) |
| `lasters` | `core/lasters.js` | מערך sku | אחרונים לתצוגה בלבד; מתאפס ברענון |
| `settings` | `core/settings.js` | אובייקט | ב-`localStorage` תחת `inventory_settings` |
| סטטיסטיקה | `core/statistics.js` | מונים | מספר פריטים שנספרו, סך כמות, אחוז התקדמות (נספרו / גודל קטלוג) |

### IndexedDB — `InventoryAppDB`, גרסה 2 (`core/indexedDB.js`)
| store | key | value | תוכן |
|---|---|---|---|
| `catalog` | `sku` (keyPath) | אובייקט `item` מלא, **כולל qty** | מראה של הקטלוג בזיכרון לשחזור אחרי רענון |
| `counts` | sku (key חיצוני) | `null` (ערך ריק מכוון) | **רק רשימת מזהים** שנספרו — מימוש תקף של "מקבץ מפתחות": `put(null, sku)` + `getAllKeys()` ב-`getInventory`. הכמות נשמרת ב-`catalog`, לא כאן |
| `system` | `'backup_file_handle'` | `FileSystemFileHandle` | הקובץ של הגיבוי החי |

ה-IndexedDB הוא **מראה להתמדה בין רענונים**, לא מקור החלטות בזמן שהמשתמש סופר.

### קובץ גיבוי חי (CSV על הדיסק) — `core/logger.js`
- נוצר דרך `showSaveFilePicker`. ה-handle נשמר ב-IndexedDB.
- כותרת: `תאריך,שעה,פעולה,מקט,כמות,ברקוד,שם_מוצר`
- כל פעולה מוסיפה שורה. סוגי הפעולות: `ADD_QTY`, `SET_QTY`, `NEW_ITEM`.
- יומן append-only: **תיעוד חיצוני + שחזור** אחרי אובדן IndexedDB. **לא** משמש לבניית מצב חי בזמן ספירה שוטפת (אין קריאה חוזרת מהקובץ בעלייה רגילה).
- אם לא חובר קובץ, **שום דבר לא נרשם** ביומן.

### אין מושג של "ספירה" (session)
אין ישות של "ספירה" עם תאריך התחלה וסיום. הכמויות מצטברות על הקטלוג ללא הגבלת זמן. "התחל ספירה חדשה" רק מחליף מסך ולא מאפס דבר. אין דרך לאפס ספירה מתוך הממשק.

---

## 6. מפת מודולים

### `js/app.js` — אתחול
בעת `DOMContentLoaded`: `createUI()` → רישום `beforeinstallprompt` → `init()` לכל מודול ב-`Modals` → `DBManager.init()` → `Catalog.loadFromDB()` → `inventory.loadFromDB()` → `Modals.homeScreen.refresh()` → `Settings.init()` → `statistic.init()`.
הרשמת ה-Service Worker מנוטרלת בתנאי `&& false`.

### `js/UI.js`
`createUI()` בונה את האובייקט `UI` עם הפניות לפי id, מחולק לאזורים: `HOME`, `COUNTER`, `WIZARD_IMPORT`, `ADD_ITEM`, `SETTINGS`, `DASHBOARD`. הפונקציה רצה פעם אחת בטעינת המודול ופעם נוספת ב-app.js.
מודולים שומרים לעצמם `const UI = primaryUI.X` בזמן הטעינה.
חלק מה-id-ים לא קיימים ב-HTML כלשהו, ולכן ההפניה היא `null` (ראו סעיף 9).

### core
| קובץ | אחריות | API |
|---|---|---|
| `actions.js` | תזמור פעולות | `getItem(barcode)`, `getItemByName(name)`, `counterUpdated({item, qty, overwrite})`, `createItem(barcode)` |
| `catalog.js` | קטלוג + אינדקס ברקודים + ייחודיות מזהים | `load(items)`, `loadFromDB()`, `get(sku)`, `getByBarcode(barcode)`, `set(item, toIndexed)`, `searchByName(q)` (לפחות 3 תווים, חיפוש חלקי), `getAll()`, `isEmpty()`, `length()` |
| `inventory.js` | רשימת הנספרים | `loadFromDB()`, `addItem(item)`, `clear()`, `getAll()`, `length()` |
| `indexedDB.js` | עטיפת IndexedDB | `init`, `saveItemToCatalog`, `saveItemToCounts`, `saveCatalogBulk` (מוחק את כל ה-store וכותב מחדש), `getCatalog`, `getInventory`, `saveHandle`, `getHandle` |
| `logger.js` | גיבוי חי לקובץ | `setupLiveBackup()`, `reconnectBackup()`, `hasBackup()` (אסינכרוני), `addRow({action, sku, qty, itemName, barcode})` |
| `settings.js` | הגדרות | `init`, `get`, `set`, `open` (פותח `Feedback.form`), `reloadDefault`, `fill` |
| `statistics.js` | מונים בדשבורד | `init`, `whenCount(delta)`, `catalogUpdated()` |
| `lasters.js` | תור הפריטים האחרונים | `push(sku)`, `get()` |

`catalog._IdsManager`: כשנכנס פריט עם sku שכבר קיים, נפתח `Feedback.menu` לכל התנגשות ומציע להקליד מזהה אחר, ליצור מזהה אוטומטי, או לבטל.

### services
| קובץ | אחריות |
|---|---|
| `csv.js` | `readFile` (מנסה UTF-8, ואם יש `\uFFFD` עובר ל-windows-1255), `process` (פירוק לטבלה דו-ממדית + בדיקה שבכל השורות אותו מספר עמודות), `toExport` (CSV עם BOM) |
| `excel.js` | `exportToExcel(items)` באמצעות `window.XLSX` |
| `sounds.js` | `Sounder.success/error/warning`, צלילים שמסונתזים ב-WebAudio |
| `install.js` | כפתור התקנת PWA (`beforeinstallprompt`) |
| `restore.js` | `restoreFromBackup(file)`: משחזר מיומן הגיבוי. **לא מחובר לשום כפתור** |
| `servicesManager.js` | אגרגטור `services = { excel, csv, Sounder }` |

### ui
| קובץ | אחריות |
|---|---|
| `modalsManager.js` | אוסף מודולי ה-ui ב-`Modals`. רשומים בפועל: `import`, `homeScreen`, `counterScreen`. `duplicate`, `addItem`, `doubleScan` בהערה |
| `home.js` | מסך הבית: מעבר לספירה, חיבור גיבוי, טעינת CSV, ייצוא (בחירה ב-`Feedback.menu`), תפריט המבורגר, הגדרות. `refresh` מעדכן את סטטוס הקטלוג והגיבוי |
| `counter.js` | מסך הספירה: מאזינים לשדות, `addInventory(overwrite)`, `renderTable()`. מחזיק את ה-sku הנבחר במשתנה מודול `sku` |
| `wizardImport.js` | אשף ייבוא הקטלוג: קריאה → עיבוד → תצוגה מקדימה של 3 שורות → בחירת עמודות → `convertToObject` → `Catalog.load` |
| `duplicateBarcode.js` | בחירה בין כמה מוצרים שחולקים ברקוד. **שבור** (ראו סעיף 9) |

---

## 7. זרימות מידע

### אתחול
DOM → UI → init לכל מודול ui → IndexedDB → טעינת הקטלוג מ-`catalog` store דרך `Catalog.set` (כל פריט עובר את `_IdsManager` ואת האינדוקס) → טעינת המלאי: לכל sku ב-`counts`, `inventory.addItem(Catalog.get(sku))` → רענון מסך הבית → הגדרות → סטטיסטיקה (סך `qty` של כל הנספרים).

### ייבוא קטלוג
`csvInput change` → `importModal.loadCatalog(file)` → `csv.readFile` → `csv.process` → `renderMappingUI` (בחירת עמודה לכל שדה; ‎-1 = דלג) → `waitForUserSelection` (Promise שמחכה לאישור או ביטול) → `convertToObject` (כל שורה הופכת ל-`{sku,name,barcode,barcode2:'',qty:0}`, **כולל שורת הכותרת**) → `Catalog.load` (לכל פריט `set`, ואז `saveCatalogBulk` שמוחק את ה-store ושומר את הכל) → `homeScreen.refresh`.

### סריקה והוספה (מצב רגיל)
1. Enter בשדה הברקוד → `actions.getItem(barcode)`:
   - ברקוד לא קיים → צליל אזהרה → `createItem()` → `Feedback.form` (מק"ט, ברקוד, שם) → `Catalog.set(item, true)` → לוג `NEW_ITEM`.
   - ברקוד ששייך לכמה מוצרים → `Modals.duplicate.go(items)` (שבור כרגע).
   - פריט אחד → מוחזר.
2. `itemUpdated(item)` → מילוי שם וברקוד, שמירת `sku` במשתנה המודול, פוקוס לשדה הכמות.
3. Enter בכמות או לחיצה על "הוסף" → `addInventory()`:
   - בלי `sku` נבחר → פוקוס חוזר לברקוד (גם אם הוקלד ברקוד בלי Enter).
   - כמות ≤ 0 → אישור.
   - `actions.counterUpdated` → עדכון `item.qty` → לוג `ADD_QTY` → `inventory.addItem` → שמירה ל-`catalog` ול-`counts` ב-IDB → `lasters.push` → `statistic.whenCount` → צליל הצלחה.
4. `renderTable(sku)` מציג את הפריטים האחרונים, והפריט הנוכחי מודגש.

### מצב תיקוף רציף (`ratsif`)
אם `Settings.get('ratsif') === true`, סריקת ברקוד מוסיפה 1 מיד, בלי לעבור דרך שדה הכמות (`add1ToInventory`). הקוד קיים, אבל אין דרך להפעיל את ההגדרה (ראו סעיף 9).

### עדכון ידני (דריסה)
כפתור "עדכון ידני" → `addInventory(true)` → אישור "דרוס" → `counterUpdated({overwrite:true})` → `item.qty = qty` → לוג `SET_QTY`.

### חיפוש לפי שם
Enter בשדה השם → `Catalog.searchByName` (מינימום 3 תווים) → אם נמצא פריט אחד בדיוק, הוא נבחר. כמה פריטים → מודאל הכפילות (שבור). אף פריט → לא קורה כלום. השלמה אוטומטית לא ממומשת.

### ייצוא
כפתור ייצוא → `Feedback.menu` (csv / excel) → `inventory.getAll()` (**רק מה שנספר**) → CSV (`מקט,ברקוד,ברקוד 2,שם מוצר,כמות`) או XLSX.

### גיבוי חי
"חבר גיבוי חי" → `logger.setupLiveBackup` → אם יש handle שמור: `reconnectBackup` (בקשת הרשאה). אחרת: `showSaveFilePicker`, כתיבת כותרת ושמירת ה-handle. בכל כניסה למסך ספירה נקרא `reconnectBackup`.
כל `addRow` פותח `createWritable({keepExistingData:true})`, מדלג לסוף הקובץ, כותב שורה וסוגר. הכתיבות אינן מסודרות בתור.

### שחזור (לא מחובר לממשק)
`restoreFromBackup(file)`: קריאת יומן → `inventory.clear()` → הרצה כרונולוגית של NEW_ITEM / ADD_QTY / SET_QTY → `saveCatalogBulk` → `saveItemToCounts` לכל נספר.

---

## 8. PWA ואופליין

- `manifest.json`: RTL, עברית, standalone. אייקון 192 מוצהר בטעות כ-`128x128`.
- `sw.js`: cache-first, `CACHE_NAME = 'inventory-app-v1.2'`, ניקוי caches ישנים ב-activate.
  - ההרשמה ב-app.js כבויה (`&& false`), ונתיב ההרשמה `'../sw.js'` שגוי (צריך `./sw.js`).
  - הרשימה `urlsToCache` מכילה קבצים שלא קיימים (`./lib/*`, `addNewItem.js`, `doubleScan.js`, `xslx` עם שגיאת כתיב), ולא מכילה את הספריות האמיתיות שב-`../`.
  - `cache.add` רץ בלולאה בלי `await` ובלי `waitUntil` אמיתי, כך שכישלונות נבלעים ו-install "מצליח" עם cache חלקי.

---

## 9. מצב נוכחי: מה שבור (חשוב לקרוא לפני כל שינוי)

### חוסם עלייה — האפליקציה לא נטענת כרגע
1. **נתיב Feedback שגוי.** כל המודולים מייבאים `../../../ספריית פידבק/Feedback.js`, שאינו קיים (הספרייה עברה ל-`src/` ול-`dist/`). כישלון import סטטי מפיל את כל גרף המודולים. גם `Feedback.css` אינו קיים בנתיב המבוקש.
2. **`ui/modalsManager.js` מייבא קבצים שנמחקו**: `./addNewItem.js`, `./doubleScan.js`.
3. **`home.js` מצפה לאלמנטים שלא קיימים ב-`index.html`**: `exportBtn`, `openHamburgerBtn`, `closeHamburgerBtn`, ולכן `init` נופל על `null`. ב-`newIndex.html` הם קיימים, אבל חסר שם `loadCatalogArea` (נופל ב-`refresh`), ו-`installAppBtn` מופיע פעמיים (id כפול).

### באגים לוגיים
4. **מודאל ברקוד כפול שבור:** `duplicateBarcode.js` קורא ל-`primaryUI.DUPLICATEֹֹ_BARCODES`. בשם המפתח יש תווי ניקוד נסתרים, והאזור הזה לא מוגדר ב-UI.js. בנוסף `Modals.duplicate` נמצא בהערה, ולכן `actions.getSpecItem` נופל בכל ברקוד משותף.
5. **ברקוד חדש לא עובר לטופס היצירה:** `getSpecItem` קורא ל-`createItem()` בלי הברקוד שנסרק.
6. **`createItem`:** ניקוי הרווחים (`forEach(val => val = ...)`) לא משפיע על הנתונים. הטוסט משתמש במשתנה `name` שלא מוגדר (בפועל `window.name`, ריק). אם המשתמש מבטל את `_IdsManager`, הפריט עדיין מוחזר ונרשם בלוג.
7. **ייבוא קטלוג מייבא את שורת הכותרת כמוצר.**
8. **ייבוא קטלוג כשכבר קיים קטלוג:** כל sku קיים פותח דיאלוג התנגשות, כלומר אלפי דיאלוגים. `barcodeIndex` לא מתאפס ונוצרות כפילויות. `saveCatalogBulk` מוחק מה-IDB את הכמויות שנספרו, בזמן שבזיכרון הן נשארות. ב-`counts` נשארים sku-ים ש-`Catalog.get` יחזיר עבורם `undefined`, ו-`inventory.addItem(undefined)` יקרוס ברענון הבא.
9. **אשף הייבוא ב-`index.html`:** המודאל מוצג באמצעות `remove('hidden')`, אבל ב-`style.css` הוא מופיע רק עם `.active`. גם המאזינים הקבועים ב-`loadListeners` משתמשים ב-`active`. שני HTML-ים, שתי מוסכמות.
10. **הגדרות לא נשמרות:** `Settings.open` קורא `res[key].name`, אבל `Feedback.form` מחזיר `{key: value}`. בפועל אף הגדרה לא משתנה, ולכן גם מצב התיקוף הרציף לא ניתן להפעלה. מודאל ההגדרות הסטטי ב-HTML כבר לא בשימוש. `warnOnDoubleScan` לא משמש בשום מקום.
11. **`home.refresh`:** `if (logger.hasBackup())` בודק Promise, שתמיד truthy. כפתור "חבר גיבוי" מוסתר תמיד.
12. **Enter בשדה ברקוד בלי Enter / לחיצה על "הוסף" אחרי הקלדת ברקוד:** הפריט לא מאותר, והפוקוס חוזר לשדה הברקוד.
13. **חיפוש בשם עם 0 תוצאות** מחזיר `undefined` בשקט, בלי הודעה.
14. **כמות 0 בדריסה** מבקשת אישור "כמות שלילית", למרות ש-0 היא כמות לגיטימית.
15. **אחוז התקדמות** מציג `NaN%` כשהקטלוג ריק (חילוק ב-0).
16. **יומן הגיבוי לא ניתן לשחזור תקין:** `addRow` כותב `, "sku"` (רווח לפני המירכאה). ב-parser ה-`replace` של המירכאות רץ לפני ה-`trim`, ולכן ה-sku המשוחזר הוא `"123` ולא תואם לקטלוג. בנוסף `restore` לא מאפס את `qty` שעל פריטי הקטלוג לפני הרצת היומן (הכמויות מוכפלות), לא ממתין ל-`Catalog.set` האסינכרוני, ומתעלם מ-`barcode2`.
17. **כתיבה לקובץ הגיבוי:** אין תור. סריקות מהירות פותחות כמה `createWritable` במקביל על אותו קובץ, מה שעלול לגרום לשגיאות או לאובדן שורות. כל כתיבה מעתיקה את כל הקובץ לקובץ swap, ולכן היא מאטה ככל שהקובץ גדל.
18. **`reconnectBackup`:** הבדיקה `window.fileHandle` חסרת משמעות (כפי שמציינת ההערה בקוד).
19. **XSS / שבירת תצוגה:** `renderTable` ותצוגת האשף מכניסים שמות מוצרים ותוכן CSV דרך `innerHTML`.
20. **טבלת האחרונים** מתאפסת ברענון, כי `lasters` שמור בזיכרון בלבד.
21. **AudioContext** נוצר בטעינת המודול ולא מבוצע לו `resume()` אחרי מגע משתמש. בחלק מהדפדפנים הצלילים הראשונים לא יישמעו.
22. **ייצוא CSV:** סוג ה-MIME `'csv;charset=utf-8'` לא תקין, ו-`revokeObjectURL` נקרא מיד אחרי `click`.

### חסר / לא ממומש
- מצלמה לסריקה: אין קוד בכלל.
- השלמה אוטומטית לשם מוצר.
- כפתורי התפריט "טען קטלוג מחדש" ו"החלף קובץ גיבוי" (ב-newIndex) בלי מאזינים.
- שחזור מגיבוי: אין כפתור.
- איפוס או התחלת ספירה חדשה.
- התראת סריקה כפולה.
- מודאלים סטטיים מתים ב-`index.html`: `editModal`, `doubleScanModal`, `addProductModal`, `exportMenuModal`, `settingsModal`. הפונקציונליות שלהם עברה לדיאלוגים של Feedback.
- מצב "ללא קטלוג": טקסט הסטטוס מבטיח "סרוק ברקודים ללא שמות", אבל בפועל כל ברקוד לא מוכר פותח טופס חובה.
- כמויות עשרוניות (משקל): `parseInt` חותך.

---

## 10. מוסכמות קוד

- **שפה:** הערות, הודעות למשתמש וקומיטים בעברית. שמות מזהים באנגלית.
- **מודולים:** כל מודול מייצא אובייקט אחד עם API (`export const Catalog = {...}`). מצב פרטי במשתנים ברמת המודול, או בשדות `#private` במחלקה.
- **טיפוסים:** JSDoc (`/**@type {item} */`), עם `checkJs`.
- **DOM:** דרך `$('id')` ו-`el.whenClick(...)` / `el.when('event', ...)` מ-short.js. גישה לאלמנטים רק דרך `UI.js`.
- **דיאלוגים:** רק דרך `Feedback` (Promise-based, באמצעות `await`). לא להוסיף מודאלים סטטיים חדשים ל-HTML.
- **צלילים:** `Sounder.success()` לפעולה תקינה, `.warning()` לדרישת תשומת לב, `.error()` לכישלון.
- **הצגה/הסתרה:** קיימות שתי מוסכמות (`.active` ב-style.css, `.hidden` ב-frame.css). יש לבדוק איזה HTML נטען לפני שנוגעים.
- `.gitignore` מתעלם מ-`*.md`. גם מסמך זה וגם `PLAN.md` אינם במעקב git, אלא אם תתווסף החרגה.

---

## 11. איפה לחפש מה

| שאלה | קובץ |
|---|---|
| מה קורה בסריקה | `js/ui/counter.js` → `js/core/actions.js` |
| איך מוצר נכנס לקטלוג / ייחודיות sku | `js/core/catalog.js` (`set`, `_IdsManager`) |
| מה נשמר ברענון | `js/core/indexedDB.js` |
| גיבוי לקובץ | `js/core/logger.js` |
| ייבוא CSV | `js/ui/wizardImport.js` + `js/services/csv.js` |
| הגדרות | `js/core/settings.js` (`defaultSettings`, `designSettings`) |
| מבנה אובייקט UI וטיפוס item | `doc/global.d.ts` |
| רשימת משימות של המפתח | `משימות.txt` |
| רעיונות מוצר / מתחרים / רישוי | `ai/שיפורים והערות.md`, `ai/תשתית מסחרית.md` |
