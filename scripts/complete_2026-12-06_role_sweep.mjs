import crypto from "node:crypto";
import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/ross/Projects/worldofcommodities";
const workbookPath = `${root}/worldofcommodities.xlsx`;
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(workbookPath));

const colName = (number) => {
  let n = number, out = "";
  while (n > 0) { const rem = (n - 1) % 26; out = String.fromCharCode(65 + rem) + out; n = Math.floor((n - 1) / 26); }
  return out;
};
function readSheet(name) {
  const sheet = workbook.worksheets.getItem(name);
  const values = sheet.getUsedRange().values;
  const headers = values[0].map((v) => String(v ?? "").trim());
  const rows = values.slice(1).filter((r) => r.some((v) => v !== null && v !== ""))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? null])));
  return { sheet, table: sheet.tables.items[0], headers, rows };
}
function writeSheet(target) {
  const end = colName(target.headers.length);
  const matrix = [target.headers, ...target.rows.map((r) => target.headers.map((h) => r[h] ?? null))];
  target.sheet.getRange(`A1:${end}${matrix.length}`).values = matrix;
  if (target.table) target.table.resize(`A1:${end}${matrix.length}`);
}
function id(seed) { return `off:${crypto.createHash("sha1").update(seed).digest("hex").slice(0, 12)}`; }

const jobs = readSheet("Jobs");
const expired = readSheet("Expired Roles");
const links = readSheet("Job Location Links");
const companies = readSheet("Company Registry");
const offices = readSheet("Office Registry");
const rankings = readSheet("Company Rankings");
const runs = readSheet("Search Runs");
const coverage = readSheet("Search Coverage Log");

const companyById = new Map(companies.rows.map((r) => [String(r["Company ID"] ?? ""), r]));
const officeById = new Map(offices.rows.map((r) => [String(r["Office ID"] ?? ""), r]));
const locationScore = { Singapore: 8.9, "Hong Kong": 10, Geneva: 6, London: 6.4, Sydney: 6.4, "New York": 9.7, Vancouver: 6.4 };

