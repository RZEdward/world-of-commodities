import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const path = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(path));
const checkedOn = "2026-12-06";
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
  while (n) { const rem = (n - 1) % 26; end = String.fromCharCode(65 + rem) + end; n = Math.floor((n - 1) / 26); }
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
const glencoreCompany = companies.rows.find((r) => r["Company ID"] === "co:glencore");
if (!glencoreCompany) throw new Error("Glencore not found in Company Registry.");
const sgOfficeId = "off:c97c5b936c10";
const nyOfficeId = "off:69d42612beea";
if (!offices.rows.some((r) => r["Office ID"] === sgOfficeId) || !offices.rows.some((r) => r["Office ID"] === nyOfficeId)) throw new Error("Registered Glencore offices missing.");

// Refresh SEFE Singapore graduate LNG with official deadline and full role scope.
const sefeLNG = jobs.rows.find((r) => r["Opportunity ID"] === "opp:sr-ross-20261120-sefe-graduate-lng-singapore");
if (!sefeLNG) throw new Error("Existing SEFE graduate LNG role not found.");
Object.assign(sefeLNG, {
  Deadline: "2026-12-16",
  Confidence: "High — official SEFE Singapore front-office posting checked 2026-12-06; employer states applications close 2026-12-16. Salary is undisclosed.",
  "Next Action": "Optional application before 16 Dec. The official posting covers LNG market analysis, cargo optimization, shipping, trade execution and P&L exposure. Ask whether a graduate intake is appropriate for a candidate with two years' full-time energy experience; direct LNG experience is not required.",
  Requirements: "Graduate LNG Trading programme in Singapore spanning market analysis, trade execution, exposure and P&L reporting, cargo and portfolio optimization, scheduling, shipping, freight, operations and risk. Requires a completed or near-completed Bachelor's/Master's in a quantitative or analytical discipline, Excel and strong analysis/communication; SQL/programming is advantageous. No direct LNG experience or numerical years minimum is stated. Official deadline 16 Dec 2026.",
});

