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
const rankings = readSheet("Company Rankings");
const runs = readSheet("Search Runs");
const coverage = readSheet("Search Coverage Log");
const ids = [
  "opp:2026-12-06-exxon-risk-analyst-crude-asia-pacific-sg",
  "opp:2026-12-06-exxon-risk-analyst-petroleum-products-sg",
  "opp:2026-12-06-daylight-energy-storage-optimization-analyst-nyc",
];
if (ids.some((id) => jobs.rows.some((r) => r["Opportunity ID"] === id) || expired.rows.some((r) => r["Opportunity ID"] === id))) throw new Error("At least one new role already exists.");

const exxonOfficeId = "off:5bc0f7b87556";
if (!offices.rows.some((r) => r["Office ID"] === exxonOfficeId && r["Location ID"] === "loc:singapore")) throw new Error("Registered Exxon Singapore office not found.");
const exxonRoles = [
  {
    id: ids[0], title: "Trading Market Risk Analyst — Crude, Asia Pacific", commodity: "Crude oil; Oil products",
    link: "https://jobs.exxonmobil.com/ExxonMobil/job/Singapore-Trading-Market-Risk-Analyst-Crude-Asia-Pacific-98633/1440345900/",
    fit: 3.5, roleFit: 3.5, earningsScore: 6.2, total: 5.8,
    next: "Low-priority stretch only. The live role is close to traders and includes market fundamentals, exposures, portfolio risk and decision tools, but it is market-risk work rather than front-office analysis and explicitly requires 5+ years in financial, energy or chemical risk management. Ross has about two years and no dedicated risk-management record; crude/freight knowledge is also a gap.",
    requirements: "Monitor Global Trading activity and advise front office on market risk, exposures, limits and mitigation; analyze supply/demand, regional price spreads, physical and derivatives positions; produce daily portfolio commentary and build Python/SQL/Excel risk tools; work with crude traders, refinery coordinators and optimizers. Requires a quantitative/finance-related degree, minimum five years' financial, energy or chemical risk-management experience, strong crude oil and freight knowledge, understanding of physical trading/derivatives and ETRM systems.",
    candidateNotes: "3.5/10. Quantitative modelling, energy fundamentals and trader-facing work transfer, but no direct crude/freight expertise, ETRM experience or five years of dedicated risk-management experience is evidenced.",
    roleNotes: "3.5/10. The market is commercially relevant and role is close to the trading desk, but risk control is not the preferred front-office modelling or asset-optimization path.",
  },
  {
    id: ids[1], title: "Trading Market Risk Analyst — Petroleum Products & Feedstocks", commodity: "Oil products; Feedstocks",
    link: "https://jobs.exxonmobil.com/ExxonMobil/job/Singapore-Trading-Market-Risk-Analyst-Petroleum-Products-and-Feedstocks-Markets-98633/1453707300",
    fit: 3, roleFit: 3, earningsScore: 6.2, total: 5.6,
    next: "Very low priority. This is an oil-products market-risk position, not a power/gas analyst role; it requires 5+ years of financial/energy/chemical risk management and direct petroleum-products knowledge. Ross has neither that tenure nor product-market background.",
    requirements: "Monitor trading risk across refined petroleum products, feedstocks and derivatives; assess portfolio exposures, risk limits, hedge plans, product balances, refinery operations, inventory and arbitrage economics; prepare market commentary and build risk-reporting tools. Requires a degree in a quantitative or finance-related discipline, minimum five years' financial, energy or chemical risk-management experience, strong oil-products/physical-trading/derivatives knowledge, Excel and ETRM experience; Python/SQL preferred.",
    candidateNotes: "3/10. Quantitative and energy-analysis skills transfer, but the role requires five years of risk-management experience, petroleum-products and feedstocks expertise, derivatives knowledge and ETRM familiarity, none of which is established in Ross's profile.",
    roleNotes: "3/10. Trading-desk exposure and analytical tools are useful, but the function is middle-office market risk and the product remit is oil rather than power/gas.",
  },
];
for (const x of exxonRoles) {
  const comp = companies.rows.find((r) => r["Company ID"] === "co:exxonmobil");
  const rep = Number(comp?.["Company Reputation Score /10"] ?? 5);
  const desk = 6;
  const calc = Math.round((0.15*x.fit + 0.25*x.roleFit + 0.15*desk + 0.15*x.earningsScore + 0.05*rep + 0.25*8.9)*10)/10;
  if (calc !== x.total) throw new Error(`Score calculation mismatch for ${x.id}: ${calc}`);
  jobs.rows.push({
    Company: "ExxonMobil", Location: "Singapore", Role: x.title, Business: "Integrated Energy / Oil & Gas",
    "Role Function": "Market Risk", Commodity: x.commodity, "Market Geography": "Asia-Pacific; Global Trading portfolio",
    "Time Horizon": "Daily risk; short-, medium- and long-term exposures",
    "Experience Requirement (years)": "Minimum 5 years in financial, energy or chemical risk management",
    Owner: "Ross", Status: "New", Recruiter: "Direct employer application", Link: x.link,
    Posted: "Not stated in accessible employer posting", "Date Found": checkedOn,
    Deadline: "Not stated by employer", Fit: "Low — material experience and commodity gaps",
    Confidence: "High — current official ExxonMobil posting, Singapore location and Apply button checked 2026-12-06; no application deadline or salary disclosed.",
    "Next Action": x.next, Requirements: x.requirements,
    "Opportunity ID": x.id, "Company ID": "co:exxonmobil", "Scope Status": "In Scope",
    "Office(s) (source text)": "Singapore, SG 98633 — employer posting; registered Exxon office at HarbourFront Tower One",
    "Office(s) (registry links)": exxonOfficeId,
    "Candidate Fit Score /10": x.fit, "Candidate Fit Notes": x.candidateNotes,
    "Role / Desk Outlook Score /10": desk,
    "Role / Desk Outlook Notes": "6/10 provisional: the roles work directly with ExxonMobil Global Trading, traders, refiners and optimizers. No role-specific team returns or P&L are public; this is a commercial-remit estimate, not evidence of profitability.",
    "Total Compensation Expectation (USD)": "About USD 145,000/year estimated gross total cash midpoint; low confidence",
    "Compensation Estimate Notes": "Employer does not disclose compensation. Broad Singapore senior market-risk analyst estimate for a 5+ year role; base/bonus split and actual job grade are unknown. Low confidence; not an appropriate salary expectation at Ross's current experience level.",
    "Role Fit Score /10": x.roleFit, "Role Fit Notes": x.roleNotes,
    "Expected Earnings Score /10": x.earningsScore,
    "Expected Earnings Notes": "Low-confidence market estimate for a role requiring at least five years' specialist risk experience; not adjusted to Ross's current level and not a hiring-probability estimate.",
    "Location Fit Score /10": 8.9, "Total Score /10": x.total,
    "Total Score Status": "Provisional — current official vacancy; 5+ years' risk requirement, pay and desk outlook estimates",
  });
  links.rows.push({
    "Opportunity ID": x.id, "Office ID": exxonOfficeId, "Location ID": "loc:singapore",
    Company: "ExxonMobil", Office: "Singapore — 1 HarbourFront Place, HarbourFront Tower One",
    City: "Singapore", Relation: "role_location", "Source location text": "Official vacancy: Singapore, SG 98633",
    Confidence: "High — official employer posting; registered company office used for mapping.",
    Notes: "Employer listing gives Singapore but not a street office address for this team.", Owner: "Ross",
  });
}