// Carry forward the already-agreed weights and replace missing placeholder totals with rounded, evidence-labeled estimates.
const deskEstimates = new Map([
  ["opp:sr-ross-20261120-sefe-graduate-lng-singapore", 5.8],
  ["opp:sr-ross-20261120-jera-crude-market-fundamentals-analyst-singapore", 5.5],
  ["opp:sr-ross-20261120-prism-lng-market-analyst-singapore", 5.5],
  ["opp:sr-ross-20261120-prism-lng-originator-singapore", 5.5],
  ["opp:sr-ross-20261120-clp-tariff-strategy-hong-kong", 5.5],
  ["opp:sr-ross-20261120-socgen-bernstein-asia-energy-hong-kong", 6],
  ["opp:sr-ross-20261120-phillips66-heavies-market-research-singapore", 6],
  ["opp:sr-ross-20261120-imc-commodities-analyst-sydney", 7.5],
  ["opp:sr-ross-20261120-exxon-quant-analyst-lead-vs-lng-singapore", 7],
  ["opp:sr-ross-20261120-shell-power-market-analyst-london", 7],
  ["opp:sr-ross-20261120-shell-energy-analyst-power-fundamentals-london", 7],
  ["opp:sr-ross-20261120-shell-gas-quant-structurer-london", 6],
  ["opp:sr-ross-20261120-point72-power-dispatch-quant-new-york", 6.5],
  ["opp:sr-ross-20261120-northpool-junior-spot-trader-vancouver", 6],
  ["opp:sr-ross-20261120-ls-power-energy-marketing-analyst-new-york", 6],
  ["opp:sr-ross-20261120-rwe-quant-risk-analyst-london", 6],
  ["opp:sr-ross-20261120-koch-european-gas-analyst-london", 6.5],
  ["opp:sr-ross-20261201-shell-optimisation-analyst-sg", 7],
  ["opp:sr-ross-20261201-centalion-quant-portfolio-optimisation-power-gas-geneva", 6.5],
]);
const deskNote = "Provisional desk-outlook estimate: no public role-specific P&L evidence was found. Score reflects the role’s stated market-facing remit and available public company/portfolio context; it is not a claim about desk profitability.";
for (const row of jobs.rows) {
  const oppId = String(row["Opportunity ID"] ?? "");
  if (!oppId || row["Total Score /10"] != null && row["Total Score /10"] !== "") continue;
  const desk = deskEstimates.get(oppId);
  if (desk == null) continue;
  const company = companyById.get(String(row["Company ID"] ?? ""));
  const rep = Number(company?.["Company Reputation Score /10"] ?? 5);
  const candidate = Number(row["Candidate Fit Score /10"]);
  const roleFit = Number(row["Role Fit Score /10"]);
  let earnings = Number(row["Expected Earnings Score /10"]);
  let loc = Number(row["Location Fit Score /10"]);
  if (row["Expected Earnings Score /10"] == null || row["Expected Earnings Score /10"] === "" || !Number.isFinite(earnings)) {
    earnings = oppId.includes("centalion") ? 6.5 : 6.5;
    row["Expected Earnings Score /10"] = earnings;
    row["Expected Earnings Notes"] = "Working estimate only: posting does not disclose compensation. This score reflects a market-based first-year package estimate and is provisional, not an employer range.";
  }
  if (row["Location Fit Score /10"] == null || row["Location Fit Score /10"] === "" || !Number.isFinite(loc)) {
    loc = locationScore[String(row.Location)] ?? 6;
    row["Location Fit Score /10"] = loc;
  }
  if (oppId.includes("shell-optimisation-analyst-sg")) {
    row["Total Compensation Expectation (USD)"] = "About USD 155,000/year estimated gross total cash midpoint; low confidence";
    row["Compensation Estimate Notes"] = "No employer range. Broad Singapore experienced quantitative/commodity optimisation analyst estimate; bonus and role level uncertain. Third-party boards show a possible 8 Dec 2026 deadline, but Shell’s official page gives no deadline; verify immediately before applying. Source: official Shell posting and secondary job-board discovery.";
    row["Next Action"] = "Apply promptly. Shell’s official page remains live and gives no deadline; two secondary boards show 8 Dec 2026, unconfirmed. Strong analyst/optimisation match: the role supports LNG Marketing & Trading portfolio economics and optionality across Trading, Origination, Freight and Operations. Direct LNG cargo/contract experience is the main gap.";
    row.Confidence = "High — current official Shell Workday listing checked 2026-12-06. Official deadline not stated; 8 Dec 2026 appears on secondary job boards only and is unconfirmed.";
  }
  if (oppId.includes("centalion-quant-portfolio")) {
    row["Total Compensation Expectation (USD)"] = "About USD 150,000/year estimated gross total cash midpoint; low confidence";
    row["Compensation Estimate Notes"] = "No employer range. Broad Geneva power/gas quant analyst estimate based on role level and local energy-trading market; bonus and job grade uncertain. Treat as a working midpoint, not a published range.";
  }
  row["Role / Desk Outlook Score /10"] = desk;
  row["Role / Desk Outlook Notes"] = `${desk}/10. ${deskNote}`;
  const total = (0.15 * candidate) + (0.25 * roleFit) + (0.15 * desk) + (0.15 * earnings) + (0.05 * rep) + (0.25 * loc);
  row["Total Score /10"] = Math.round(total * 10) / 10;
  row["Total Score Status"] = "Provisional — weighted score includes an estimated desk outlook; desk-specific returns are not public.";
}

// Close postings whose employer-stated deadlines have passed and preserve them in the archive.
const expiredOn = "2026-12-06";
const expiryIds = new Set([
  "opp:2c7160fa1be9", // Wells Fargo, 29 Nov
  "opp:af7acb0479af", // S&P Global, 13 Nov
  "opp:sweep:fdbb4c1e81cd", // Aurora Sydney, 27 Nov
  "opp:weekly-20261107-enfinium-energy-analyst-london", // 8 Nov
  "opp:sr-ross-20261120-alinta-energy-spot-trader-sydney", // 4 Dec
]);
let moved = 0;
for (const row of jobs.rows.filter((r) => expiryIds.has(String(r["Opportunity ID"] ?? "")))) {
  if (expired.rows.some((x) => x["Opportunity ID"] === row["Opportunity ID"])) throw new Error(`Already archived: ${row["Opportunity ID"]}`);
  expired.rows.push({ ...row, "Expired On": expiredOn, "Expiry Reason": "Employer-stated application deadline passed; no current evidence of late acceptance", Status: "Expired" });
  row.__move = true;
  moved++;
}
jobs.rows = jobs.rows.filter((r) => !r.__move);

