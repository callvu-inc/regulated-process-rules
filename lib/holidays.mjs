// US federal holidays (5 U.S.C. 6103(a)), as observed for federal employees:
// a holiday on a Saturday is observed the Friday before, and one on a Sunday the Monday after.
// Institutions that close on different days should pass their own calendar to deadline().
// Extend this list each year.

export const US_FEDERAL_HOLIDAYS = new Set([
  // 2026
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-05-25", "2026-06-19", "2026-07-03",
  "2026-09-07", "2026-10-12", "2026-11-11", "2026-11-26", "2026-12-25",
  // 2027
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-05-31", "2027-06-18", "2027-07-05",
  "2027-09-06", "2027-10-11", "2027-11-11", "2027-11-25", "2027-12-24",
  // New Year's Day 2028 falls on a Saturday and is observed Friday, December 31, 2027.
  "2027-12-31",
]);
