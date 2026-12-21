import { describe, expect, it } from 'vitest';
import { backupStatusFromStore, needsSnapshot, shouldBlockAction } from '../../src/core/backupGap.js';

describe('מצב גיבוי מהשמירה', () => {
    it('בלי handle, או עם דגל כבוי, המצב כבוי', () => {
        expect(backupStatusFromStore({ hasHandle: false, active: true, permissionGranted: true })).toBe('off');
        expect(backupStatusFromStore({ hasHandle: true, active: false, permissionGranted: true })).toBe('off');
    });

    it('handle פעיל בלי הרשאה חסום, ועם הרשאה חי', () => {
        expect(backupStatusFromStore({ hasHandle: true, active: true, permissionGranted: false })).toBe('blocked');
        expect(backupStatusFromStore({ hasHandle: true, active: null, permissionGranted: false })).toBe('blocked');
        expect(backupStatusFromStore({ hasHandle: true, active: true, permissionGranted: true })).toBe('live');
        expect(backupStatusFromStore({ hasHandle: true, active: null, permissionGranted: true })).toBe('live');
    });
});

describe('מתי מוסיפים סנאפשוט', () => {
    it('שורות בזיכרון מספיקות גם אחרי כיבוי או כתיבה פתוחה', () => {
        expect(needsSnapshot({ wasOff: true, dirty: true, pendingCount: 2 })).toBe(false);
    });

    it('בלי שורות ממתינות, כיבוי או כתיבה שלא הושלמה דורשים סנאפשוט', () => {
        expect(needsSnapshot({ wasOff: true, dirty: false, pendingCount: 0 })).toBe(true);
        expect(needsSnapshot({ wasOff: false, dirty: true, pendingCount: 0 })).toBe(true);
        expect(needsSnapshot({ wasOff: false, dirty: false, pendingCount: 0 })).toBe(false);
    });
});

describe('מתי עוצרים פעולה', () => {
    it('רק מצב חסום עוצר', () => {
        expect(shouldBlockAction('blocked')).toBe(true);
        expect(shouldBlockAction('off')).toBe(false);
        expect(shouldBlockAction('live')).toBe(false);
    });
});
