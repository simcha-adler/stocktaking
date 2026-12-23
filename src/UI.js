/**@type {UI} */
export let UI;

export function createUI() {

    UI = {

        /*============================
                אזורים ראשיים ומודאלים
        ==============================*/

        homeScreen: $('homeScreen'),
        scanScreen: $('scanScreen'),
        catalogLoading: $('catalogLoading'),
        homeHeader: $('homeHeader'),
        countHeader: $('countHeader'),
        announcer: $('announcer'),

        csvMappingModal: $('csvMappingModal'),

        /*=============================
                    דף הבית
        ===============================*/

        HOME: {
            connectBackupBtn: $('connectBackupBtn'), // חיבור לקובץ גיבוי
            csvInput: $('csvInput'),
            startScanBtn: $('startScanBtn'), // הכפתור העגול לתחילת הספירה
            exportBtn: $('exportBtn'), // ייצוא
            installAppBtn: $('installAppBtn'),
            installAppMenuBtn: $('installAppMenuBtn'),
            settingsBtn: $('openSettingsBtn'), // הגדרות
            openHamburgerBtn: $('openHamburgerBtn'),
            closeHamburgerBtn: $('closeHamburgerBtn'),
            reloadCatalogBtn: $('reloadCatalogBtn'),
            deleteCatalogBtn: $('deleteCatalogBtn'),
            changeBackupBtn: $('changeBackupBtn'),
            restoreBackupBtn: $('restoreBackupBtn'),
            startNewCountBtn: $('startNewCountBtn'),
            closeCountBtn: $('closeCountBtn'),
            hamburgerMenu: $('hamburgerMenu')
        },

        /*=============================
        דף הספירה
        ===============================*/

        COUNTER: {
            endScanBtn: $('endScanBtn'),
            barcodeInput: $('barcodeInput'),
            scanBarcodeBtn: $('scanBarcodeBtn'),
            barcodeScanSheet: $('barcodeScanSheet'),
            closeBarcodeScanBtn: $('closeBarcodeScanBtn'),
            emptyItemHint: $('emptyItemHint'),
            nameInput: $('nameInput'),
            searchNameBtn: $('searchNameBtn'),
            nameSuggest: $('nameSuggest'),
            nameEmptyHint: $('nameEmptyHint'),
            missingProductHint: $('missingProductHint'),
            qtyInput: $('qtyInput'),
            openQtyCalcBtn: $('openQtyCalcBtn'),
            qtyCalcSheet: $('qtyCalcSheet'),
            calcModeUnits: $('calcModeUnits'),
            calcModePacks: $('calcModePacks'),
            calcUnitsDisplay: $('calcUnitsDisplay'),
            calcPackPane: $('calcPackPane'),
            calcPer: $('calcPer'),
            calcPacks: $('calcPacks'),
            calcLoose: $('calcLoose'),
            calcTotal: $('calcTotal'),
            calcPackHint: $('calcPackHint'),
            calcBackspace: $('calcBackspace'),
            calcConfirmBtn: $('calcConfirmBtn'),
            calcCancelBtn: $('calcCancelBtn'),
            addBtn: $('addBtn'),
            saveToFile: $('saveToFile'),
            openEditBtn: $('openEditBtn'), // דריסת מלאי
            undoBtn: $('undoBtn'),
            redoBtn: $('redoBtn'),
            inventoryBody: $('inventoryBody'),
        },

        /*=============================
        מודאל אשף טעינת CSV
        ===============================*/

        WIZARD_IMPORT: {
            // במידה ותרצה להאזין לשינויים ב-select
            mapSku: $('mapSku'),
            mapBarcode: $('mapBarcode'),
            mapBarcode2: $('mapBarcode2'),
            mapName: $('mapName'),
            headerRowCheckbox: $('headerRowCheckbox'),

            previewHeaders: $('previewHeaders'),
            previewBody: $('previewBody'),

            confirmMappingBtn: $('confirmMappingBtn'),
            cancelMappingBtn: $('cancelMappingBtn'),
        },

        DASHBOARD: {
            statItems: $('statUnique'),
            statTotal: $('statTotal'),
            statProgress: $('statProgress')
        }
    }
}

createUI() // אתחול האלמנטים כלא מזוהים, רק כדי שלא לתקוע את המשך התוכנית
