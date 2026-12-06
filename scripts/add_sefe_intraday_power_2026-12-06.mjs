import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const path = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));
const checkedOn = "2026-12-06";
const roleId = "opp:2026-12-06-sefe-graduate-intraday-power-trading-london";
const officeId = "off:sefe-london-role-city";
function readSheet(name) {
  const sheet = workbook.worksheets.getItem(name);
  const values = sheet.getUsedRange().values;
  const headers = values[0].map((v) => String(v ?? "").trim());
  const rows = values.slice(1).filter((r) => r.some((v) => v !== null && v !== ""))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? null])));
  return { sheet, table: sheet.tables.items[0], headers, rows };
}
function writeSheet(target) {
  let end = "", n = target.headers.length;
  while (n) { const r = (n - 1) % 26; end = String.fromCharCode(65 + r) + end; n = Math.floor((n - 1) / 26); }
  const matrix = [target.headers, ...target.rows.map((r) => target.headers.map((h) => r[h] ?? null))];
  target.sheet.getRange(`A1:${end}${matrix.length}`).values = matrix;
  if (target.table) target.table.resize(`A1:${end}${matrix.length}`);
}
const jobs = readSheet("Jobs");
const expired = readSheet("Expired Roles");
const companies = readSheet("Company Registry");
const offices = readSheet("Office Registry");
const links = readSheet("Job Location Links");
const runs = readSheet("Search Runs");
const coverage = readSheet("Search Coverage Log");
if (!companies.rows.some((r) => r["Company ID"] === "co:sefe")) throw new Error("SEFE is not in the Company Registry.");
if (jobs.rows.some((r) => r["Opportunity ID"] === roleId) || expired.rows.some((r) => r["Opportunity ID"] === roleId)) throw new Error("SEFE role already exists.");
if (offices.rows.some((r) => r["Office ID"] === officeId)) throw new Error("SEFE city office link already exists.");

// The employer lists London but no street office address. Use only the registered
// London city anchor and label it explicitly as a city-level role location.
offices.rows.push({
  Company: "SEFE", Office: "London — role location; street address not stated",
  Coordinates: "51.5072, -0.1276",
  "Source URL": "https://careers.sefe.eu/job/London-Graduate-Intraday-Power-Trading-(mfd)-NW1-3BF/1571-en_GB/",
  "Checked On": checkedOn,
  Confidence: "High for London role location; no specific office street address published. Coordinates are the Location Registry's London city anchor.",
  "Research Notes": "SEFE's official vacancy names London, United Kingdom and postcode NW1 3BF in the URL, but no office address is stated in the posting. Coordinates intentionally use the registered London city anchor; not an exact workplace pin.",
  "Office ID": officeId, "Company ID": "co:sefe", "Location ID": "loc:london",
  "Coordinate Precision": "City-level — role location only; exact office not stated", Owner: "Ross",
});

