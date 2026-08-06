import { Catalog } from "./catalog.js";
import { DBManager } from "./indexedDB.js";

class InventoryManager {

    /**@type {Map<string | number, item>} */
    #inventory = new Map();


    async loadFromDB() {
        const counts = await DBManager.getInventory();
        counts?.forEach(sku => {
            this.addQty(Catalog.get(sku))
        });
    }

    /**
    * אם לא נמצא ברשימת הספורים - הוסף את הפריט לרשימה
    * @param {item} item
    */
    addQty(item) {
        if (!this.#inventory.has(item.sku))
            this.#inventory.set(item.sku, item)
    }

    clear() { this.#inventory = new Map() }

    getAll() {
        return Array.from(this.#inventory.values());
    }

    getNumItems() {
        return this.#inventory.size;
    }
}

export const inventory = new InventoryManager();
