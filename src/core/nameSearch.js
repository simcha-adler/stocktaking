const FINAL_LETTERS = {
    'ך': 'כ',
    'ם': 'מ',
    'ן': 'נ',
    'ף': 'פ',
    'ץ': 'צ',
};

/**
 * נרמול להשוואה בלבד. השם השמור לא משתנה.
 * רווחים, ניקוד, גרשיים ואותיות סופיות.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeName(value) {
    if (value == null) return '';
    return String(value)
        .trim()
        .toLowerCase()
        .replace(/[\u0591-\u05C7]/g, '')
        .replace(/["״“”]/g, '"')
        .replace(/['׳‘’]/g, "'")
        .replace(/\s+/g, ' ')
        .replace(/[ךםןףץ]/g, (letter) => FINAL_LETTERS[/** @type {keyof typeof FINAL_LETTERS} */ (letter)]);
}

/**
 * חיפוש שם: המחרוזת המנורמלת חייבת להופיע ברצף.
 * שאילתה ריקה אחרי נרמול — רשימה ריקה.
 * סדר: התאמה מלאה, אחר כך מי שמתחיל במחרוזת, אחר כך השאר. בתוך קבוצה נשאר סדר המקור.
 * @param {item[]} items
 * @param {string} query
 * @returns {item[]}
 */
export function matchItemsByName(items, query) {
    const needle = normalizeName(query);
    if (!needle) return [];

    /** @type {{ item: item, rank: number }[]} */
    const hits = [];
    for (const item of items) {
        const name = normalizeName(item.name);
        if (!name.includes(needle)) continue;
        const rank = name === needle ? 0 : name.startsWith(needle) ? 1 : 2;
        hits.push({ item, rank });
    }

    hits.sort((a, b) => a.rank - b.rank);
    return hits.map((hit) => hit.item);
}
