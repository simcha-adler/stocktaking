import { exportToExcel } from "./excel.js";
import { Sounder } from "./sounds.js";
import { csv } from "./csv.js";

export const services = {
    excel: {
        export: exportToExcel
    },
    csv,
    Sounder,
}