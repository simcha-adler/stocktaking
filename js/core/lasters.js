import { Settings } from "./settings.js";

const queue = []

export const lasters = {
    push: (sku) => {
        if (queue.includes(sku)) {
            queue.splice(queue.indexOf(sku), 1)
        }
        const maxLength = Settings.get('maxTableSize');
        if (queue.length >= maxLength) {
            const numShift = queue.length - maxLength + 1;
            for (let i = 0; i < numShift; i++)
                queue.shift();
        }
        queue.push(sku);
    },

    get: () => { return Array.from(queue) }
}
