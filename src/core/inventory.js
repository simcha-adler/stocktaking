import { Catalog } from "./catalog.js";
import { DBManager } from "./indexedDB.js";

class InventoryManager {

    /**@type {Map<string | number, item>} */
    #inventory = new Map();


    async loadFromDB() {
        const counts = await DBManager.getInventory();
        counts?.forEach(sku => {
            this.addItem(Catalog.get(sku))
        });
    }

    /**
    * אם לא נמצא ברשימת הספורים - הוסף את הפריט לרשימה
    * @param {item | undefined} item
    */
    addItem(item) {
        if (!item?.sku) return;
        if (!this.#inventory.has(item.sku))
            this.#inventory.set(item.sku, item)
    }

    /** @param {string | number} sku */
    has(sku) {
        return this.#inventory.has(sku);
    }

    /** @param {string | number} sku */
    remove(sku) {
        this.#inventory.delete(sku);
    }

    clear() { this.#inventory.clear(); }

    getAll() {
        return Array.from(this.#inventory.values());
    }

    length() {
        return this.#inventory.size;
    }
}

export const inventory = new InventoryManager();