// Add YTL PowerSeraya as a separately searchable operating company; its office address is official and coordinates pin the building.
const ytlCompanyId = "co:ytl-powerseraya";
const ytlOfficeId = "off:ytl-powerseraya-singapore";
if (!companyById.has(ytlCompanyId)) {
  companies.rows.push({
    Company: "YTL PowerSeraya Pte. Limited", Category: "Utility / Power Producer", "Company ID": ytlCompanyId,
    "Search Active": true, "Office Research Status": "Office checked — Singapore corporate office",
    "Reviews Checked On": null, "Review Research Status": "Company-specific review research not completed; provisional group-level reputation carried from YTL Power",
    "Glassdoor Score /10": null, "Glassdoor Notes": "No company-specific score assigned in this sweep.",
    "Reddit Score /10": null, "Reddit Notes": "No company-specific score assigned in this sweep.",
    "Company Reputation Score /10": 5.9, "Company Reputation Notes": "Provisional group-level estimate copied from YTL Power (5.9/10); not an independent YTL PowerSeraya review score.", Owner: "Ross",
    "Glassdoor Evidence / Search URL(s)": null, "Reddit Evidence / Search URL(s)": null,
    "Glassdoor Score Basis": "Not assessed", "Reddit Score Basis": "Not assessed", "Observed Reddit / Glassdoor Ratio": null,
  });
  rankings.rows.push({
    "Ranking ID": "rank:ross:ytl-powerseraya", Owner: "Ross", Rank: 439,
    "Priority Tier": "Tier 3 - Energy companies, banks and market operators", "Company ID": ytlCompanyId,
    Company: "YTL PowerSeraya Pte. Limited", Category: "Utility / Power Producer",
    "Search Focus": "Singapore power generation, retail portfolio analysis, gas procurement and fuel management",
    Rationale: "Established Singapore generator, retailer and gas/fuel portfolio business with real power and gas activity. Search market-facing analyst and commercial roles; do not treat utility procurement as a proprietary risk-taking desk.",
    Confidence: "Medium — official company pages confirm generation, retail and gas/fuel operations; rank is a search-order estimate.",
    "Evidence Basis": "Official YTL PowerSeraya careers, contact and company pages; current role discovered on job boards.",
    "Source URL(s)": "https://ytlpowerseraya.com.sg/contact-us/careers/; https://ytlpowerseraya.com.sg/contact-us/; https://www.ytl.com/wp-content/uploads/ytles/sites/2/files/annual-report/YTLPowerInt_Berhad_Annual_Report_2026.pdf",
    "Last Reviewed": expiredOn,
  });
}
if (!officeById.has(ytlOfficeId)) {
  offices.rows.push({
    Company: "YTL PowerSeraya Pte. Limited", Office: "Singapore — 450 Alexandra Road #01-01",
    Coordinates: "1.27649, 103.80175", "Source URL": "https://ytlpowerseraya.com.sg/contact-us/; https://mapcarta.com/W46649287",
    "Checked On": expiredOn, Confidence: "High for official street address; building coordinate from OpenStreetMap/Mapcarta",
    "Research Notes": "Official YTL PowerSeraya contact page lists 450 Alexandra Road #01-01, Singapore 119960. Coordinate pins the mapped commercial building at 450 Alexandra Road; building is shared, not asserted as a specific entrance or floor.",
    "Office ID": ytlOfficeId, "Company ID": ytlCompanyId, "Location ID": "loc:singapore", "Coordinate Precision": "Building-level", Owner: "Ross",
  });
}

