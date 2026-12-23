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
    total = 0;
    for (const item of inventory.getAll())
        total += item.qty || 0;
    refresh();
}

function progressText() {
    return catalogSize ? Math.round((counts / catalogSize) * 100) : 0;
}

function refresh() {
    UI.statItems.textContent = String(counts);
    UI.statTotal.textContent = String(total);
    UI.statProgress.textContent = `${progressText()}%`;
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
