// Worked deadlines for each rule, checked by hand against a calendar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deadline, clockDeadline } from "../lib/deadline.mjs";
import { rule, clock } from "../lib/rules.mjs";

const REG_E = rule("us.cfpb.reg-e.error-resolution");
const TRID = rule("us.cfpb.reg-z.trid.changed-circumstance");
const REG_X = rule("us.cfpb.reg-x.loss-mitigation");

test("Reg E: 10 business days from Mon Dec 21, 2026 skips Christmas and New Year's Day", () => {
  assert.equal(clockDeadline(clock(REG_E, "investigate"), "2026-12-21"), "2027-01-06");
});

test("Reg E: 45 calendar days with provisional credit", () => {
  assert.equal(clockDeadline(clock(REG_E, "extended_investigation"), "2026-12-21"), "2027-02-04");
});

test("Reg E: provisional credit notice within 2 business days", () => {
  assert.equal(clockDeadline(clock(REG_E, "provisional_credit_notice"), "2026-12-31"), "2027-01-05");
});

test("TRID: Closing Disclosure received 3 specific business days before a Tue Dec 29, 2026 closing", () => {
  // Counting back: Mon Dec 28 (1), Sunday skipped, Sat Dec 26 (2), Christmas skipped, Thu Dec 24 (3).
  assert.equal(clockDeadline(clock(TRID, "closing_disclosure_receipt"), "2026-12-29"), "2026-12-24");
});

test("TRID: revised Loan Estimate within 3 general business days of Thu Jul 2, 2026", () => {
  // Fri Jul 3 is the observed Independence Day holiday.
  assert.equal(clockDeadline(clock(TRID, "revised_loan_estimate"), "2026-07-02"), "2026-07-08");
});

test("Reg X: acknowledge within 5 days, excluding Thanksgiving and the weekend", () => {
  assert.equal(clockDeadline(clock(REG_X, "acknowledge"), "2026-11-23"), "2026-12-01");
});

test("Reg X: evaluate a complete application within 30 days", () => {
  assert.equal(clockDeadline(clock(REG_X, "evaluate"), "2026-11-23"), "2026-12-23");
});

test("Minnesota: six-month certificate from Aug 31 ends at the end of February", () => {
  const mn = rule("us.mn.utility.medical-certificate");
  assert.equal(clockDeadline(clock(mn, "certificate_period"), "2026-08-31"), "2027-02-28");
});

test("Oregon: expiry notice 15 days before a Mar 1, 2027 expiry", () => {
  const or = rule("us.or.utility.medical-certificate");
  assert.equal(clockDeadline(clock(or, "expiry_notice"), "2027-03-01"), "2027-02-14");
});

test("Michigan: 21-day postponement", () => {
  const mi = rule("us.mi.utility.medical-certificate");
  assert.equal(clockDeadline(clock(mi, "postponement"), "2026-12-10"), "2026-12-31");
});

test("Massachusetts: written certificate 7 days after the call", () => {
  const ma = rule("us.ma.utility.medical-certificate");
  assert.equal(clockDeadline(clock(ma, "written_after_phone"), "2026-12-28"), "2027-01-04");
});

test("Pennsylvania: 30-day certificate", () => {
  const pa = rule("us.pa.utility.medical-certificate");
  assert.equal(clockDeadline(clock(pa, "certificate_period"), "2026-12-15"), "2027-01-14");
});

test("deadline() rejects bad input", () => {
  assert.throws(() => deadline("12/21/2026", { amount: 1, unit: "calendar_days" }));
  assert.throws(() => deadline("2026-12-21", { amount: 1, unit: "weeks" }));
  assert.throws(() => deadline("2026-12-21", { amount: -1, unit: "calendar_days" }));
});

test("a custom holiday calendar overrides the federal one", () => {
  const none = new Set();
  const d = deadline("2026-12-24", { amount: 1, unit: "business_days", excludes: ["saturday", "sunday", "us_federal_holiday"] }, { holidays: none });
  assert.equal(d, "2026-12-25");
});
