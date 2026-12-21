/**
 * מצב הגיבוי מתוך מה שנשמר. handle בלי דגל כבוי נחשב פעיל,
 * כדי שחיבור מלפני הדגל יישאר מצופה.
 * @param {{ hasHandle: boolean, active: boolean | null, permissionGranted: boolean }} data
 * @returns {'off' | 'blocked' | 'live'}
 */
export function backupStatusFromStore({ hasHandle, active, permissionGranted }) {
    if (!hasHandle || active === false) return 'off';
    if (!permissionGranted) return 'blocked';
    return 'live';
}

/**
 * סנאפשוט בסוף הקובץ רק כשהזיכרון כבר לא מחזיק את השורות החסרות.
 * @param {{ wasOff: boolean, dirty: boolean, pendingCount: number }} data
 */
export function needsSnapshot({ wasOff, dirty, pendingCount }) {
    if (pendingCount > 0) return false;
    return wasOff || dirty;
}

/** @param {'off' | 'blocked' | 'live'} status */
export function shouldBlockAction(status) {
    return status === 'blocked';
}
