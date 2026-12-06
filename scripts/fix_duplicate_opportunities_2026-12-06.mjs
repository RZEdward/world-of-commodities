import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const workbookPath = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(workbookPath));

const columnName = (number) => {
  let n = number, out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
};

function readSheet(name) {
  const sheet = workbook.worksheets.getItem(name);
  const values = sheet.getUsedRange().values;
  const headers = values[0].map((value) => String(value ?? "").trim());
  const rows = values.slice(1)
    .filter((row) => row.some((value) => value !== null && value !== ""))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? null])));
  return { sheet, table: sheet.tables.items[0], headers, rows, usedRowCount: values.length };
}

function dedupe(target, keyFor, description) {
  const seen = new Map();
  const rows = [];
  let removed = 0;
  for (const row of target.rows) {
    const key = keyFor(row);
    if (!key) { rows.push(row); continue; }
    const prior = seen.get(key);
    if (!prior) {
      seen.set(key, row);
      rows.push(row);
      continue;
    }
    const conflicts = target.headers.filter((header) =>
      prior[header] != null && prior[header] !== "" && row[header] != null && row[header] !== "" && prior[header] !== row[header]);
    if (conflicts.length) throw new Error(`Conflicting ${description} duplicate ${key}: ${conflicts.join(", ")}`);
    for (const header of target.headers) {
      if ((prior[header] == null || prior[header] === "") && row[header] != null && row[header] !== "") prior[header] = row[header];
    }
    removed += 1;
  }
  target.rows = rows;
  return removed;
}

function writeSheet(target) {
  const endColumn = columnName(target.headers.length);
  const matrix = [target.headers, ...target.rows.map((row) => target.headers.map((header) => row[header] ?? null))];
  target.sheet.getRange(`A1:${endColumn}${matrix.length}`).values = matrix;
  if (target.table) target.table.resize(`A1:${endColumn}${matrix.length}`);
  if (target.usedRowCount > matrix.length) {
    target.sheet.getRange(`A${matrix.length + 1}:${endColumn}${target.usedRowCount}`).clear({ applyTo: "contents" });
  }
}

const jobs = readSheet("Jobs");
const jobLinks = readSheet("Job Location Links");
const removedJobs = dedupe(jobs, (row) => String(row["Opportunity ID"] ?? "").trim(), "job");
const removedLinks = dedupe(jobLinks, (row) => {
  const id = String(row["Opportunity ID"] ?? "").trim();
  if (!id) return "";
  return [id, row["Office ID"], row["Location ID"], row.City, row.Relation]
    .map((value) => String(value ?? "").trim()).join("|");
}, "job-location link");

writeSheet(jobs);
writeSheet(jobLinks);

const runs = workbook.worksheets.getItem("Search Runs");
const runValues = runs.getUsedRange().values;
const runHeaders = runValues[0].map((value) => String(value ?? "").trim());
const idColumn = runHeaders.indexOf("Search Run ID");
const duplicateColumn = runHeaders.indexOf("Duplicates");
const notesColumn = runHeaders.indexOf("Notes");
const summaryColumn = runHeaders.indexOf("Results Summary");
for (let i = 1; i < runValues.length; i += 1) {
  if (String(runValues[i][idColumn] ?? "") !== "sr:ross:2026-12-06:002:targeted-continuation") continue;
  const rowNumber = i + 1;
  if (duplicateColumn >= 0) runs.getRange(`${columnName(duplicateColumn + 1)}${rowNumber}`).values = [[removedJobs]];
  if (notesColumn >= 0) {
    const existing = String(runValues[i][notesColumn] ?? "");
    runs.getRange(`${columnName(notesColumn + 1)}${rowNumber}`).values = [[`${existing} Removed ${removedJobs} stale duplicate job rows; exact duplicate location links were also cleared.`]];
  }
  if (summaryColumn >= 0) {
    const existing = String(runValues[i][summaryColumn] ?? "");
    runs.getRange(`${columnName(summaryColumn + 1)}${rowNumber}`).values = [[`${existing} Duplicate Shell/Centalion/Marex records were removed from the workbook before publication.`]];
  }
  break;
}

workbook.recalculate();
const output = await SpreadsheetFile.exportXlsx(workbook);
const tempPath = `${workbookPath}.next`;
await output.save(tempPath);
await fs.copyFile(tempPath, workbookPath);
await fs.unlink(tempPath);
console.log(JSON.stringify({ removed_duplicate_job_rows: removedJobs, removed_exact_duplicate_job_location_links: removedLinks, jobs_rows: jobs.rows.length, job_location_links_rows: jobLinks.rows.length }));
