import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const path = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));

function readSheet(name) {
  const sheet = workbook.worksheets.getItem(name);
  const values = sheet.getUsedRange().values;
  const headers = values[0].map((v) => String(v ?? "").trim());
  const rows = values.slice(1).filter((r) => r.some((v) => v !== null && v !== ""))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? null])));
  return { sheet, table: sheet.tables.items[0], headers, rows };
}
function writeSheet(target) {
  const col = (n) => { let s = ""; while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const end = col(target.headers.length);
  const matrix = [target.headers, ...target.rows.map((r) => target.headers.map((h) => r[h] ?? null))];
  target.sheet.getRange(`A1:${end}${matrix.length}`).values = matrix;
  if (target.table) target.table.resize(`A1:${end}${matrix.length}`);
}

const jobs = readSheet("Jobs");
const expired = readSheet("Expired Roles");
const links = readSheet("Job Location Links");
const runs = readSheet("Search Runs");
const coverage = readSheet("Search Coverage Log");
const checkedOn = "2026-12-06";

// CLP's primary Oracle posting states applications closed 1 Dec 2026 at 09:30 HKT.
const clpId = "opp:sr-ross-20261120-clp-tariff-strategy-hong-kong";
const clpIndex = jobs.rows.findIndex((r) => r["Opportunity ID"] === clpId);
if (clpIndex < 0) throw new Error("CLP Tariff Strategy row not found in active Jobs.");
if (expired.rows.some((r) => r["Opportunity ID"] === clpId)) throw new Error("CLP row is already in Expired Roles.");
const [clp] = jobs.rows.splice(clpIndex, 1);
Object.assign(clp, {
  Link: "https://iabhtj.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CLP-Recruitment-System/job/1238",
  Deadline: "2026-12-01 09:30 HKT",
  Status: "Expired",
  Confidence: "High — official CLP Oracle posting states Apply Before 2026-12-01 09:30 AM; checked 2026-12-06.",
  "Next Action": "Archived: the official application deadline passed on 1 Dec 2026 at 09:30 HKT. Reconsider only if CLP republishes the vacancy or confirms late applications are accepted.",
  "Expired On": checkedOn,
  "Expiry Reason": "Official CLP application deadline passed 2026-12-01 09:30 HKT; no current evidence late applications are accepted.",
});
expired.rows.push(clp);

// ExxonMobil's employer page explicitly locates this role in Spring, Texas. Remove it
// from both the Hong Kong Jobs sheet and location-link sheet; it is outside registered scope.
const exxonId = "opp:sr001:co-exxonmobil:hong-kong:senior-gas-trading-analyst-north-american-gas";
const exxonIndex = jobs.rows.findIndex((r) => r["Opportunity ID"] === exxonId);
if (exxonIndex < 0) throw new Error("Mislocated ExxonMobil North American Gas role not found in active Jobs.");
const exxon = jobs.rows[exxonIndex];
if (String(exxon.Location) !== "Hong Kong") throw new Error(`Unexpected Exxon row location: ${exxon.Location}`);
jobs.rows.splice(exxonIndex, 1);
const linksBefore = links.rows.length;
links.rows = links.rows.filter((r) => r["Opportunity ID"] !== exxonId);
const linksRemoved = linksBefore - links.rows.length;

const runId = "sr:ross:2026-12-06:005:scope-and-deadline-audit";
if (runs.rows.some((r) => r["Search Run ID"] === runId) || coverage.rows.some((r) => r["Run ID"] === runId)) throw new Error(`Run already logged: ${runId}`);
runs.rows.push({
  "Search Run ID": runId, "Started On": checkedOn, "Completed On": checkedOn,
  "Scope Version": "weekly-fast-coverage-2026-12-06-correction",
  "Run Type": "Scope and deadline audit of targeted sweep changes",
  "Run Status": "Completed — CLP deadline archived; mislocated Exxon role removed. This does not complete the 438-employer company-by-company sweep.",
  "Sources Checked": "Official CLP Oracle Careers; official ExxonMobil Careers; Hong Kong role rows and Job Location Links in workbook.",
  "Candidates Found": 2, "Promoted": 0, "Duplicates": 0, "Rejected": 1,
  "Notes": "Moved CLP Assistant Manager — Tariff Strategy & Development to Expired Roles with the official 2026-12-01 09:30 HKT cutoff and corrected employer link. Removed ExxonMobil Senior Gas Trading Analyst — North American Gas from active Jobs and its Hong Kong location link because ExxonMobil's official page places it in Spring, Texas, outside tracked locations. The role had been marked Out of Scope but was still stored in the active sheet.",
  Owner: "Ross", "Locations Covered": "Hong Kong; scope integrity audit",
  "Masters Cities Covered": "Not in scope", "Companies Covered": "CLP Power; ExxonMobil",
  "Source Families": "Official employer careers pages; internal registry relation check",
  "New Roles": 0, "Updated Roles": 1, "Expired Roles": 1,
  "New Masters": 0, "Updated Masters": 0, "Companies Added": 0, "Offices Added": 0,
  "Recruiter Leads": 0, "Unsolicited Routes": 0, "Deadline Flags": 0,
  "Elapsed Minutes": null, "Search Tool Calls": 2, "Codex Usage": "not surfaced",
  "Coverage Gaps": "The 438 ranked employers have not each received a manual ATS check; previously logged 170 mapped Singapore/Hong Kong employers remain for ATS fallback. This correction pass is not the full sweep.",
  "Cadence Changes": "None", "Results Summary": "One role expired with a verified official deadline; one out-of-scope role and its false Hong Kong map link were removed.",
});
coverage.rows.push({
  "Run ID": runId, "Checked On": checkedOn, Language: "English", "Cadence Used": "Weekly sweep correction audit",
  "Search Family": "Deadline verification and false-location cleanup",
  "Source / Platform": "CLP Oracle Careers; ExxonMobil Careers; workbook registry links",
  "Market / Location Scope": "Hong Kong scope correction",
  "Company Category / Rank Band": "Existing tracked employers",
  "Query Pack / Search Terms": "CLP Tariff Strategy job 1238; ExxonMobil Senior Gas Trading Analyst North American Gas",
  "Items Reviewed": 2, "Relevant Leads": 0, "Updated Records": 2, Rejected: 1,
  "Yield / Evidence Notes": "CLP official deadline is 2026-12-01 09:30 HKT and has passed. Exxon official posting location is Spring, TX, not Hong Kong; removed from active tracked-city data.",
  "Cadence Recommendation": "Use official employer location and deadline when an aggregator conflicts; do not retain outside-scope roles in Jobs.",
  "Source URLs": "https://iabhtj.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CLP-Recruitment-System/job/1238; https://jobs.exxonmobil.com/ExxonMobil/job/Spring-Senior-Gas-Trading-Analyst-TX-77389/1419962900/",
  "New Roles": 0, "Registry Candidates": 0, Duplicates: 0, "Elapsed Minutes": null, "Next Review On": "2026-12-13",
});

for (const target of [jobs, expired, links, runs, coverage]) writeSheet(target);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${path}.next`;
await blob.save(temp);
await fs.copyFile(temp, path);
await fs.unlink(temp);
console.log(JSON.stringify({ clpArchived: clpId, exxonRemovedFromJobs: exxonId, exxonLinksRemoved: linksRemoved, activeJobs: jobs.rows.length, expiredRows: expired.rows.length, runId }));
