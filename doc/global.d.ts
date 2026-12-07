type item = { sku?: string | number, name?: string, barcode?: string, barcode2?: string, qty?: number }

type UI = {
    homeScreen: HTMLElement
    scanScreen: HTMLElement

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
        changeBackupBtn: HTMLButtonElement
        hamburgerMenu: HTMLDivElement
    }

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

    WIZARD_IMPORT: {
        mapSku: HTMLSelectElement
        mapBarcode: HTMLSelectElement
        mapName: HTMLSelectElement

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