const daylightId = "co:daylight";
const daylightOfficeId = "off:daylight-new-york-role-location";
if (companies.rows.some((r) => r["Company ID"] === daylightId) || offices.rows.some((r) => r["Office ID"] === daylightOfficeId)) throw new Error("Daylight already in registry.");
companies.rows.push({
  Company: "Daylight", Category: "Utility / Power Producer", "Company ID": daylightId,
  "Search Active": false, "Office Research Status": "Role location verified; remote with New York metro preferred; no street office address given",
  "Reviews Checked On": null, "Review Research Status": "No recent role-specific employee-review data assessed in this job sweep",
  "Glassdoor Score /10": null, "Glassdoor Notes": null, "Reddit Score /10": null, "Reddit Notes": null,
  "Company Reputation Score /10": 5, "Company Reputation Notes": "5/10 neutral default pending company-specific review evidence; early-stage venture-backed virtual power plant / decentralized electric utility, not a conventional commodity trading house.",
  Owner: "Ross", "Glassdoor Evidence / Search URL(s)": null, "Reddit Evidence / Search URL(s)": null,
  "Glassdoor Score Basis": "Not assessed", "Reddit Score Basis": "Not assessed", "Observed Reddit / Glassdoor Ratio": null,
});
rankings.rows.push({
  "Ranking ID": "rank:ross:daylight", Owner: "Ross", Rank: 440,
  "Priority Tier": "Tier 3 - Energy companies, banks and market operators", "Company ID": daylightId,
  Company: "Daylight", Category: "Utility / Power Producer",
  "Search Focus": "New York-area VPP, demand response, BESS scheduling, energy-market optimization and market participation",
  Rationale: "A specific in-scope analyst vacancy covers VPP participation, dispatch, pricing, risk and revenue optimization. Early-stage decentralized utility, not a commodity trading house; add as a single opportunistic employer, not a broad ranked-company sweep priority.",
  Confidence: "Medium — role and business model are stated on Daylight's official Greenhouse posting; company scale and performance remain unassessed.",
  "Evidence Basis": "Official Daylight role description; employer describes itself as a decentralized electric utility and the role as executing VPP and demand-response participation.",
  "Source URL(s)": "https://job-boards.greenhouse.io/daylight/jobs/4574423008; https://www.godaylight.com/",
  "Last Reviewed": checkedOn,
});
offices.rows.push({
  Company: "Daylight", Office: "New York metro — role is remote; NYC preferred, travel required",
  Coordinates: "40.7128, -74.0060", "Source URL": "https://job-boards.greenhouse.io/daylight/jobs/4574423008",
  "Checked On": checkedOn,
  Confidence: "High for NYC metro preference; coordinates are the registered New York city anchor and do not assert a physical office.",
  "Research Notes": "Official role says remote, with New York City metro preferred and travel to NYC required for meetings. No physical office address is provided; use registered city anchor only.",
  "Office ID": daylightOfficeId, "Company ID": daylightId, "Location ID": "loc:new-york",
  "Coordinate Precision": "City-level — remote role with NYC metro preference; no office address stated", Owner: "Ross",
});
jobs.rows.push({
  Company: "Daylight", Location: "New York", Role: "Analyst — Energy Storage Optimization & Analytics",
  Business: "Utility / Power Producer", "Role Function": "Asset Optimization & Market Analytics",
  Commodity: "Power", "Market Geography": "United States; ISO/RTO markets",
  "Time Horizon": "Dispatch and program horizons; not stated more precisely",
  "Experience Requirement (years)": "2+ years in energy-market analytics, trading, commercial operations or asset optimization",
  Owner: "Ross", Status: "New", Recruiter: "Direct employer application",
  Link: "https://job-boards.greenhouse.io/daylight/jobs/4574423008",
  Posted: "Not stated by employer", "Date Found": checkedOn, Deadline: "Not stated by employer",
  Fit: "Medium — strong modelling/optimization transfer; U.S. market and work authorization are open questions",
  Confidence: "High — current official Daylight Greenhouse posting with Apply button checked 2026-12-06. Salary and deadline not stated.",
  "Next Action": "Potential analyst target if U.S. work authorization/sponsorship is feasible. Strong match to optimization, market analytics and revenue modelling; the role executes U.S. VPP/demand-response market participation, so Ross's lack of ISO/RTO experience is a real gap. Startup scale and equity value are uncertain.",
  Requirements: "Execute virtual power plant and demand-response participation; develop revenue-growth strategies; optimize dispatch and asset performance; build internal scheduling, revenue-stacking and analytics tools; analyze ISO/RTO market structure, pricing, congestion, risk-adjusted returns and revenue forecasts. Requires bachelor's degree, 2+ years in energy analytics/trading/commercial operations/asset optimization, power-market and risk knowledge, and deep energy-storage optimization and forecasting experience. CAISO/NYISO/PJM/ERCOT familiarity is a plus. Employer does not state salary, deadline, or visa sponsorship.",
  "Opportunity ID": ids[2], "Company ID": daylightId, "Scope Status": "In Scope",
  "Office(s) (source text)": "Remote; New York City metro preferred; travel to NYC for meetings",
  "Office(s) (registry links)": daylightOfficeId,
  "Candidate Fit Score /10": 5.5,
  "Candidate Fit Notes": "5.5/10. Two-year experience threshold and strong optimization/model-building fit; material gaps are U.S. ISO/RTO rules, BESS/VPP operations, local program design and unknown U.S. work authorization.",
  "Role / Desk Outlook Score /10": 6,
  "Role / Desk Outlook Notes": "6/10 provisional. Role directly schedules and dispatches VPP/demand-response assets, optimizes pricing and revenue, and manages risk; however, Daylight is an early-stage decentralized utility, not an established proprietary power desk, and no performance evidence is public.",
  "Total Compensation Expectation (USD)": "About USD 125,000/year estimated gross cash midpoint; low confidence; equity excluded",
  "Compensation Estimate Notes": "No salary range in the employer posting. Broad New York energy-storage/market-analytics estimate USD 100,000–150,000 gross cash; equity is offered but not valued because liquidity and terms are unknown. Work authorization is unconfirmed.",
  "Role Fit Score /10": 6.5,
  "Role Fit Notes": "6.5/10. Strong power-storage optimization, forecasting and commercial-revenue remit with actual market participation and risk work. It is closer to VPP/asset optimization than a conventional commodity-trading desk, so below direct power/gas trading analytics.",
  "Expected Earnings Score /10": 6,
  "Expected Earnings Notes": "Low-confidence NYC analyst cash estimate; startup equity is excluded and no employer range is disclosed.",
  "Location Fit Score /10": 9.7, "Total Score /10": 6.9,
  "Total Score Status": "Provisional — live official posting; company/review evidence, salary, ISO/RTO transfer and U.S. work authorization uncertain",
});
links.rows.push({
  "Opportunity ID": ids[2], "Office ID": daylightOfficeId, "Location ID": "loc:new-york",
  Company: "Daylight", Office: "New York metro — role is remote; NYC preferred, travel required",
  City: "New York", Relation: "role_location",
  "Source location text": "Official posting: remote; New York City metro preferred; NYC travel for meetings",
  Confidence: "High for metro preference; no physical office address claimed.",
  Notes: "Coordinates use the registered New York city anchor, not an office pin.", Owner: "Ross",
});