const roleData = [
  {
    id: "opp:2026-12-06-glencore-trade-support-operations-analyst-singapore",
    city: "Singapore", officeId: sgOfficeId, role: "Trading Support Officer / Operations Analyst",
    link: "https://www.glencore.com/fr/careers/asia/R200001621", deadline: "2026-12-31",
    comp: "About USD 80,000/year estimated gross total cash midpoint; low confidence",
    candidate: 3, roleFit: 2.5, desk: 5.5, earnings: 5.5, location: 8.9, total: 5.3,
    function: "Trading Operations / Middle Office", commodity: "Oil; Natural gas; Carbon",
    horizon: "Trade processing and settlement; not a market-forecasting horizon",
    experience: "Minimum 2+ years in trading operations or middle/back office within oil/commodities or related markets",
    fit: "Low — trading-operations/middle-office role; required operations experience is not established",
    next: "Very low priority. Apply only if you are willing to pivot from fundamental analysis into operations/middle office. It supports Glencore Oil, Gas and Carbon businesses but focuses on reconciliations, confirmations, invoices, margin/collateral and controls; the employer requires 2+ years of trading operations or middle/back-office experience.",
    requirements: "Support Glencore oil, gas and carbon trading operations through trade/cost reconciliation, contract and invoice generation, mismatch resolution, carbon-credit registry workflows, counterparty/credit exposure and margin/collateral management, exchange user/limit administration and recurring-workflow automation. Requires 2+ years in trading operations or middle/back office within oil/commodities or related markets, strong reconciliation and Excel, ETRM/exchange/margining familiarity, carbon workflows and basic automation.",
    candidateNotes: "3/10. Familiarity with energy trading context and analytics is useful, but the core requirement is 2+ years in trading operations or middle/back office, with reconciliation, ETRM, margin, carbon-credit registry and invoice workflows not shown in Ross's experience.",
    roleNotes: "2.5/10. Supports real oil/gas/carbon trading activity at a high-priority firm, but the job is operational control and settlement rather than market analysis, quant modelling or commercial optimization.",
    compNotes: "The employer does not disclose compensation. Broad low-confidence Singapore trading-support/operations estimate; bonus and grade are unknown. It is likely materially below Ross's current USD 100,000 base; verify before applying.",
  },
  {
    id: "opp:2026-12-06-glencore-junior-trade-analyst-new-york",
    city: "New York", officeId: nyOfficeId, role: "Junior Trade Analyst — ST Shipping",
    link: "https://www.glencore.com/en/careers/us/us-career?jobId=R200001843", deadline: "2026-12-18",
    comp: "About USD 95,000/year estimated gross total cash midpoint; low confidence",
    candidate: 4, roleFit: 4, desk: 6, earnings: 5.5, location: 9.7, total: 6.1,
    function: "Trade Analytics / Shipping & Chartering Support", commodity: "Multiple commodities; freight/shipping",
    horizon: "Deal netbacks and trade/freight activity; no explicit market horizon",
    experience: "1–2 years relevant analytics, logistics, shipping, commodities, operations or related experience",
    fit: "Low-to-medium — strong analytical transfer; shipping/freight and work authorization are open gaps",
    next: "Consider only if a shipping/chartering support route is appealing and U.S. work authorization is feasible. The official posting is open through 18 Dec, but the work is commercial/logistics support rather than power or gas market analysis. The posted base range is USD 75,000–95,000, plus an unquantified discretionary bonus.",
    requirements: "Support ST Shipping trading, chartering and operations with netback calculations, deal entry and trade clearances; analyze commodity/freight/pricing data and market fundamentals; monitor fleet/vessel performance; prepare reports and dashboards. Requires bachelor's degree, 1–2 years in analytics/logistics/shipping/commodities/operations or related field, advanced Excel and quantitative/problem-solving skills. Employer states base salary USD 75,000–95,000 plus discretionary bonus. No visa-sponsorship statement was found.",
    candidateNotes: "4/10. Two years in energy-market modelling and trader-facing analysis meet the broad experience band and quantitative skills transfer. No shipping, freight, vessel, chartering or US-market experience is evident; U.S. work authorization is unconfirmed.",
    roleNotes: "4/10. The job has commercial contact with trading and chartering teams and quantitative netback/market-data analysis, but its center of gravity is shipping and operational support rather than a power/gas analyst seat.",
    compNotes: "Official base salary range is USD 75,000–95,000. USD 85,000 midpoint plus an unquantified discretionary bonus; USD 95,000 total-cash estimate is a low-confidence working midpoint. Bonus is not guaranteed.",
  },
];
for (const d of roleData) {
  if (jobs.rows.some((r) => r["Opportunity ID"] === d.id) || expired.rows.some((r) => r["Opportunity ID"] === d.id)) throw new Error(`Role already exists: ${d.id}`);
  const rep = Number(glencoreCompany["Company Reputation Score /10"] ?? 5);
  const score = Math.round((0.15*d.candidate + 0.25*d.roleFit + 0.15*d.desk + 0.15*d.earnings + 0.05*rep + 0.25*d.location)*10)/10;
  if (score !== d.total) throw new Error(`Score mismatch for ${d.id}: ${score}`);
  const office = offices.rows.find((r) => r["Office ID"] === d.officeId);
  jobs.rows.push({
    Company: "Glencore", Location: d.city, Role: d.role, Business: "Physical Commodity Trader",
    "Role Function": d.function, Commodity: d.commodity, "Market Geography": d.city === "Singapore" ? "Global trading operations" : "Global commodities and freight markets",
    "Time Horizon": d.horizon, "Experience Requirement (years)": d.experience,
    Owner: "Ross", Status: "New", Recruiter: "Direct employer application", Link: d.link,
    Posted: "Not stated by employer", "Date Found": checkedOn, Deadline: d.deadline,
    Fit: d.fit, Confidence: "High — current official Glencore vacancy checked 2026-12-06; location and deadline stated by employer.",
    "Next Action": d.next, Requirements: d.requirements, "Opportunity ID": d.id,
    "Company ID": "co:glencore", "Scope Status": "In Scope",
    "Office(s) (source text)": d.city === "New York" ? "New York, NY — ST Shipping team; source does not name the street address" : "Singapore, Singapore — Glencore Oil/Gas/Carbon trading operations",
    "Office(s) (registry links)": d.officeId,
    "Candidate Fit Score /10": d.candidate, "Candidate Fit Notes": d.candidateNotes,
    "Role / Desk Outlook Score /10": d.desk,
    "Role / Desk Outlook Notes": `${d.desk}/10 provisional. Employer confirms direct support to Glencore trading/chartering or oil, gas and carbon desk activity. No team-specific P&L evidence is public.`,
    "Total Compensation Expectation (USD)": d.comp, "Compensation Estimate Notes": d.compNotes,
    "Role Fit Score /10": d.roleFit, "Role Fit Notes": d.roleNotes,
    "Expected Earnings Score /10": d.earnings,
    "Expected Earnings Notes": "Provisional estimate for the role's stated level; pay and bonus progression are uncertain and this is not a hiring-probability measure.",
    "Location Fit Score /10": d.location, "Total Score /10": d.total,
    "Total Score Status": "Provisional — official live posting; low role/candidate fit; pay or bonus partly estimated",
  });
  links.rows.push({
    "Opportunity ID": d.id, "Office ID": d.officeId, "Location ID": office["Location ID"],
    Company: "Glencore", Office: office.Office, City: d.city, Relation: "role_location",
    "Source location text": d.city === "New York" ? "Official posting: New York, NY; ST Shipping team" : "Official posting: Singapore, Singapore",
    Confidence: "High for registered city; exact team seating is not stated.",
    Notes: "Linked to the registered Glencore office in the stated city.", Owner: "Ross",
  });
}