const role = {
  Company: "SEFE", Location: "London", Role: "Graduate — Intraday Power Trading (m/f/d)",
  Business: "Integrated Energy / Oil & Gas", "Role Function": "Power Analysis / Intraday Trading",
  Commodity: "Power", "Market Geography": "Great Britain; European power markets",
  "Time Horizon": "Intraday",
  "Experience Requirement (years)": "Graduate programme; quantitative Bachelor's or Master's completed or due before programme start; no years minimum stated",
  Owner: "Ross", Status: "New", Recruiter: "Direct employer application",
  Link: "https://careers.sefe.eu/job/London-Graduate-Intraday-Power-Trading-(mfd)-NW1-3BF/1571-en_GB/",
  Posted: "2026-11-16", "Date Found": checkedOn, Deadline: "2026-12-16",
  Fit: "Medium — close skill fit; graduate-level programme may be a step down",
  Confidence: "High — current official SEFE posting checked 2026-12-06; deadline 2026-12-16; role location London. Salary is not disclosed.",
  "Next Action": "Optional application before 16 Dec if willing to consider a graduate-level title and shift-based intraday desk rota. Strong content match to GB intraday rotation, power-market modelling and Python tools, but the programme is designed for graduates and introduces live trading gradually; check whether SEFE considers candidates with two years' experience.",
  Requirements: "Analyze short-term power markets; develop forecasting, optimization, scenario and risk models; build automated monitoring and decision-support tools; translate market data into trading insight; gradually move into live intraday trading on a shift rota, including weekends and public holidays. Requires a completed or soon-to-be-completed quantitative bachelor's or master's, Python/programming, strong problem-solving, interest in AI, communication and collaboration. Employer lists no minimum years of experience.",
  "Opportunity ID": roleId, "Company ID": "co:sefe", "Scope Status": "In Scope",
  "Office(s) (source text)": "London, United Kingdom; postcode NW1 3BF in URL; office street address not stated",
  "Office(s) (registry links)": officeId,
  "Candidate Fit Score /10": 7, "Candidate Fit Notes": "7/10. Strong direct match to power-market modelling, Python, forecasting/optimization and a prior GB intraday rotation. The experience profile is beyond a typical graduate entrant, and the role begins as a graduate programme rather than an experienced analyst hire.",
  "Role / Desk Outlook Score /10": 6.5, "Role / Desk Outlook Notes": "6.5/10 provisional. Official posting describes live intraday trading, position management and trader-facing quantitative tools; no desk-level P&L is public.",
  "Total Compensation Expectation (USD)": "About USD 68,000/year estimated gross total cash midpoint; low confidence",
  "Compensation Estimate Notes": "Employer says competitive salary plus bonus but publishes no range. Working London graduate-market estimate: GBP 45,000–60,000 base, roughly USD 58,000–78,000 using ECB 4 Dec 2026 reference cross-rate (EUR/USD 1.0801; EUR/GBP 0.83413); variable bonus not quantified. Use USD 68,000 as an approximate total-cash midpoint only, not an employer figure.",
  "Role Fit Score /10": 5, "Role Fit Notes": "5/10. Power and analytics work are highly relevant, but the route is explicitly graduate-level, becomes shift-based live trading and is less analyst-focused than Ross's preferred desk-embedded modelling roles.",
  "Expected Earnings Score /10": 4.5, "Expected Earnings Notes": "Low-confidence early-career London estimate; employer does not disclose salary or bonus. Lower than Ross's current USD 100,000 base and not an earnings-led target.",
  "Location Fit Score /10": 6.4,
  "Total Score /10": 5.8,
  "Total Score Status": "Provisional — employer-confirmed live role; salary estimated; graduate-level / experience-level fit is uncertain",
};
jobs.rows.push(role);
links.rows.push({
  "Opportunity ID": roleId, "Office ID": officeId, "Location ID": "loc:london",
  Company: "SEFE", Office: offices.rows.at(-1).Office, City: "London", Relation: "role_location",
  "Source location text": "Official employer listing: London, United Kingdom; exact office address not stated",
  Confidence: "High for city; city-anchor map coordinate only",
  Notes: "Do not interpret the London city anchor as the SEFE office building.", Owner: "Ross",
});

