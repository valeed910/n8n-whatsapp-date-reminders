

const API_TOKEN = "YOUR_API_TOKEN";

function doGet(e) {
  if (e.parameter.token !== API_TOKEN) {
    return json({ success: false, error: "Unauthorized" });
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const data = sheet.getDataRange().getDisplayValues();
  const headers = data[0];

  const members = data.slice(1)
    .map((row, index) => {
      const member = { rowNumber: index + 2 };
      headers.forEach((header, i) => {
        member[header] = row[i];
      });
      return member;
    })
    .filter(member => member["Member Names"]);

  return json({ success: true, members });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);

  if (body.token !== API_TOKEN) {
    return json({ success: false, error: "Unauthorized" });
  }

  if (body.action === "markSent") {
    const row = Number(body.rowNumber);
    if (!row || row < 2) {
      return json({ success: false, error: "Invalid row" });
    }
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    const cell = sheet.getRange(row, 5);
    cell.setNumberFormat("@");
    cell.setValue(String(body.value || "Yes"));
    return json({ success: true });
  }

  return json({ success: false, error: "Invalid action" });
}

function json(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}