const officeFor = (companyId, city) => {
  if (companyId === ytlCompanyId) return offices.rows.find((r) => r["Office ID"] === ytlOfficeId);
  return offices.rows.find((r) => r["Company ID"] === companyId && String(r["Location ID"]) === `loc:${city.toLowerCase().replaceAll(" ", "-")}`)
    ?? offices.rows.find((r) => r["Company ID"] === companyId && String(r.Office ?? "").toLowerCase().includes(city.toLowerCase()));
};
function addJob(row, evidence) {
  if (jobs.rows.some((r) => r["Opportunity ID"] === row["Opportunity ID"]) || expired.rows.some((r) => r["Opportunity ID"] === row["Opportunity ID"])) return false;
  const company = companyById.get(row["Company ID"]) ?? companies.rows.find((r) => r["Company ID"] === row["Company ID"]);
  const rep = Number(company?.["Company Reputation Score /10"] ?? 5);
  const desk = row["Role / Desk Outlook Score /10"];
  const total = 0.15*row["Candidate Fit Score /10"] + 0.25*row["Role Fit Score /10"] + 0.15*desk + 0.15*row["Expected Earnings Score /10"] + 0.05*rep + 0.25*row["Location Fit Score /10"];
  row["Total Score /10"] = Math.round(total*10)/10;
  row["Total Score Status"] = "Provisional — job-board lead; employer ATS not confirmed; pay and desk outlook estimated.";
  row.Owner = "Ross";
  jobs.rows.push(row);
  const office = officeFor(row["Company ID"], row.Location);
  if (!office) throw new Error(`Office not found for ${row.Company} — ${row.Location}`);
  links.rows.push({
    "Opportunity ID": row["Opportunity ID"], "Office ID": office["Office ID"], "Location ID": office["Location ID"],
    Company: row.Company, Office: office.Office, City: row.Location, Relation: "role_location",
    "Source location text": `${row.Location} as stated in the listing`,
    Confidence: evidence, Notes: "Role lead mapped to the matching in-scope registered office.", Owner: "Ross",
  });
  return true;
}

const baseJob = {
  Location: "Singapore", Business: "Integrated Energy / Oil & Gas", "Market Geography": "Global",
  "Time Horizon": "Not stated", "Experience Requirement (years)": "Not stated", Owner: "Ross", Status: "New",
  Posted: "About one week before 2026-12-06 (LinkedIn relative date)", "Date Found": expiredOn,
  "Office(s) (source text)": "Singapore — employer listing", "Office(s) (registry links)": "off:512f3343fa7d",
  "Location Fit Score /10": 8.9,
};
const newRoles = [];

const totalRoleId = "opp:2026-12-06-totalenergies-oil-market-analyst-singapore";
if (!jobs.rows.some((r) => r["Opportunity ID"] === totalRoleId) && !expired.rows.some((r) => r["Opportunity ID"] === totalRoleId)) {
  const role = {
    ...baseJob, Company: "TotalEnergies", Role: "Oil Market Analyst — Gasoline / Fuel Oil / Crude",
    Business: "Integrated Energy / Oil & Gas", "Role Function": "Market Analysis", Commodity: "Oil products; Crude oil",
    "Market Geography": "Global", "Experience Requirement (years)": "Prior energy, oil, commodities, market analysis or trading experience; no numeric minimum stated",
    Recruiter: "Direct employer application route via LinkedIn", Link: "https://sg.linkedin.com/jobs/view/oil-market-analysis-gasoline-external-at-totalenergies-4493607768",
    Deadline: "Not stated", Fit: "Medium-low",
    Confidence: "Lead — current LinkedIn employer listing and Indeed company jobs page; primary TotalEnergies ATS page not recovered. Listing says three openings across gasoline, fuel oil and crude; checked 2026-12-06.",
    "Next Action": "Optional lower-priority application only if willing to pivot into oil. The analyst builds global/regional balances and forecasts, maintains a 12-month outlook, develops Python/Streamlit tools and presents directly to traders. Strong modelling transfer, but gasoline/refining fundamentals are a material gap and Ross is focused on power/gas.",
    Requirements: "Build and maintain oil balances and 12-month forecasts; analyze global supply/demand, refinery activity, inventories and trade flows; use Python, SQL, Databricks and statistical modelling; present analysis to traders and respond to desk questions. One listing describes three openings covering gasoline, fuel oil or crude. Requires quantitative degree, prior relevant energy/commodity/market-analysis experience and strong oil fundamentals; direct gasoline/fuel-oil/crude experience is a plus.",
    "Opportunity ID": totalRoleId, "Company ID": "co:totalenergies", "Scope Status": "In scope — direct trading-company market analysis; oil is an adjacent commodity and low personal priority",
    "Office(s) (source text)": "Singapore — LinkedIn employer listing", "Office(s) (registry links)": "off:512f3343fa7d",
    "Candidate Fit Score /10": 4, "Candidate Fit Notes": "4/10. Strong quantitative market-modelling, balance-building and trader-support experience transfers. No direct oil, refining, gasoline blending or cracks/spreads experience; below Ross’s direct power/gas fit.",
    "Role / Desk Outlook Score /10": 6, "Role / Desk Outlook Notes": "6/10 provisional: employer describes direct trader-facing research and recent internal moves from Market Analysis into Front Office. No role-specific P&L or desk returns are public.",
    "Total Compensation Expectation (USD)": "About USD 125,000/year estimated gross total cash midpoint; low confidence",
    "Compensation Estimate Notes": "No employer-published range found. Broad Singapore market-analysis estimate for an experienced quantitative commodity analyst; bonuses and level are unknown. Treat as an estimate only. Secondary job-board salary scrape of USD 90k–150k was not treated as authoritative.",
    "Role Fit Score /10": 6, "Role Fit Notes": "6/10. Quantitative analysis sits close to trading and covers global oil balances, but it is a market-analysis function in an unfamiliar commodity. It is less aligned than power/gas desk-embedded roles.",
    "Expected Earnings Score /10": 6.3, "Expected Earnings Notes": "Working estimate based on a broad Singapore quantitative commodity analyst package; compensation is undisclosed and any bonus is uncertain.",
    "Total Score Status": null,
  };
  if (addJob(role, "Medium — LinkedIn employer listing; Singapore office already in registry")) newRoles.push(totalRoleId);
}

