import { Catalog } from './catalog.js';
import { inventory } from './inventory.js';
import { actionLog } from './actionLog.js';
import { DBManager } from './indexedDB.js';
import { logger } from './logger.js';
import { statistic } from './statistics.js';
import { createCountMeta, hasCountData, hasSessionData } from './countMeta.js';
import { countPrefs } from './countPrefs.js';

export { createCountMeta, hasCountData, hasSessionData } from './countMeta.js';

async function readMeta() {
    const countId = await DBManager.getSystem('countId');
    const startedAt = await DBManager.getSystem('startedAt');
    if (countId && startedAt) return { countId, startedAt };
    return null;
}

export const countSession = {
    hasData() {
        return hasSessionData({
            catalogSize: Catalog.length(),
            countedSize: inventory.length(),
            undoSize: actionLog.get().length
        });
    },

    hasCountData() {
        const hasQuantity = Catalog.getAll().some((item) => (item.qty || 0) > 0);
        return hasCountData({
            countedSize: inventory.length(),
            undoSize: actionLog.get().length,
            hasQuantity
        });
    },

    /** מזהה ותאריך חדשים לרגע שבו המשתמש פותח ספירה. */
    async begin() {
        const meta = createCountMeta();
        await DBManager.saveCountMeta(meta.countId, meta.startedAt);
        return meta;
    },

    async ensureMeta() {
        const existing = await readMeta();
        if (existing) return existing;
        const meta = createCountMeta();
        await DBManager.putSystem('countId', meta.countId);
        await DBManager.putSystem('startedAt', meta.startedAt);
        return meta;
    },

    /**
     * מוחק את הספירה. הקטלוג נשאר רק אם keepCatalog, ואז בלי כמויות.
     * מנתק את קובץ הגיבוי מהאפליקציה ולא מוחק אותו מהדיסק.
     * @param {{ keepCatalog: boolean }} options
     */
    async apply({ keepCatalog }) {
        const items = Catalog.getAll();
        const prevQty = new Map(items.map((item) => [item.sku, item.qty]));
        if (keepCatalog)
            for (const item of items) item.qty = 0;

        const meta = createCountMeta();
        try {
            await DBManager.commitSessionReset({
                items: keepCatalog ? items : [],
                clearCatalog: !keepCatalog,
                countId: meta.countId,
                startedAt: meta.startedAt
            });
        } catch (err) {
            if (keepCatalog)
                for (const item of items) item.qty = prevQty.get(item.sku);
            throw err;
        }

        if (!keepCatalog) Catalog.clear();
        countPrefs.noteSessionReset({ keepCatalog });
        inventory.clear();
        actionLog.replace([]);
        actionLog.clearRedo();
        await logger.detach();
        statistic.init();
        return meta;
    }
};
