
// אובייקט חדש שיחזיק את קטלוג המוצרים (ברקוד -> שם)
let catalog = {};

const csvInput = $('csvInput');

csvInput.when('change', function (event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    // הפונקציה שתרוץ ברגע שהקובץ נטען לזיכרון הדפדפן
    reader.onload = function (e) {
        const text = e.target.result;

        // בדיקת הקסם: האם יש ג'יבריש/תווי שגיאה בטקסט
        if (text.includes('')) {
            console.log("זוהה קידוד ישן. קורא מחדש כ-Windows-1255...");
            const fallbackReader = new FileReader();
            fallbackReader.onload = function (e2) {
                processCSV(e2.target.result);
            };
            fallbackReader.readAsText(file, 'windows-1255');
        } else {
            // הקידוד תקין (UTF-8)
            processCSV(text);
        }
    };

    reader.onerror = function () {
        alert("שגיאה! הדפדפן לא הצליח לקרוא את הקובץ.");
    };

    // מתחילים תמיד מהסטנדרט המודרני
    reader.readAsText(file, 'UTF-8');
});


function processCSV(csvText) {
    // פירוק לשורות - תומך גם ב-Windows (\r\n) וגם ב-Mac/Linux (\n)
    const lines = csvText.split(/\r?\n/);
    let tempCatalog = {};

    // מתחילים את הלולאה. אם השורה הראשונה היא כותרת, אפשר לשנות את ה-let i = 1
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // דילוג על שורות ריקות לחלוטין (קורה הרבה בסוף קבצי CSV)
        if (!line) continue;

        // פירוק לפי פסיקים, אבל התעלמות מפסיקים שנמצאים בתוך מירכאות
        const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);

        // --- בדיקות תקינות (Validation) וקריסה מבוקרת ---

        // 1. בדיקה שיש לפחות 2 עמודות (ברקוד ושם)
        if (columns.length < 2) {
            alert(`שגיאה קריטית בקובץ!\nשורה מספר ${i + 1} לא תקינה (חסרות עמודות).\nתוכן השורה: ${line}`);
            csvInput.value = ''; // איפוס הקלט
            return; // עצירה מוחלטת! הקטלוג לא ייטען
        }

        // ניקוי מירכאות ורווחים מיותרים מהנתונים
        const barcode = columns[0].replace(/^"|"$/g, '').trim();
        const productName = columns[1].replace(/^"|"$/g, '').trim();

        // 2. בדיקה שהברקוד לא ריק
        if (!barcode) {
            alert(`שגיאה קריטית בקובץ!\nשורה מספר ${i + 1} מכילה מוצר ללא ברקוד.`);
            csvInput.value = '';
            return;
        }

        // שמירה לאובייקט הזמני
        tempCatalog[barcode] = productName;
    }

    // אם הלולאה הסתיימה בהצלחה ללא שגיאות - מעדכנים את הקטלוג הראשי
    catalog = tempCatalog;

    alert(`הקטלוג נטען בהצלחה!\n${Object.keys(catalog).length} מוצרים הוכנסו למערכת.`);

    // העברת הפוקוס בחזרה לשורת הסריקה כדי להתחיל לעבוד
    document.getElementById('barcodeInput').focus();
}


// פונקציית ייצוא ל-CSV (ונילה טהורה)
function exportToCSV() {
    let csvContent = "ברקוד,שם מוצר,כמות\n";

    for (const [barcode, qty] of Object.entries(inventory)) {
        // משיכת שם המוצר מהקטלוג (אם לא קיים, נשאיר ריק)
        const name = catalog[barcode] || "";
        // עוטפים במירכאות למקרה שיש פסיקים בשם המוצר
        csvContent += `"${barcode}","${name}",${qty}\n`;
    }

    // הוספת BOM כדי ש-Excel יזהה את העברית ב-UTF-8
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "inventory_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


// פונקציית ייצוא לאקסל
function exportToExcel() {
    // הכנת מערך של אובייקטים
    const data = [];
    for (const [barcode, qty] of Object.entries(inventory)) {
        data.push({
            "ברקוד": barcode,
            "שם מוצר": catalog[barcode] || "",
            "כמות": qty
        });
    }

    // שימוש בספריה כדי לייצר קובץ
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "ספירת מלאי");
    XLSX.writeFile(workbook, "inventory_export.xlsx");
}