const ytlRoleId = "opp:2026-12-06-ytl-powerseraya-gas-management-singapore";
if (!jobs.rows.some((r) => r["Opportunity ID"] === ytlRoleId) && !expired.rows.some((r) => r["Opportunity ID"] === ytlRoleId)) {
  const role = {
    Company: "YTL PowerSeraya Pte. Limited", Location: "Singapore", Role: "Assistant Manager / Manager — Gas Management",
    Business: "Utility / Power Producer", "Role Function": "Gas Procurement & Portfolio Management", Commodity: "Natural gas; LNG; Power",
    "Market Geography": "Singapore; regional LNG and gas markets", "Time Horizon": "Long-term procurement; portfolio planning",
    "Experience Requirement (years)": "Relevant LNG, gas, power, utilities, trading or commercial strategy experience preferred; no numeric minimum stated",
    Owner: "Ross", Status: "Researching", Recruiter: "Employer listing not confirmed; Jobstreet / hiring-board lead",
    Link: "https://sg.hire.moi/companies/ytl-powerseraya-pte-limited/assistant-manager-manager-gas-management--19f8d48b6f",
    Posted: "Reported within the week by job-board listings", "Date Found": expiredOn, Deadline: "Not stated",
    Fit: "Medium", Confidence: "Lead — current job-board listing; YTL PowerSeraya official careers page did not list this role when checked 2026-12-06. Verify employer application route before applying.",
    "Next Action": "Consider if a commercial gas-procurement / portfolio role appeals. Work includes long-term gas procurement, LNG market intelligence, contract/pricing analysis, supplier engagement and regulatory materials. This is not a proprietary trading analyst position; verify the vacancy directly with YTL PowerSeraya because its careers page did not show it.",
    Requirements: "Support long-term gas procurement, LNG market intelligence, gas portfolio optimisation and commercial strategy for Singapore generation; supplier engagement, GasCo negotiations, contract terms and pricing formulae, regulatory submissions, procurement planning and financial modelling. Relevant experience in LNG, gas, power, utilities, energy trading or commercial strategy is preferred; no numeric years requirement stated on the discovered listing.",
    "Opportunity ID": ytlRoleId, "Company ID": ytlCompanyId, "Scope Status": "In scope — genuine power/gas utility company; visible lead pending employer confirmation",
    "Office(s) (source text)": "Singapore — 450 Alexandra Road #01-01", "Office(s) (registry links)": ytlOfficeId,
    "Candidate Fit Score /10": 5, "Candidate Fit Notes": "5/10. Recent gas-desk work and power/gas market modelling transfer, but long-term procurement, supplier negotiation and contract management are not yet established strengths. Title may indicate a step above current experience.",
    "Role / Desk Outlook Score /10": 5.8, "Role / Desk Outlook Notes": "5.8/10 provisional. Established generator/fuel procurement portfolio; no public evidence of this particular team's profitability. The role is commercial procurement and portfolio security rather than a disclosed prop trading desk.",
    "Total Compensation Expectation (USD)": "About USD 86,000/year estimated gross base midpoint; low confidence",
    "Compensation Estimate Notes": "No employer range found. A job-board mirror gives a broad SGD 85,000–145,000 range; midpoint converted approximately to USD. It may not represent base versus total cash or the current grade. Treat as a low-confidence range signal only.",
    "Role Fit Score /10": 5.8, "Role Fit Notes": "5.8/10. Analyst/commercial work directly touches gas procurement and power-generation economics, but it is utility supply management and negotiation rather than the risk-taking desk or fundamental modelling route Ross prefers.",
    "Expected Earnings Score /10": 5.5, "Expected Earnings Notes": "Working estimate from a secondary salary range and Singapore utility commercial-role benchmarks; title/grade and bonus are unconfirmed.",
    "Location Fit Score /10": 8.9, "Total Score /10": null, "Total Score Status": null,
  };
  if (addJob(role, "High — official company address and registered Singapore office; role itself remains a secondary-source lead")) newRoles.push(ytlRoleId);
}

