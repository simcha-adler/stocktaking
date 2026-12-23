type item = { sku?: string | number, name?: string, barcode?: string, barcode2?: string, qty?: number }

type UI = {
    homeScreen: HTMLElement
    scanScreen: HTMLElement
    catalogLoading: HTMLElement
    homeHeader: HTMLElement
    countHeader: HTMLElement
    announcer: HTMLElement

    csvMappingModal: HTMLDivElement

    HOME: {
        connectBackupBtn: HTMLButtonElement
        csvInput: HTMLInputElement
        startScanBtn: HTMLButtonElement
        exportBtn: HTMLButtonElement
        installAppBtn: HTMLButtonElement
        installAppMenuBtn: HTMLButtonElement
        settingsBtn: HTMLButtonElement
        openHamburgerBtn: HTMLButtonElement
        closeHamburgerBtn: HTMLButtonElement
        reloadCatalogBtn: HTMLButtonElement
        deleteCatalogBtn: HTMLButtonElement
        changeBackupBtn: HTMLButtonElement
        restoreBackupBtn: HTMLButtonElement
        startNewCountBtn: HTMLButtonElement
        closeCountBtn: HTMLButtonElement
        hamburgerMenu: HTMLDivElement
    }

    COUNTER: {
        endScanBtn: HTMLButtonElement
        barcodeInput: HTMLInputElement
        scanBarcodeBtn: HTMLButtonElement
        barcodeScanSheet: HTMLDivElement
        closeBarcodeScanBtn: HTMLButtonElement
        emptyItemHint: HTMLParagraphElement
        nameInput: HTMLInputElement
        searchNameBtn: HTMLButtonElement
        nameSuggest: HTMLUListElement
        nameEmptyHint: HTMLParagraphElement
        missingProductHint: HTMLParagraphElement
        qtyInput: HTMLInputElement
        openQtyCalcBtn: HTMLButtonElement
        qtyCalcSheet: HTMLDivElement
        calcModeUnits: HTMLButtonElement
        calcModePacks: HTMLButtonElement
        calcUnitsDisplay: HTMLParagraphElement
        calcPackPane: HTMLDivElement
        calcPer: HTMLElement
        calcPacks: HTMLElement
        calcLoose: HTMLElement
        calcTotal: HTMLElement
        calcPackHint: HTMLParagraphElement
        calcBackspace: HTMLButtonElement
        calcConfirmBtn: HTMLButtonElement
        calcCancelBtn: HTMLButtonElement
        addBtn: HTMLButtonElement
        saveToFile: HTMLButtonElement
        openEditBtn: HTMLButtonElement
        undoBtn: HTMLButtonElement
        redoBtn: HTMLButtonElement
        inventoryBody: HTMLDivElement
    }

    WIZARD_IMPORT: {
        mapSku: HTMLSelectElement
        mapBarcode: HTMLSelectElement
        mapBarcode2: HTMLSelectElement
        mapName: HTMLSelectElement
        headerRowCheckbox: HTMLInputElement

        previewHeaders: HTMLElement
        previewBody: HTMLElement

        confirmMappingBtn: HTMLButtonElement
        cancelMappingBtn: HTMLButtonElement
    }

    DASHBOARD: {
        statItems: HTMLElement,
        statTotal: HTMLElement,
        statProgress: HTMLElement
    }
}
