type item = { sku?: string | number, name?: string, barcode?: string, barcode2?: string, qty?: number }

type UI = {
    /*====אזורים ראשיים ומודאלים===*/
    homeScreen: HTMLElement
    scanScreen: HTMLElement

    editModal: HTMLDivElement
    doubleScanModal: HTMLDivElement
    csvMappingModal: HTMLDivElement
    addProductModal: HTMLDivElement
    duplicateBarcodeModal: HTMLDivElement
    settingsModal: HTMLDivElement
    exportModal: HTMLDivElement

    /*========דף הבית======*/
    HOME: {
        connectBackupBtn: HTMLButtonElement
        toggleHelpBtn: HTMLButtonElement
        csvHelpText: HTMLElement
        csvInput: HTMLInputElement
        startScanBtn: HTMLButtonElement
        exportBtn: HTMLButtonElement
        installAppBtn: HTMLButtonElement
        settingsBtn: HTMLButtonElement
    }

    /*======דף הספירה======*/
    COUNTER: {
        endScanBtn: HTMLButtonElement
        barcodeInput: HTMLInputElement
        nameInput: HTMLInputElement
        qtyInput: HTMLInputElement
        addBtn: HTMLButtonElement
        saveToFile: HTMLButtonElement
        openEditBtn: HTMLButtonElement
        inventoryBody: HTMLDivElement
    }

    /*========מודאל עדכון כמות (דריסה)======*/
    OVERWRITE: {
        closeModalBtn: HTMLButtonElement
        modalBarcode: HTMLInputElement
        modalName: HTMLInputElement
        modalQty: HTMLInputElement
        modalSaveBtn: HTMLButtonElement
    }

    /*=====מודאל קונפירם תיקוף כפול======*/
    DOUBLE_SCAN: {
        confirmDoubleScanBtn: HTMLButtonElement
        cancelDoubleScanBtn: HTMLButtonElement
    }

    /*=======מודאל אשף טעינת CSV====*/
    WIZARD_IMPORT: {
        // במידה ותרצה להאזין לשינויים ב-select
        mapSku: HTMLSelectElement
        mapBarcode: HTMLSelectElement
        mapName: HTMLSelectElement

        previewHeaders: HTMLElement
        previewBody: HTMLElement

        confirmMappingBtn: HTMLButtonElement
        cancelMappingBtn: HTMLButtonElement
    }

    /*========מודאל הוספת פריט========*/
    ADD_ITEM: {
        name: HTMLInputElement
        barcode: HTMLInputElement
        sku: HTMLInputElement

        saveBtn: HTMLButtonElement
        cancelBtn: HTMLButtonElement
    }

    /*=======מודאל בחירה בכפל מוצרים ======*/
    DUPLICATEֹֹ_BARCODES: {
        duplicateList: HTMLElement
        closeBtn: HTMLElement
    }

    /*======= מודאל הגדרות ============ */
    SETTINGS: {

    }

    EXPORT: {
        csvBtn: HTMLButtonElement
        excelBtn: HTMLButtonElement
    }

    DASHBOARD: {
        statItems: HTMLElement,
        statTotal: HTMLElement,
        statProgress: HTMLElement
    }
}