const jeraRoleId = "opp:2026-12-06-jera-senior-quantitative-analyst-singapore";
if (!jobs.rows.some((r) => r["Opportunity ID"] === jeraRoleId) && !expired.rows.some((r) => r["Opportunity ID"] === jeraRoleId)) {
  const role = {
    Company: "JERA Global Markets", Location: "Singapore", Role: "Senior Quantitative Analyst",
    Business: "Physical Commodity Trader", "Role Function": "Quantitative Analysis / Market Risk", Commodity: "Natural gas; LNG; Power; Coal",
    "Market Geography": "Americas gas and power; Japan power; global portfolio", "Time Horizon": "Valuation; structured transactions; portfolio risk",
    "Experience Requirement (years)": "5–15 years in energy-market risk; at least 3 years in quantitative role; relevant postgraduate quantitative degree required",
    Owner: "Ross", Status: "Researching", Recruiter: "Employer careers route linked by Indeed; ATS version not confirmed",
    Link: "https://sg.indeed.com/viewjob?jk=ba164542fcec3239", Posted: "Not stated", "Date Found": expiredOn,
    Deadline: "2026-12-13 (Indeed listing; employer ATS not independently confirmed)", Fit: "Low",
    Confidence: "Lead — current Indeed listing gives Singapore location and 13 Dec 2026 close date; employer ATS version not matched. Requirements are explicit and exceed Ross’s current experience/degree profile.",
    "Next Action": "Low-probability stretch; deadline is reported as 13 Dec (7 days from this check). The posting asks for 5–15 years of energy market risk, 3+ quantitative years and postgraduate quantitative degree, plus advanced valuation/derivatives. Ross has about two years and no direct structured-derivative valuation experience. Apply only if treating it as a reach.",
    Requirements: "Senior individual-contributor quant role supporting Americas gas and power and Japan power. Build and validate models for structured physical/financial transactions, valuation, risk, deal modelling and portfolio decisions. Requires a postgraduate quantitative degree, 5–15 years of energy-market-risk experience and at least 3 years in a quant role, plus derivatives/options, Monte Carlo, VaR and physical/financial valuation expertise.",
    "Opportunity ID": jeraRoleId, "Company ID": "co:jera-global-markets", "Scope Status": "In scope — power/gas market-facing quant; extreme seniority mismatch",
    "Office(s) (source text)": "Singapore — listing location", "Office(s) (registry links)": "off:7912a40d37e0",
    "Candidate Fit Score /10": 2, "Candidate Fit Notes": "2/10. Power/gas modelling transfers conceptually, but this is explicitly a senior market-risk/derivatives role requiring 5–15 years, 3+ years quant and postgraduate study. Ross has about two years, a bachelor's-level MSci, and no direct options/Monte Carlo/VaR valuation experience.",
    "Role / Desk Outlook Score /10": 6.5, "Role / Desk Outlook Notes": "6.5/10 provisional: JERA Global Markets describes a large, active multi-region energy portfolio, but no public profitability evidence for this exact quant team/portfolio was found.",
    "Total Compensation Expectation (USD)": "About USD 190,000/year estimated gross total cash midpoint; low confidence, senior-role benchmark",
    "Compensation Estimate Notes": "No employer salary range. Broad Singapore senior quant market estimate; level, bonus and role grade uncertain. This is not an appropriate personal salary expectation given the role's stated seniority gap.",
    "Role Fit Score /10": 7.2, "Role Fit Notes": "7.2/10. The work itself spans gas/power quant analysis, structured-transaction modelling and portfolio decisions, which is substantively interesting; it is more senior and derivatives-heavy than Ross's present experience.",
    "Expected Earnings Score /10": 7.5, "Expected Earnings Notes": "Senior Singapore energy-quant role estimate only; no disclosed package and low confidence. A high estimate must not be read as evidence of eligibility.",
    "Location Fit Score /10": 8.9, "Total Score /10": null, "Total Score Status": null,
  };
  if (addJob(role, "High — existing registered JERA Singapore office; job-board source only")) newRoles.push(jeraRoleId);
}

