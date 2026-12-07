import { Settings } from "./settings.js";

/**@type {(string | number)[]} */
const queue = []

export const lasters = {

    /**@param {string | number} sku */
    push: (sku) => {
        if (queue.includes(sku)) { // הסרה מהרשימה למניעת כפילויות
            queue.splice(queue.indexOf(sku), 1)
        }

        const maxLength = Settings.get('maxTableSize');
        if (queue.length >= maxLength) { // אם הרשימה מלאה, הסר את הראשון (הוותיק ביותר) 
            const numShift = queue.length - maxLength + 1;
            for (let i = 0; i < numShift; i++)
                queue.shift();
        }
        queue.push(sku);
    },

    get: () => { return Array.from(queue.values()) }
}