const runId = "sr:ross:2026-12-06:006:london-role-continuation";
if (runs.rows.some((r) => r["Search Run ID"] === runId) || coverage.rows.some((r) => r["Run ID"] === runId)) throw new Error(`Run already logged: ${runId}`);
runs.rows.push({
  "Search Run ID": runId, "Started On": checkedOn, "Completed On": checkedOn,
  "Scope Version": "weekly-fast-coverage-2026-12-06-london-continuation",
  "Run Type": "Targeted London role search and live deadline check",
  "Run Status": "Completed for this search slice; overall 438-ranked-employer manual ATS fallback remains incomplete.",
  "Sources Checked": "Official SEFE Careers; official EDF Trading career opportunities; recruiter LinkedIn listing for confidential Geneva power analyst.",
  "Candidates Found": 4, "Promoted": 1, "Duplicates": 0, "Rejected": 2,
  "Notes": "Added SEFE Graduate Intraday Power Trading (London), a live official role with 16 Dec 2026 deadline; marked its graduate-level/down-level and shift-rota tradeoffs. SEFE Graduate Power Origination was excluded because the posting requires fluency in German and English. EDF Trading Junior Power Trader is a lower-priority trade-first lead on employer-linked job-board mirrors; employer job detail/live application was not independently verified. Talentedge recruiter lists a strong Geneva European Power Fundamentals Analyst for a confidential international trader, but employer is undisclosed; retained as an unverified recruiter lead in coverage log rather than inventing a company registry record.",
  Owner: "Ross", "Locations Covered": "London; Geneva recruiter discovery",
  "Masters Cities Covered": "Not in scope", "Companies Covered": "SEFE; EDF Trading; confidential Geneva employer not identified",
  "Source Families": "Official employer careers pages; LinkedIn recruiter posting; job-board mirrors",
  "New Roles": 1, "Updated Roles": 0, "Expired Roles": 0, "New Masters": 0, "Updated Masters": 0,
  "Companies Added": 0, "Offices Added": 1, "Recruiter Leads": 1, "Unsolicited Routes": 0,
  "Deadline Flags": 1, "Elapsed Minutes": null, "Search Tool Calls": 4, "Codex Usage": "not surfaced",
  "Coverage Gaps": "This covers one London employer vacancy and recruiter discovery, not all registered cities or ranked employers. The complete 438-ranked-company manual ATS fallback and broader city-by-city sweep remain outstanding.",
  "Cadence Changes": "None", "Results Summary": "One new employer-confirmed London power role added; deadline 16 Dec. One German-language-gated SEFE graduate role excluded. Geneva confidential-trader lead needs employer identity verification.",
});
coverage.rows.push({
  "Run ID": runId, "Checked On": checkedOn, Language: "English", "Cadence Used": "Weekly fast coverage",
  "Search Family": "London ranked-company postings; recruiter-led Geneva power analyst discovery",
  "Source / Platform": "SEFE Careers; EDF Trading Careers; LinkedIn / Talentedge",
  "Market / Location Scope": "London; Geneva",
  "Company Category / Rank Band": "Registered energy companies; trading-focused employer discovery",
  "Query Pack / Search Terms": "intraday power trading graduate London; power origination London; European power fundamentals analyst Geneva",
  "Items Reviewed": 4, "Relevant Leads": 2, "Updated Records": 1, Rejected: 2,
  "Yield / Evidence Notes": "SEFE Intraday Power Trading is live on employer site, closes 16 Dec 2026. SEFE Power Origination requires German fluency and is excluded. EDF Junior Power Trader is mirror-only and more trading-led. Talentedge Geneva power fundamentals analyst is recruiter-listed but confidential employer not identified, so not added as a company-linked job.",
  "Cadence Recommendation": "Recheck the SEFE deadline before 16 Dec; identify employer behind Geneva recruiter lead before adding to Jobs.",
  "Source URLs": "https://careers.sefe.eu/job/London-Graduate-Intraday-Power-Trading-(mfd)-NW1-3BF/1571-en_GB/; https://careers.sefe.eu/job/London-Graduate-Power-Origination-(mfd)-NW1-3BF/1569-en_GB/; https://www.edftrading.com/careers/job-opportunities; https://ch.linkedin.com/jobs/view/european-power-fundamentals-analyst-at-talentedge-4487488817",
  "New Roles": 1, "Registry Candidates": 0, Duplicates: 0, "Elapsed Minutes": null, "Next Review On": "2026-12-13",
});

for (const target of [jobs, offices, links, runs, coverage]) writeSheet(target);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${path}.next`;
await blob.save(temp);
await fs.copyFile(temp, path);
await fs.unlink(temp);
console.log(JSON.stringify({ roleId, officeId, activeJobs: jobs.rows.length, runId }));