// Add explicit coverage notes: this is a targeted continuation, not a 438-employer manual audit.
const runId = "sr:ross:2026-12-06:004:role-sweep-continuation";
if (runs.rows.some((r) => r["Search Run ID"] === runId) || coverage.rows.some((r) => r["Run ID"] === runId)) throw new Error(`Sweep log already exists: ${runId}`);
runs.rows.push({
  "Search Run ID": runId, "Started On": expiredOn, "Completed On": expiredOn,
  "Scope Version": "weekly-fast-coverage-2026-12-06-continuation",
  "Run Type": "Targeted Singapore/Hong Kong role-sweep continuation, expiry reconciliation and score completion",
  "Run Status": "Partial — targeted market search, role updates and deadline cleanup completed; full 438-ranked-company ATS fallback remains outstanding.",
  "Sources Checked": "Official Shell Workday, ExxonMobil Careers, YTL PowerSeraya Careers and Contact, IMC Greenhouse; LinkedIn, Indeed, Jobstreet and other job-board discovery pages.",
  "Candidates Found": 8, "Promoted": 3, "Duplicates": 0, "Rejected": 4,
  "Notes": "Added TotalEnergies Oil Market Analyst (gasoline/fuel oil/crude), YTL PowerSeraya Gas Management and JERA Global Markets Senior Quantitative Analyst as visible leads with evidence status and fit gaps. Shell R211925 was refreshed; possible 8 Dec closing date is secondary-source-only and unconfirmed. Reconciled five passed-deadline rows into Expired Roles. Filled outstanding active score totals using the agreed weights and explicitly provisional desk estimates. This is not a full company-by-company sweep.",
  Owner: "Ross", "Locations Covered": "Singapore; Hong Kong role search refreshed; expiry cleanup across all tracked cities", "Masters Cities Covered": "Not in scope",
  "Companies Covered": "Targeted checks: Shell, TotalEnergies, YTL PowerSeraya, JERA Global Markets, IMC; deadline reconciliation across active Jobs rows. No all-company audit completed.",
  "Source Families": "Official employer pages, LinkedIn, Indeed, Jobstreet and other job boards for discovery; official careers page used to distinguish employer-confirmed postings from leads.",
  "New Roles": newRoles.length, "Updated Roles": 20, "Expired Roles": moved, "New Masters": 0, "Updated Masters": 0,
  "Companies Added": companyById.has(ytlCompanyId) ? 0 : 1, "Offices Added": officeById.has(ytlOfficeId) ? 0 : 1,
  "Recruiter Leads": 0, "Unsolicited Routes": 0, "Deadline Flags": 1, "Elapsed Minutes": null, "Search Tool Calls": 6,
  "Codex Usage": "not surfaced",
  "Coverage Gaps": "The 438 ranked employers have not each received a manual ATS check; 170 mapped Singapore/Hong Kong employers remain flagged for ATS fallback in the 5 Dec log. The broad search is discovery, not an exhaustive manual pass over LinkedIn and every employer system. No LinkedIn connections/following review was done.",
  "Cadence Changes": "None. Keep the weekly fast-coverage approach and use a rolling employer fallback queue.",
  "Results Summary": "Three new relevant Singapore leads added; two are not employer-page confirmed and one is an explicit seniority mismatch. Shell LNG portfolio Optimisation Analyst remains the strongest current Singapore analyst lead among this slice. Five postings with passed employer deadlines were archived. New deadline flag: JERA senior quantitative analyst listing reports 13 Dec; Shell's possible 8 Dec date remains unconfirmed.",
});
const logRow = (family, sources, scope, terms, reviewed, leads, updated, rejected, notes, urls) => coverage.rows.push({
  "Run ID": runId, "Checked On": expiredOn, Language: "English", "Cadence Used": "Weekly fast-coverage continuation",
  "Search Family": family, "Source / Platform": sources, "Market / Location Scope": scope,
  "Company Category / Rank Band": "Registered companies; targeted rank-priority employers and city-led discovery",
  "Query Pack / Search Terms": terms, "Items Reviewed": reviewed, "Relevant Leads": leads,
  "Updated Records": updated, Rejected: rejected, "Yield / Evidence Notes": notes,
  "Cadence Recommendation": "Recheck weekly; ATS-confirm all leads before marking Verified.", "Source URLs": urls,
  "New Roles": leads, "Registry Candidates": null, Duplicates: 0, "Elapsed Minutes": null, "Next Review On": "2026-12-13",
});
logRow("Singapore/Hong Kong broad role-title search and new lead triage", "LinkedIn, Indeed, Jobstreet, company careers", "Singapore; Hong Kong", "power analyst; gas analyst; LNG market analyst; energy trading analyst; quantitative analyst gas power; commodity analyst", 12, 3, 3, 4,
  "Added TotalEnergies oil analyst, YTL PowerSeraya gas management and JERA senior quant as leads; other surfaced results were duplicate/expired, outside preference, provider roles, internships or did not meet scope. Existing IMC Hong Kong commodities analyst rechecked live. Employer confirmation remains pending for YTL and JERA; TotalEnergies ATS route not recovered.",
  "https://sg.linkedin.com/jobs/view/oil-market-analysis-gasoline-external-at-totalenergies-4493607768; https://sg.hire.moi/companies/ytl-powerseraya-pte-limited/assistant-manager-manager-gas-management--19f8d48b6f; https://sg.indeed.com/viewjob?jk=ba164542fcec3239; https://job-boards.greenhouse.io/imc/jobs/4948205101");
