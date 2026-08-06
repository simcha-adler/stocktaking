
/**@type {UI} */
export let UI;

export function createUI() {

    UI = {

        /*============================
                אזורים ראשיים ומודאלים
        ==============================*/

        homeScreen: $('homeScreen'),
        scanScreen: $('scanScreen'),

        editModal: $('editModal'),
        doubleScanModal: $('doubleScanModal'),
        csvMappingModal: $('csvMappingModal'),
        addProductModal: $('addProductModal'),
        duplicateBarcodeModal: $('duplicateBarcodeModal'),
        settingsModal: $('settingsModal'),
        exportModal: $('exportMenuModal'),

        /*=============================
                    דף הבית
        ===============================*/

        HOME: {
            connectBackupBtn: $('connectBackupBtn'), // חיבור לקובץ גיבוי
            toggleHelpBtn: $('toggleHelpBtn'),
            csvHelpText: $('csvHelpText'),
            csvInput: $('csvInput'),
            startScanBtn: $('startScanBtn'), // הכפתור העגול לתחילת הספירה
            exportBtn: $('openExportMenuBtn'), // ייצוא
            installAppBtn: $('installAppBtn'), //התקנה
            settingsBtn: $('openSettingsBtn') // הגדרות
        },

        /*=============================
        דף הספירה
        ===============================*/

        COUNTER: {
            endScanBtn: $('endScanBtn'),
            barcodeInput: $('barcodeInput'),
            nameInput: $('nameInput'),
            qtyInput: $('qtyInput'),
            addBtn: $('addBtn'),
            saveToFile: $('saveToFile'),
            openEditBtn: $('openEditBtn'), // דריסת מלאי
            inventoryBody: $('inventoryBody'),
        },

        /*=============================
        מודאל עדכון כמות (דריסה)
        ===============================*/

        OVERWRITE: {
            closeModalBtn: $('closeModalBtn'),
            modalBarcode: $('modalBarcode'),
            modalName: $('modalName'),
            modalQty: $('modalQty'),
            modalSaveBtn: $('modalSaveBtn'),
        },

        /*=============================
        מודאל קונפירם תיקוף כפול
        ===============================*/

        DOUBLE_SCAN: {
            confirmDoubleScanBtn: $('confirmDoubleScanBtn'),
            cancelDoubleScanBtn: $('cancelDoubleScanBtn'),
        },

        /*=============================
        מודאל אשף טעינת CSV
        ===============================*/

        WIZARD_IMPORT: {
            // במידה ותרצה להאזין לשינויים ב-select
            mapSku: $('mapSku'),
            mapBarcode: $('mapBarcode'),
            mapName: $('mapName'),

            previewHeaders: $('previewHeaders'),
            previewBody: $('previewBody'),

            confirmMappingBtn: $('confirmMappingBtn'),
            cancelMappingBtn: $('cancelMappingBtn'),
        },

        /*=============================
                מודאל הוספת פריט
        ===============================*/

        ADD_ITEM: {
            name: $('newProductName'),
            barcode: $('newProductBarcode'),
            sku: $('newProductSku'),

            saveBtn: $('saveNewProductBtn'),
            cancelBtn: $('cancelNewProductBtn'),
        },

        DUPLICATEֹֹ_BARCODES: {
            duplicateList: $('duplicateList'),
            closeBtn: $('closeDuplicateBtn')
        },
        SETTINGS: {

        },
        EXPORT: {
            csvBtn: $('exportCsvBtn'),
            excelBtn: $('exportExcelBtn'),
        },
        DASHBOARD: {
            statItems: $('statUnique'),
            statTotal: $('statTotal'),
            statProgress: $('statProgress')
        }
    }
}

createUI() // אתחול האלמנטים כלא מזוהים, רק כדי שלא לתקוע את המשך התוכנית