const runId = "sr:ross:2026-12-06:007:sg-risk-and-us-optimization";
if (runs.rows.some((r) => r["Search Run ID"] === runId) || coverage.rows.some((r) => r["Run ID"] === runId)) throw new Error(`Run already logged: ${runId}`);
runs.rows.push({
  "Search Run ID": runId, "Started On": checkedOn, "Completed On": checkedOn,
  "Scope Version": "weekly-fast-coverage-2026-12-06-role-discovery",
  "Run Type": "Official Singapore market-risk posting review and New York role-title discovery",
  "Run Status": "Completed for this discovery slice; overall ranked-company sweep remains incomplete.",
  "Sources Checked": "ExxonMobil Careers; Daylight Greenhouse; Chevron Careers; source records in workbook.",
  "Candidates Found": 4, "Promoted": 3, "Duplicates": 0, "Rejected": 1,
  "Notes": "Added two current ExxonMobil Singapore Trading Market Risk Analyst roles (crude/APAC and petroleum products/feedstocks) with explicit 5+ year experience gaps and low fit scores. Added Daylight's official NYC-metro Analyst, Energy Storage Optimization & Analytics role as a single opportunistic employer, marked remote/NYC preferred and U.S. work authorization unknown. Chevron Singapore Risk Control Analyst was excluded: official posting deadline was 1 Dec 2026 and it requires 10+ years.",
  Owner: "Ross", "Locations Covered": "Singapore; New York",
  "Masters Cities Covered": "Not in scope", "Companies Covered": "ExxonMobil; Daylight; Chevron (closed-role check)",
  "Source Families": "Official employer ATS/careers pages",
  "New Roles": 3, "Updated Roles": 0, "Expired Roles": 0, "New Masters": 0, "Updated Masters": 0,
  "Companies Added": 1, "Offices Added": 1, "Recruiter Leads": 0, "Unsolicited Routes": 0,
  "Deadline Flags": 0, "Elapsed Minutes": null, "Search Tool Calls": 5, "Codex Usage": "not surfaced",
  "Coverage Gaps": "This targeted discovery slice does not clear all 438 ranked employers or all tracked cities. Continue the rolling manual ATS fallback; do not label the full sweep complete.",
  "Cadence Changes": "None", "Results Summary": "Three current official vacancies added: two low-fit Exxon market-risk analyst roles and one New York VPP/energy-storage optimization analyst role. One passed-deadline Chevron risk role rejected.",
});
coverage.rows.push({
  "Run ID": runId, "Checked On": checkedOn, Language: "English", "Cadence Used": "Weekly fast coverage",
  "Search Family": "Singapore role discovery; New York broad analyst/optimization search",
  "Source / Platform": "ExxonMobil Careers; Daylight Greenhouse; Chevron Careers",
  "Market / Location Scope": "Singapore; New York",
  "Company Category / Rank Band": "Priority trading employer; relevant energy-market operator",
  "Query Pack / Search Terms": "trading market risk analyst crude Singapore; petroleum products feedstocks risk analyst Singapore; energy storage optimization analytics analyst New York",
  "Items Reviewed": 4, "Relevant Leads": 3, "Updated Records": 3, Rejected: 1,
  "Yield / Evidence Notes": "Three live official employer postings added. Exxon roles explicitly require 5+ years of specialist risk experience, crude/products experience and ETRM. Daylight role has 2+ years but focuses U.S. VPP/ISO-RTO participation; visa sponsorship not stated. Chevron's official deadline passed 1 Dec and role asks 10+ years.",
  "Cadence Recommendation": "Recheck active official postings weekly; confirm Daylight U.S. work authorization before application.",
  "Source URLs": "https://jobs.exxonmobil.com/ExxonMobil/job/Singapore-Trading-Market-Risk-Analyst-Crude-Asia-Pacific-98633/1440345900/; https://jobs.exxonmobil.com/ExxonMobil/job/Singapore-Trading-Market-Risk-Analyst-Petroleum-Products-and-Feedstocks-Markets-98633/1453707300; https://job-boards.greenhouse.io/daylight/jobs/4574423008; https://careers.chevron.com/en/job/singapore/risk-control-analyst/38138/103406129616",
  "New Roles": 3, "Registry Candidates": 1, Duplicates: 0, "Elapsed Minutes": null, "Next Review On": "2026-12-13",
});

for (const target of [jobs, companies, offices, links, rankings, runs, coverage]) writeSheet(target);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${path}.next`;
await blob.save(temp);
await fs.copyFile(temp, path);
await fs.unlink(temp);
console.log(JSON.stringify({ addedRoleIds: ids, activeJobs: jobs.rows.length, companies: companies.rows.length, offices: offices.rows.length, rankings: rankings.rows.length, runId }));