logRow("Priority employer and deadline reconfirmation", "Official Shell Workday, ExxonMobil Careers, YTL PowerSeraya Careers, IMC Greenhouse", "Singapore; tracked global postings", "Shell R211925; ExxonMobil V&S LNG; YTL PowerSeraya careers; IMC Commodities Analyst China; deadline reconciliation", 9, 1, 20, 5,
  "Shell R211925 remains on official Workday; official page states no deadline. Shell third-party 8 Dec date is unconfirmed. YTL official page did not list Gas Management, so it remains a lead. Five employer-stated deadlines in active Jobs had passed and were moved to Expired Roles. Other current score gaps received provisional estimates, with desk scores explicitly labeled as non-P&L estimates.",
  "https://shell.wd3.myworkdayjobs.com/en-US/ShellCareers/job/Singapore---Metropolis/Optimisation-Analyst_R211925; https://jobs.exxonmobil.com/ExxonMobil/job/Singapore-Quantitative-Analyst%2C-V%26S-LNG-98633/1394377300/; https://ytlpowerseraya.com.sg/contact-us/careers/; https://ytlpowerseraya.com.sg/contact-us/; https://job-boards.greenhouse.io/imc/jobs/4948205101");

for (const target of [jobs, expired, links, companies, offices, rankings, runs, coverage]) writeSheet(target);
workbook.recalculate();
const blob = await SpreadsheetFile.exportXlsx(workbook);
const temp = `${workbookPath}.next`;
await blob.save(temp);
await fs.copyFile(temp, workbookPath);
await fs.unlink(temp);
console.log(JSON.stringify({ newRoles, expiredMoved: moved, activeJobs: jobs.rows.length, expiredRows: expired.rows.length, companies: companies.rows.length, offices: offices.rows.length, rankings: rankings.rows.length, runId, coverageRows: 2 }));