const runId = "sr:ross:2026-12-06:008:glencore-role-deadlines";
if (runs.rows.some((r) => r["Search Run ID"] === runId) || coverage.rows.some((r) => r["Run ID"] === runId)) throw new Error(`Run already exists: ${runId}`);
runs.rows.push({
  "Search Run ID": runId, "Started On": checkedOn, "Completed On": checkedOn,
  "Scope Version": "weekly-fast-coverage-2026-12-06-priority-employer-follow-up",
  "Run Type": "Glencore official careers inventory follow-up and deadline check",
  "Run Status": "Completed for the Glencore posting slice; ranked-company global sweep remains incomplete.",
  "Sources Checked": "Official Glencore Asian and US Careers pages; official SEFE Singapore LNG posting.",
  "Candidates Found": 3, "Promoted": 2, "Duplicates": 0, "Rejected": 1,
  "Notes": "Added Glencore Singapore Trading Support Officer/Operations Analyst (deadline 31 Dec; 2+ years trading operations/middle-office gate) and Glencore New York Junior Trade Analyst, ST Shipping (deadline 18 Dec; USD 75–95k base plus discretionary bonus). Refreshed existing SEFE Graduate LNG Singapore row to the official 16 Dec deadline. Glencore Trading Analyst Intern Carbon was excluded because the official posting requires the candidate to be pursuing a degree.",
  Owner: "Ross", "Locations Covered": "Singapore; New York",
  "Masters Cities Covered": "Not in scope", "Companies Covered": "Glencore; SEFE",
  "Source Families": "Official employer career pages",
  "New Roles": 2, "Updated Roles": 1, "Expired Roles": 0, "New Masters": 0, "Updated Masters": 0,
  "Companies Added": 0, "Offices Added": 0, "Recruiter Leads": 0, "Unsolicited Routes": 0,
  "Deadline Flags": 3, "Elapsed Minutes": null, "Search Tool Calls": 5, "Codex Usage": "not surfaced",
  "Coverage Gaps": "Targeted employer follow-up only; this does not check all ranked-company career inventories or all registered cities.",
  "Cadence Changes": "None", "Results Summary": "Two current Glencore roles added, both with material fit tradeoffs; SEFE LNG deadline and role description refreshed. One student internship excluded.",
});
coverage.rows.push({
  "Run ID": runId, "Checked On": checkedOn, Language: "English", "Cadence Used": "Weekly fast-coverage employer follow-up",
  "Search Family": "Glencore official career postings and approaching deadlines",
  "Source / Platform": "Glencore Careers; SEFE Careers",
  "Market / Location Scope": "Singapore; New York",
  "Company Category / Rank Band": "Tier 1 physical commodity trader; power/gas trader",
  "Query Pack / Search Terms": "Glencore Singapore trading support; Glencore New York junior trade analyst; carbon desk trading analyst intern; SEFE Singapore LNG graduate",
  "Items Reviewed": 3, "Relevant Leads": 2, "Updated Records": 1, Rejected: 1,
  "Yield / Evidence Notes": "Glencore roles are official and live, deadlines 31 Dec and 18 Dec respectively. One is trade operations/middle office; one is shipping/chartering support. Carbon desk internship requires active enrolment. SEFE Singapore graduate LNG official deadline confirmed 16 Dec.",
  "Cadence Recommendation": "Recheck Glencore Junior Trade Analyst by 18 Dec and SEFE graduate LNG by 16 Dec; consider fit gates before applying.",
  "Source URLs": "https://www.glencore.com/fr/careers/asia/R200001621; https://www.glencore.com/en/careers/us/us-career?jobId=R200001843; https://www.glencore.com/en/careers/asia/R200001794; https://careers.sefe.eu/job/Graduate-LNG-(mfd)/1568-en_GB/",
  "New Roles": 2, "Registry Candidates": 0, Duplicates: 0, "Elapsed Minutes": null, "Next Review On": "2026-12-13",
});

for (const target of [jobs, links, runs, coverage]) writeSheet(target);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${path}.next`;
await blob.save(temp);
await fs.copyFile(temp, path);
await fs.unlink(temp);
console.log(JSON.stringify({ added: roleData.map((x) => x.id), refreshed: sefeLNG["Opportunity ID"], activeJobs: jobs.rows.length, runId }));
