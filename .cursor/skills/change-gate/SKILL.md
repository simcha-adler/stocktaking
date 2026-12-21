---
name: change-gate
description: >-
  שער סיום לשינוי קוד בסופר מלאי: טסט Vitest כשהלוגיקה טהורה, עדכון תיעוד
  שנעשה שקרי, והרצת npm run check. Use when finishing a code change in this
  repo, before declaring the change done. Not before starting to write.
---

# שער סיום — סופר מלאי

כללי הכתיבה (JavaScript, `noImplicitAny`, `strictNullChecks`, טסט ללוגיקה טהורה) כבר בכלל הקבוע. לא קוראים את הקובץ הזה לפני הכתיבה.

## תיעוד

מעדכנים רק קטע שנעשה שקרי. לא משכתבים קובץ שלם.

- `AGENTS.md` — ההתנהגות בפועל: זרימה, שדה, API של מודול, באג בסעיף 9, פקודות בסעיף 2.
- `tests/e2e/README.md` — כשמשתנים id, טקסט כפתור, או דיאלוג שהמפה מתארת.
- `PLAN.md` — רק כשהחלטה או סטטוס של פריט מתוכנן השתנו.
- `doc/*.d.ts` — כשצורת אובייקט ציבורי (כמו `item`) השתנתה.
- `משימות.txt` — לא נוגעים.

## לפני שאומרים שנגמר

להריץ `npm run check`. היא עוצרת בכשלון הראשון: ESLint (`src/`, `tests/`, `public/sw.js`, קבצי config), אחר כך `tsc -p jsconfig.json --noEmit`, אחר כך `vitest run`. היא לא מריצה בדיקות מסך.

שינוי שהמשתמש רואה או מפעיל: `npm run e2e` לפי `.cursor/rules/e2e.mdc`. לא סיור בדפדפן.

כשלון מכני (משתנה מת, import מיותר, טיפוס JSDoc חסר, כלל ESLint) — לתקן ולהריץ שוב.

כשלון שדורש שינוי בזרימת מידע או בתכנון המוצר — לעצור ולשאול. לא לנחש.

`js/` ו-`vendor/` מחוץ לבדיקה. הם עותק ישן וספריות מקובעות. `doc/short.d.ts` מתאר את `short.js` כמו שהוא.
