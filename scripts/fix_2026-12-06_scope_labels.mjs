import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const path = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));
const sheet = workbook.worksheets.getItem("Jobs");
const values = sheet.getUsedRange().values;
const headers = values[0].map((v) => String(v ?? "").trim());
const scopeCol = headers.indexOf("Scope Status");
const idCol = headers.indexOf("Opportunity ID");
if (scopeCol < 0 || idCol < 0) throw new Error("Jobs schema is missing Scope Status or Opportunity ID");
const ids = new Set([
  "opp:2026-12-06-totalenergies-oil-market-analyst-singapore",
  "opp:2026-12-06-ytl-powerseraya-gas-management-singapore",
  "opp:2026-12-06-jera-senior-quantitative-analyst-singapore",
]);
let changed = 0;
for (let i = 1; i < values.length; i++) {
  if (ids.has(String(values[i][idCol] ?? ""))) {
    sheet.getRange(`${String.fromCharCode(65 + scopeCol)}${i + 1}`).values = [["In Scope"]];
    changed++;
  }
}
if (changed !== ids.size) throw new Error(`Expected ${ids.size} leads, corrected ${changed}`);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${path}.next`;
await blob.save(temp);
await fs.copyFile(temp, path);
await fs.unlink(temp);
console.log(JSON.stringify({ correctedScopeLabels: changed }));
