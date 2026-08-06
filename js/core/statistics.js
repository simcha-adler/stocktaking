
import { EventBus } from '../core/eventBus.js';
import { UI as primaryUI } from '../UI.js'
import { Catalog } from './catalog.js';
import { inventory } from './inventory.js';
const UI = primaryUI.DASHBOARD;

let catalogSize;
let counts;
let total = 0;

export class StatisticsDashboard {
    constructor(inventoryManager, catalogManager) {
        this.inventory = inventoryManager;
        this.catalog = catalogManager;

        // תפיסת האלמנטים
        this.elUnique = $('statUnique');
        this.elTotal = $('statTotal');
        this.elProgress = $('statProgress');

        // מאזין לעורק האירועים: בכל פעם שהמלאי מתעדכן, חשב מחדש!
        EventBus.on('inventory-updated', () => this.updateStats());
    }

    updateStats() {
        const items = this.inventory.getAll();
        const catalogItems = this.catalog.getAll();

        // 1. פריטים שונים (אורך האובייקט)
        const uniqueCount = Object.keys(items).length;

        // 2. סה"כ כמות פיזית (סכימת כל הערכים)
        const totalQuantity = Object.values(items).reduce((sum, qty) => sum + qty, 0);

        // 3. אחוז מהקטלוג
        const catalogSize = Object.keys(catalogItems).length;
        let progress = 0;
        if (catalogSize > 0) {
            progress = Math.round((uniqueCount / catalogSize) * 100);
        }

        // עדכון המסך
        this.elUnique.textContent = String(uniqueCount);
        this.elTotal.textContent = totalQuantity;
        this.elProgress.textContent = `${progress}%`;
    }
}

function init() {
    catalogSize = Catalog.count();
    counts = inventory.getNumItems();
    const Inventory = inventory.getAll();
    for (const item of Inventory)
        total += item.qty;
}

function refresh() {
    UI.statItems.textContent = counts;
    UI.statTotal.textContent = String(total);
    UI.statProgress.textContent = `${String(Math.round((counts / catalogSize) * 100))}%`
}

function whenCount(def) {
    counts = inventory.getNumItems();
    total += def;
    refresh();
}

function catalogUpdated() {
    catalogSize = Catalog.count();
    refresh();
}

export const statistic = {
    init,
    whenCount,
    catalogUpdated
}