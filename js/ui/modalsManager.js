import { importModal } from "./wizardImport.js";
import { addItemModal } from "./addNewItem.js";
import { counterScreen } from "./counter.js";
import { doubleScanModal } from "./doubleScan.js";
import { homeScreen } from "./home.js";
import { duplicateModal } from "./duplicateBarcode.js";

export const Modals = {
    import: importModal,
    addItem: addItemModal,
    duplicate: duplicateModal,
    homeScreen,
    doubleScan: doubleScanModal,
    counterScreen,
}