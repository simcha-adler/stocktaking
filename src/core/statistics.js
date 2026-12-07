
import { UI as primaryUI } from '../UI.js'
import { Catalog } from './catalog.js';
import { inventory } from './inventory.js';
const UI = primaryUI.DASHBOARD;

/**@type {number} */
let catalogSize;
/**@type {number} */
let counts;
/**@type {number} */
let total = 0;

function init() {
    catalogSize = Catalog.length();
    counts = inventory.length();
    const Inventory = inventory.getAll();
    for (const item of Inventory)
        total += item.qty;
    refresh();
}

function refresh() {
    UI.statItems.textContent = String(counts);
    UI.statTotal.textContent = String(total);
    UI.statProgress.textContent = `${Math.round((counts / catalogSize) * 100)}%`
}

/**@param {number} def  */
function whenCount(def) {
    counts = inventory.length();
    total += def;
    refresh();
}

function catalogUpdated() {
    catalogSize = Catalog.length();
    refresh();
}

export const statistic = {
    init,
    whenCount,
    catalogUpdated
}