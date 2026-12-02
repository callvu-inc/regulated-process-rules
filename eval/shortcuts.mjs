// Reproduces the shortcut evaluation in the technical report.
//
//   node eval/shortcuts.mjs
//
// For every start date in 2026 and 2027 (730 dates), compute each deadline the legal way
// (the regulation's own day definition and the US federal holiday calendar) and with a
// common shortcut. Report how often the shortcut's deadline is later than the legal one
// (a violation: the work would be done or delivered too late) and how often it is earlier
// (conservative: working days are lost).

import { deadline } from "../lib/deadline.mjs";

const MON_FRI = ["saturday", "sunday", "us_federal_holiday"];
const NOT_SUNDAY = ["sunday", "us_federal_holiday"];
const NO_HOLIDAYS = new Set();

const days = [];
for (let d = new Date(Date.UTC(2026, 0, 1)); d <= new Date(Date.UTC(2027, 11, 31)); d = new Date(d.getTime() + 864e5)) {
  days.push(d.toISOString().slice(0, 10));
}

const cases = [
  ["Reg E investigation, 10 business days (12 CFR 1005.11(c)(1))", "holidays ignored",
    { amount: 10, unit: "business_days", excludes: MON_FRI }, { amount: 10, unit: "business_days", excludes: MON_FRI }, NO_HOLIDAYS],
  ["Reg E investigation, 10 business days (12 CFR 1005.11(c)(1))", "14 calendar days",
    { amount: 10, unit: "business_days", excludes: MON_FRI }, { amount: 14, unit: "calendar_days" }],
  ["Reg X acknowledgment, 5 days excl. weekends and holidays (12 CFR 1024.41(b)(2)(i)(B))", "holidays ignored",
    { amount: 5, unit: "business_days", excludes: MON_FRI }, { amount: 5, unit: "business_days", excludes: MON_FRI }, NO_HOLIDAYS],
  ["Reg X acknowledgment, 5 days excl. weekends and holidays (12 CFR 1024.41(b)(2)(i)(B))", "7 calendar days",
    { amount: 5, unit: "business_days", excludes: MON_FRI }, { amount: 7, unit: "calendar_days" }],
  ["TRID revised Loan Estimate, 3 general business days (12 CFR 1026.19(e)(4)(i))", "specific definition (Mon to Sat)",
    { amount: 3, unit: "business_days", excludes: MON_FRI }, { amount: 3, unit: "business_days", excludes: NOT_SUNDAY }],
  ["TRID Closing Disclosure, 3 specific business days before consummation (12 CFR 1026.19(f)(1)(ii))", "general definition (Mon to Fri)",
    { amount: 3, unit: "business_days", excludes: NOT_SUNDAY }, { amount: 3, unit: "business_days", excludes: MON_FRI }, undefined, "before"],
  ["TRID Closing Disclosure, 3 specific business days before consummation (12 CFR 1026.19(f)(1)(ii))", "calendar days",
    { amount: 3, unit: "business_days", excludes: NOT_SUNDAY }, { amount: 3, unit: "calendar_days" }, undefined, "before"],
  ["TRID Closing Disclosure, 3 specific business days before consummation (12 CFR 1026.19(f)(1)(ii))", "holidays ignored",
    { amount: 3, unit: "business_days", excludes: NOT_SUNDAY }, { amount: 3, unit: "business_days", excludes: NOT_SUNDAY }, NO_HOLIDAYS, "before"],
];

const rows = cases.map(([clock, shortcut, legal, naive, naiveHolidays, direction = "after"]) => {
  let late = 0, early = 0, maxLate = 0, maxEarly = 0;
  for (const start of days) {
    const legalDate = deadline(start, legal, { direction });
    const naiveDate = deadline(start, naive, { direction, ...(naiveHolidays ? { holidays: naiveHolidays } : {}) });
    const gap = (Date.parse(naiveDate) - Date.parse(legalDate)) / 864e5;
    if (gap > 0) { late += 1; maxLate = Math.max(maxLate, gap); }
    if (gap < 0) { early += 1; maxEarly = Math.max(maxEarly, -gap); }
  }
  const pct = (n) => `${((100 * n) / days.length).toFixed(1)}%`;
  return { clock, shortcut, "too late": pct(late), "max days late": maxLate, "too early": pct(early), "max days early": maxEarly };
});

console.log(`Start dates evaluated: ${days.length} (2026-01-01 to 2027-12-31)\n`);
console.table(rows);
